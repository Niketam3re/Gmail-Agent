import { Router } from 'express';
import { asyncHandler } from '@/middleware/error-handler';
import { draftGenerationRateLimiter } from '@/middleware/rate-limiter';
import * as draftController from './draft.controller';

const router = Router();

// Generate draft for email
router.post('/generate', draftGenerationRateLimiter, asyncHandler(draftController.generateDraft));

// Get drafts for email
router.get('/email/:emailId', asyncHandler(draftController.getDraftsByEmail));

// Get single draft
router.get('/:id', asyncHandler(draftController.getDraft));

// Save/update draft
router.put('/:id', asyncHandler(draftController.updateDraft));

// Send draft
router.post('/:id/send', asyncHandler(draftController.sendDraft));

// Delete draft
router.delete('/:id', asyncHandler(draftController.deleteDraft));

// Generate drafts in batch
router.post('/generate-batch', asyncHandler(draftController.generateBatchDrafts));

export default router;