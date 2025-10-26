import { Router } from 'express';
import { asyncHandler } from '@/middleware/error-handler';
import * as userController from './user.controller';

const router = Router();

// Get user profile
router.get('/profile', asyncHandler(userController.getProfile));

// Update user profile
router.put('/profile', asyncHandler(userController.updateProfile));

// Get user preferences
router.get('/preferences', asyncHandler(userController.getPreferences));

// Update user preferences
router.put('/preferences', asyncHandler(userController.updatePreferences));

// Delete user account
router.delete('/account', asyncHandler(userController.deleteAccount));

export default router;