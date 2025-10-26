import { Request, Response } from 'express';
import { z } from 'zod';
import { ApiError } from '@/middleware/error-handler';
import { GmailService } from '@/services/gmail.service';
import { supabase } from '@/utils/database';

// Initialize services
const gmailService = new GmailService();

// Validation schemas
const listEmailsSchema = z.object({
  query: z.string().optional().default('is:unread in:inbox'),
  maxResults: z.coerce.number().min(1).max(100).default(20),
  pageToken: z.string().optional(),
});

export const listEmails = async (req: Request, res: Response): Promise<void> => {
  const { query, maxResults, pageToken } = listEmailsSchema.parse(req.query);
  const userId = req.user!.id;

  try {
    // Fetch emails from database with filters
    let dbQuery = supabase
      .from('emails')
      .select('*')
      .eq('user_id', userId)
      .order('received_at', { ascending: false })
      .limit(maxResults);

    // Apply query filters
    if (query.includes('is:unread')) {
      dbQuery = dbQuery.eq('is_read', false);
    }
    if (query.includes('is:important')) {
      dbQuery = dbQuery.eq('is_important', true);
    }

    const { data: emails, error } = await dbQuery;

    if (error) {
      console.error('Error fetching emails:', error);
      throw new ApiError(500, 'Failed to fetch emails');
    }

    res.json({
      emails: emails || [],
      nextPageToken: emails && emails.length === maxResults ? 'next' : undefined,
    });
  } catch (error) {
    console.error('Error in listEmails:', error);
    throw new ApiError(500, 'Failed to list emails');
  }
};

export const getEmail = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const userId = req.user!.id;

  try {
    const { data: email, error } = await supabase
      .from('emails')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error || !email) {
      throw new ApiError(404, 'Email not found');
    }

    res.json(email);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    console.error('Error fetching email:', error);
    throw new ApiError(500, 'Failed to fetch email');
  }
};

export const syncEmails = async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.id;

  try {
    // Sync emails from Gmail
    const emails = await gmailService.listEmails(userId, 'is:unread in:inbox', 50);

    res.json({
      success: true,
      syncedCount: emails.length,
      emails: emails,
    });
  } catch (error) {
    console.error('Error syncing emails:', error);
    throw new ApiError(500, 'Failed to sync emails');
  }
};

export const getEmailContext = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const userId = req.user!.id;

  // TODO: Implement context retrieval from Pinecone
  res.json({
    currentEmail: null,
    context: [],
    scores: [],
  });
};

export const archiveEmail = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const userId = req.user!.id;

  // TODO: Implement email archiving
  res.json({
    success: true,
    emailId: id,
  });
};

export const deleteEmail = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const userId = req.user!.id;

  // TODO: Implement email deletion
  res.status(204).send();
};