import { Router } from 'express';
import { asyncHandler } from '@/middleware/error-handler';
import * as webhookController from './webhook.controller';

const router = Router();

// Gmail push notification webhook
router.post('/gmail', asyncHandler(webhookController.handleGmailWebhook));

// Verify webhook endpoint
router.get('/gmail/verify', asyncHandler(webhookController.verifyGmailWebhook));

export default router;