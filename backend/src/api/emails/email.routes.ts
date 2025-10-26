import { Router } from 'express';
import { asyncHandler } from '@/middleware/error-handler';
import { emailSyncRateLimiter } from '@/middleware/rate-limiter';
import * as emailController from './email.controller';

const router = Router();

// List emails
router.get('/', asyncHandler(emailController.listEmails));

// Get single email
router.get('/:id', asyncHandler(emailController.getEmail));

// Sync emails from Gmail
router.post('/sync', emailSyncRateLimiter, asyncHandler(emailController.syncEmails));

// Get email context
router.get('/:id/context', asyncHandler(emailController.getEmailContext));

// Archive email
router.post('/:id/archive', asyncHandler(emailController.archiveEmail));

// Delete email
router.delete('/:id', asyncHandler(emailController.deleteEmail));

export default router;