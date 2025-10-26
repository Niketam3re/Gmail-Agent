import { Request, Response } from 'express';
import crypto from 'crypto';
import { ApiError } from '@/middleware/error-handler';
import logger from '@/utils/logger';

interface GmailNotification {
  emailAddress: string;
  historyId: string;
  expiration?: string;
}

export const handleGmailWebhook = async (req: Request, res: Response): Promise<void> => {
  try {
    // Verify webhook signature
    const signature = req.headers['x-goog-signature'] as string;

    if (!verifyWebhookSignature(req.body, signature)) {
      throw new ApiError(401, 'Invalid webhook signature');
    }

    // Decode the message
    const message = parseGmailMessage(req.body);

    if (!message) {
      throw new ApiError(400, 'Invalid webhook payload');
    }

    logger.info('Gmail webhook received', {
      emailAddress: message.emailAddress,
      historyId: message.historyId,
    });

    // TODO: Process the notification
    // 1. Find user by email address
    // 2. Fetch new emails since last historyId
    // 3. Queue email processing job

    // Acknowledge receipt
    res.status(200).json({ processed: true });
  } catch (error) {
    logger.error('Webhook processing failed', error);
    throw error;
  }
};

export const verifyGmailWebhook = async (req: Request, res: Response): Promise<void> => {
  // Gmail sends a verification request when setting up push notifications
  const challenge = req.query['hub.challenge'] as string;
  const mode = req.query['hub.mode'] as string;
  const topic = req.query['hub.topic'] as string;

  logger.info('Gmail webhook verification', { mode, topic });

  if (mode === 'subscribe' && challenge) {
    // Echo back the challenge parameter
    res.status(200).send(challenge);
  } else {
    throw new ApiError(400, 'Invalid verification request');
  }
};

function verifyWebhookSignature(payload: any, signature: string): boolean {
  if (!process.env['GMAIL_WEBHOOK_SECRET']) {
    logger.warn('GMAIL_WEBHOOK_SECRET not configured');
    return true; // Allow in development
  }

  const payloadString = JSON.stringify(payload);
  const expectedSignature = crypto
    .createHmac('sha256', process.env['GMAIL_WEBHOOK_SECRET'])
    .update(payloadString)
    .digest('base64');

  return signature === expectedSignature;
}

function parseGmailMessage(body: any): GmailNotification | null {
  try {
    if (!body.message || !body.message.data) {
      return null;
    }

    // Decode base64 message
    const decoded = Buffer.from(body.message.data, 'base64').toString('utf-8');
    return JSON.parse(decoded) as GmailNotification;
  } catch (error) {
    logger.error('Failed to parse Gmail message', error);
    return null;
  }
}