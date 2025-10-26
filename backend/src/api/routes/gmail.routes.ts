import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth';
import gmailService from '../../services/gmail.service';
import { supabase } from '../../utils/database';
import logger from '../../utils/logger';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

/**
 * GET /api/gmail/emails
 * List emails from user's inbox
 */
router.get('/emails', async (req, res) => {
  try {
    const { query = 'is:unread in:inbox', maxResults = 20 } = req.query;
    const userId = req.user!.id;

    const emails = await gmailService.listEmails(
      userId,
      query as string,
      parseInt(maxResults as string)
    );

    res.json({
      success: true,
      data: emails,
      count: emails.length,
    });
  } catch (error) {
    logger.error('Error listing emails:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch emails',
    });
  }
});

/**
 * GET /api/gmail/emails/:id
 * Get a specific email by ID
 */
router.get('/emails/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    const email = await gmailService.getEmail(userId, id);

    res.json({
      success: true,
      data: email,
    });
  } catch (error) {
    logger.error('Error getting email:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch email',
    });
  }
});

/**
 * POST /api/gmail/drafts
 * Create a draft
 */
router.post('/drafts', async (req, res) => {
  try {
    const { to, subject, body, threadId } = req.body;
    const userId = req.user!.id;

    if (!to || !subject || !body) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: to, subject, body',
      });
    }

    const draftId = await gmailService.createDraft(
      userId,
      to,
      subject,
      body,
      threadId
    );

    return res.json({
      success: true,
      data: { draftId },
    });
  } catch (error) {
    logger.error('Error creating draft:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create draft',
    });
  }
});

/**
 * POST /api/gmail/send
 * Send an email
 */
router.post('/send', async (req, res) => {
  try {
    const { to, subject, body, threadId } = req.body;
    const userId = req.user!.id;

    if (!to || !subject || !body) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: to, subject, body',
      });
    }

    await gmailService.sendEmail(userId, to, subject, body, threadId);

    return res.json({
      success: true,
      message: 'Email sent successfully',
    });
  } catch (error) {
    logger.error('Error sending email:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to send email',
    });
  }
});

/**
 * POST /api/gmail/watch
 * Set up Gmail push notifications
 */
router.post('/watch', async (req, res) => {
  try {
    const userId = req.user!.id;

    await gmailService.watchEmails(userId);

    res.json({
      success: true,
      message: 'Gmail watch set up successfully',
    });
  } catch (error) {
    logger.error('Error setting up Gmail watch:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to set up Gmail watch',
    });
  }
});

/**
 * POST /api/gmail/webhook
 * Handle Gmail push notifications
 */
router.post('/webhook', async (req, res) => {
  try {
    // Verify the webhook is from Google
    const { message } = req.body;

    if (!message || !message.data) {
      return res.status(400).json({
        success: false,
        error: 'Invalid webhook payload',
      });
    }

    // Decode the message
    const data = JSON.parse(Buffer.from(message.data, 'base64').toString());
    const { emailAddress, historyId } = data;

    // Find user by email
    const { data: user } = await supabase
      .from('users')
      .select('id')
      .eq('email', emailAddress)
      .single();

    if (user) {
      // Fetch new emails
      await gmailService.listEmails(user.id, 'is:unread in:inbox', 10);

      logger.info(`Processed Gmail webhook for ${emailAddress}`);
    }

    return res.status(200).send();
  } catch (error) {
    logger.error('Error processing Gmail webhook:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process webhook',
    });
  }
});

export default router;