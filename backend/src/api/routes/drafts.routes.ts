import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth';
import gmailService from '../../services/gmail.service';
import langchainService from '../../services/langchain.service';
import pineconeService from '../../services/pinecone.service';
import { supabase} from '../../utils/database';
import logger from '../../utils/logger';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * POST /api/drafts/generate
 * Generate AI draft for an email
 */
router.post('/generate', async (req, res) => {
  try {
    const { emailId, variations = 1 } = req.body;
    const userId = req.user!.id;

    if (!emailId) {
      return res.status(400).json({
        success: false,
        error: 'Email ID is required',
      });
    }

    // Fetch the email
    const email = await gmailService.getEmail(userId, emailId);

    if (variations > 1) {
      // Generate multiple variations
      const drafts = await langchainService.generateDraftVariations(
        { ...email, userId },
        variations
      );

      // Store drafts in database
      for (const draft of drafts) {
        await storeDraft(userId, emailId, draft);
      }

      return res.json({
        success: true,
        data: drafts,
      });
    } else {
      // Generate single draft with full context
      const relatedEmails = await getRelatedEmails(userId, email);
      const analysis = await langchainService.analyzeEmail(
        { ...email, userId },
        relatedEmails
      );
      const draft = await langchainService.generateDraft(
        { ...email, userId },
        analysis
      );

      // Store draft in database
      await storeDraft(userId, emailId, draft);

      return res.json({
        success: true,
        data: draft,
        analysis,
      });
    }
  } catch (error) {
    logger.error('Error generating draft:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to generate draft',
    });
  }
});

/**
 * GET /api/drafts/:emailId
 * Get all drafts for an email
 */
router.get('/:emailId', async (req, res) => {
  try {
    const { emailId } = req.params;
    const userId = req.user!.id;

    const { data: drafts, error } = await supabase
      .from('drafts')
      .select('*')
      .eq('user_id', userId)
      .eq('email_id', emailId)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      data: drafts || [],
    });
  } catch (error) {
    logger.error('Error fetching drafts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch drafts',
    });
  }
});

/**
 * PUT /api/drafts/:draftId
 * Update a draft
 */
router.put('/:draftId', async (req, res) => {
  try {
    const { draftId } = req.params;
    const { content } = req.body;
    const userId = req.user!.id;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: 'Content is required',
      });
    }

    const { data: draft, error } = await supabase
      .from('drafts')
      .update({ content })
      .eq('id', draftId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return res.json({
      success: true,
      data: draft,
    });
  } catch (error) {
    logger.error('Error updating draft:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update draft',
    });
  }
});

/**
 * DELETE /api/drafts/:draftId
 * Delete a draft
 */
router.delete('/:draftId', async (req, res) => {
  try {
    const { draftId } = req.params;
    const userId = req.user!.id;

    const { error } = await supabase
      .from('drafts')
      .delete()
      .eq('id', draftId)
      .eq('user_id', userId);

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      message: 'Draft deleted successfully',
    });
  } catch (error) {
    logger.error('Error deleting draft:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete draft',
    });
  }
});

/**
 * POST /api/drafts/:draftId/send
 * Send a draft as an email
 */
router.post('/:draftId/send', async (req, res) => {
  try {
    const { draftId } = req.params;
    const userId = req.user!.id;

    // Get draft from database
    const { data: draft, error } = await supabase
      .from('drafts')
      .select('*')
      .eq('id', draftId)
      .eq('user_id', userId)
      .single();

    if (error || !draft) {
      return res.status(404).json({
        success: false,
        error: 'Draft not found',
      });
    }

    // Get original email for reply information
    const email = await gmailService.getEmail(userId, draft.email_id);

    // Send the email
    await gmailService.sendEmail(
      userId,
      email.fromEmail, // Reply to original sender
      `Re: ${email.subject}`,
      draft.content,
      email.threadId
    );

    // Update draft status
    await supabase
      .from('drafts')
      .update({ status: 'sent', sent_at: new Date() })
      .eq('id', draftId);

    return res.json({
      success: true,
      message: 'Email sent successfully',
    });
  } catch (error) {
    logger.error('Error sending draft:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to send email',
    });
  }
});

/**
 * Helper function to store draft in database
 */
async function storeDraft(userId: string, emailId: string, draft: any) {
  try {
    const { error } = await supabase.from('drafts').insert({
      user_id: userId,
      email_id: emailId,
      content: draft.content,
      confidence_score: draft.confidence,
      status: 'draft',
      metadata: draft.metadata,
    });

    if (error) {
      logger.error('Error storing draft:', error);
    }
  } catch (error) {
    logger.error('Error storing draft:', error);
  }
}

/**
 * Helper function to get related emails
 */
async function getRelatedEmails(userId: string, email: any): Promise<any[]> {
  try {
    // For now, return empty array
    // TODO: Implement fetching related emails from database based on Pinecone results
    return [];
  } catch (error) {
    logger.error('Error getting related emails:', error);
    return [];
  }
}

export default router;