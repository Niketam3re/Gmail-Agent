import { google, gmail_v1 } from 'googleapis';
import { supabase } from '../utils/database';
import logger from '../utils/logger';
import pineconeService from './pinecone.service';
import { Email } from '../types';

export class GmailService {
  private oauth2Client: any;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env['GOOGLE_CLIENT_ID'],
      process.env['GOOGLE_CLIENT_SECRET'],
      `${process.env['FRONTEND_URL']}/auth/callback`
    );
  }

  /**
   * Set credentials for the OAuth2 client
   */
  async setCredentials(userId: string) {
    // Get user's Google tokens from database
    const { data: user, error } = await supabase
      .from('users')
      .select('google_access_token, google_refresh_token')
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new Error('User not found or no Google tokens available');
    }

    this.oauth2Client.setCredentials({
      access_token: user.google_access_token,
      refresh_token: user.google_refresh_token,
    });

    // Handle token refresh
    this.oauth2Client.on('tokens', async (tokens: any) => {
      if (tokens.refresh_token) {
        await supabase
          .from('users')
          .update({
            google_access_token: tokens.access_token,
            google_refresh_token: tokens.refresh_token,
          })
          .eq('id', userId);
      } else if (tokens.access_token) {
        await supabase
          .from('users')
          .update({ google_access_token: tokens.access_token })
          .eq('id', userId);
      }
    });
  }

  /**
   * Get Gmail client
   */
  private getGmailClient(): gmail_v1.Gmail {
    return google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  /**
   * List emails from inbox
   */
  async listEmails(
    userId: string,
    query: string = 'is:unread in:inbox',
    maxResults: number = 20
  ): Promise<Email[]> {
    try {
      await this.setCredentials(userId);
      const gmail = this.getGmailClient();

      const response = await gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults,
      });

      if (!response.data.messages) {
        return [];
      }

      // Fetch full details for each message
      const emails = await Promise.all(
        response.data.messages.map(async (message) => {
          const details = await gmail.users.messages.get({
            userId: 'me',
            id: message.id!,
            format: 'full',
          });

          return this.parseEmailMessage(details.data);
        })
      );

      // Store emails in database
      await this.storeEmails(userId, emails);

      // Store embeddings in Pinecone (async, don't wait)
      pineconeService.storeEmailEmbeddings(userId, emails).catch(err => {
        logger.error('Error storing email embeddings:', err);
      });

      return emails;
    } catch (error) {
      logger.error('Error listing emails:', error);
      throw error;
    }
  }

  /**
   * Get a single email by ID
   */
  async getEmail(userId: string, emailId: string): Promise<Email> {
    try {
      await this.setCredentials(userId);
      const gmail = this.getGmailClient();

      const response = await gmail.users.messages.get({
        userId: 'me',
        id: emailId,
        format: 'full',
      });

      return this.parseEmailMessage(response.data);
    } catch (error) {
      logger.error('Error getting email:', error);
      throw error;
    }
  }

  /**
   * Parse Gmail message into our Email format
   */
  private parseEmailMessage(message: gmail_v1.Schema$Message): Email {
    const headers = message.payload?.headers || [];
    const getHeader = (name: string) =>
      headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || '';

    const subject = getHeader('subject');
    const from = getHeader('from');
    const to = getHeader('to');
    const date = getHeader('date');

    // Extract body
    let bodyPlain = '';
    let bodyHtml = '';

    const extractBody = (part: gmail_v1.Schema$MessagePart): void => {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        bodyPlain = Buffer.from(part.body.data, 'base64').toString('utf-8');
      } else if (part.mimeType === 'text/html' && part.body?.data) {
        bodyHtml = Buffer.from(part.body.data, 'base64').toString('utf-8');
      }

      if (part.parts) {
        part.parts.forEach(extractBody);
      }
    };

    if (message.payload) {
      extractBody(message.payload);
    }

    // Create Email object matching our interface
    const email: Partial<Email> = {
      gmailId: message.id!,
      threadId: message.threadId!,
      subject,
      fromEmail: from,
      toEmail: to,
      bodyPlain,
      bodyHtml,
      receivedAt: new Date(date),
      isProcessed: false,
      createdAt: new Date(),
    };

    return email as Email;
  }

  /**
   * Store emails in database
   */
  private async storeEmails(userId: string, emails: Email[]) {
    try {
      const emailsToStore = emails.map((email) => ({
        user_id: userId,
        gmail_id: email.gmailId,
        thread_id: email.threadId,
        subject: email.subject,
        from_email: email.fromEmail,
        to_email: email.toEmail,
        body_plain: email.bodyPlain,
        body_html: email.bodyHtml,
        received_at: email.receivedAt,
        is_processed: email.isProcessed,
      }));

      const { error } = await supabase
        .from('emails')
        .upsert(emailsToStore, {
          onConflict: 'user_id,gmail_id',
          ignoreDuplicates: false,
        });

      if (error) {
        logger.error('Error storing emails:', error);
      }
    } catch (error) {
      logger.error('Error storing emails:', error);
    }
  }

  /**
   * Send an email
   */
  async sendEmail(
    userId: string,
    to: string,
    subject: string,
    body: string,
    threadId?: string
  ): Promise<void> {
    try {
      await this.setCredentials(userId);
      const gmail = this.getGmailClient();

      // Create email content
      const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
      const messageParts = [
        `To: ${to}`,
        `Subject: ${utf8Subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=utf-8',
        '',
        body,
      ];

      const message = messageParts.join('\r\n');
      const encodedMessage = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      const request: gmail_v1.Schema$Message = {
        raw: encodedMessage,
      };

      if (threadId) {
        request.threadId = threadId;
      }

      await gmail.users.messages.send({
        userId: 'me',
        requestBody: request,
      });

      logger.info(`Email sent to ${to}`);
    } catch (error) {
      logger.error('Error sending email:', error);
      throw error;
    }
  }

  /**
   * Create a draft
   */
  async createDraft(
    userId: string,
    to: string,
    subject: string,
    body: string,
    threadId?: string
  ): Promise<string> {
    try {
      await this.setCredentials(userId);
      const gmail = this.getGmailClient();

      // Create email content
      const utf8Subject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;
      const messageParts = [
        `To: ${to}`,
        `Subject: ${utf8Subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=utf-8',
        '',
        body,
      ];

      const message = messageParts.join('\r\n');
      const encodedMessage = Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

      const draft: gmail_v1.Schema$Draft = {
        message: {
          raw: encodedMessage,
          threadId,
        },
      };

      const response = await gmail.users.drafts.create({
        userId: 'me',
        requestBody: draft,
      });

      logger.info(`Draft created with ID: ${response.data.id}`);
      return response.data.id!;
    } catch (error) {
      logger.error('Error creating draft:', error);
      throw error;
    }
  }

  /**
   * Watch for new emails using Gmail push notifications
   */
  async watchEmails(userId: string): Promise<void> {
    try {
      await this.setCredentials(userId);
      const gmail = this.getGmailClient();

      const response = await gmail.users.watch({
        userId: 'me',
        requestBody: {
          topicName: process.env['GMAIL_PUBSUB_TOPIC'],
          labelIds: ['INBOX'],
        },
      });

      logger.info('Gmail watch setup:', response.data);

      // Store watch expiration
      if (response.data.expiration) {
        await supabase
          .from('users')
          .update({
            gmail_watch_expiration: new Date(parseInt(response.data.expiration)),
          })
          .eq('id', userId);
      }
    } catch (error) {
      logger.error('Error setting up Gmail watch:', error);
      throw error;
    }
  }
}

export default new GmailService();