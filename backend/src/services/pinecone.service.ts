import { Pinecone } from '@pinecone-database/pinecone';
import OpenAI from 'openai';
import logger from '../utils/logger';
import { Email } from '../types';

interface EmailVector {
  id: string;
  values: number[];
  metadata: {
    emailId: string;
    userId: string;
    subject: string;
    from: string;
    to: string;
    date: string;
    snippet: string;
  };
}

export class PineconeService {
  private pinecone: Pinecone;
  private openai: OpenAI;
  private indexName: string;

  constructor() {
    this.pinecone = new Pinecone({
      apiKey: process.env['PINECONE_API_KEY']!,
    });

    this.openai = new OpenAI({
      apiKey: process.env['OPENAI_API_KEY']!,
    });

    this.indexName = process.env['PINECONE_INDEX'] || 'email-context-v1';
  }

  /**
   * Initialize Pinecone index
   */
  async initializeIndex() {
    try {
      const indexes = await this.pinecone.listIndexes();
      const indexExists = indexes.indexes?.some(idx => idx.name === this.indexName);

      if (!indexExists) {
        await this.pinecone.createIndex({
          name: this.indexName,
          dimension: 1536, // OpenAI embeddings dimension
          metric: 'cosine',
          spec: {
            serverless: {
              cloud: 'aws',
              region: 'us-east-1',
            },
          },
        });

        logger.info(`Created Pinecone index: ${this.indexName}`);

        // Wait for index to be ready
        await new Promise(resolve => setTimeout(resolve, 10000));
      }
    } catch (error) {
      logger.error('Error initializing Pinecone index:', error);
      throw error;
    }
  }

  /**
   * Get the Pinecone index
   */
  getIndex() {
    return this.pinecone.index(this.indexName);
  }

  /**
   * Generate embeddings for text using OpenAI
   */
  async generateEmbeddings(text: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-ada-002',
        input: text,
      });

      if (!response.data[0]) {
        throw new Error('No embedding data returned from OpenAI');
      }
      return response.data[0].embedding;
    } catch (error) {
      logger.error('Error generating embeddings:', error);
      throw error;
    }
  }

  /**
   * Create a searchable text representation of an email
   */
  private createEmailText(email: Email): string {
    const cleanBody = (email.bodyPlain || email.bodyHtml || '')
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();

    return `Subject: ${email.subject}\nFrom: ${email.fromEmail}\nTo: ${email.toEmail}\nBody: ${cleanBody}`;
  }

  /**
   * Store email embeddings in Pinecone
   */
  async storeEmailEmbeddings(userId: string, emails: Email[]): Promise<void> {
    try {
      const index = this.getIndex();
      const vectors: EmailVector[] = [];

      // Generate embeddings for each email
      for (const email of emails) {
        const text = this.createEmailText(email);
        const embeddings = await this.generateEmbeddings(text);

        vectors.push({
          id: `${userId}_${email.gmailId}`,
          values: embeddings,
          metadata: {
            emailId: email.gmailId,
            userId,
            subject: email.subject || '',
            from: email.fromEmail,
            to: email.toEmail,
            date: email.receivedAt.toISOString(),
            snippet: (email.bodyPlain || '').substring(0, 200),
          },
        });
      }

      // Upsert vectors in batches
      const batchSize = 100;
      for (let i = 0; i < vectors.length; i += batchSize) {
        const batch = vectors.slice(i, i + batchSize);
        await index.namespace(userId).upsert(batch);
      }

      logger.info(`Stored ${vectors.length} email embeddings for user ${userId}`);
    } catch (error) {
      logger.error('Error storing email embeddings:', error);
      throw error;
    }
  }

  /**
   * Find similar emails based on context
   */
  async findSimilarEmails(
    userId: string,
    query: string,
    topK: number = 5
  ): Promise<any[]> {
    try {
      const index = this.getIndex();
      const queryEmbeddings = await this.generateEmbeddings(query);

      const results = await index.namespace(userId).query({
        vector: queryEmbeddings,
        topK,
        includeMetadata: true,
      });

      return results.matches || [];
    } catch (error) {
      logger.error('Error finding similar emails:', error);
      throw error;
    }
  }

  /**
   * Find emails in the same thread or conversation
   */
  async findRelatedEmails(
    userId: string,
    email: Email,
    limit: number = 10
  ): Promise<any[]> {
    try {
      // Create a search query that captures the context
      const searchQuery = `${email.subject} ${email.fromEmail} ${email.toEmail}`;
      return await this.findSimilarEmails(userId, searchQuery, limit);
    } catch (error) {
      logger.error('Error finding related emails:', error);
      throw error;
    }
  }

  /**
   * Delete email embeddings
   */
  async deleteEmailEmbeddings(userId: string, emailIds: string[]): Promise<void> {
    try {
      const index = this.getIndex();
      const ids = emailIds.map(emailId => `${userId}_${emailId}`);

      await index.namespace(userId).deleteMany(ids);

      logger.info(`Deleted ${ids.length} email embeddings for user ${userId}`);
    } catch (error) {
      logger.error('Error deleting email embeddings:', error);
      throw error;
    }
  }

  /**
   * Clear all embeddings for a user
   */
  async clearUserEmbeddings(userId: string): Promise<void> {
    try {
      const index = this.getIndex();
      await index.namespace(userId).deleteAll();

      logger.info(`Cleared all embeddings for user ${userId}`);
    } catch (error) {
      logger.error('Error clearing user embeddings:', error);
      throw error;
    }
  }
}

export default new PineconeService();