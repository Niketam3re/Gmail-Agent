import { Router } from 'express';
import { authRateLimiter } from '@/middleware/rate-limiter';
import { asyncHandler } from '@/middleware/error-handler';
import * as authController from './auth.controller';

const router = Router();

// Apply rate limiting to all auth routes
router.use(authRateLimiter);

// Google OAuth callback
router.post('/google', asyncHandler(authController.googleAuth));

// Refresh token
router.post('/refresh', asyncHandler(authController.refreshToken));

// Logout
router.post('/logout', asyncHandler(authController.logout));

// Get current user
router.get('/me', asyncHandler(authController.getCurrentUser));

export default router;