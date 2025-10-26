import { Router } from 'express';
import { authenticateToken } from '@/middleware/auth';
import authRoutes from './auth/auth.routes';
import emailRoutes from './emails/email.routes';
import userRoutes from './users/user.routes';
import webhookRoutes from './webhooks/webhook.routes';
import gmailRoutes from './routes/gmail.routes';
import draftRoutes from './routes/drafts.routes';

const router = Router();

// Public routes
router.use('/auth', authRoutes);
router.use('/webhooks', webhookRoutes);

// Protected routes
router.use('/emails', authenticateToken, emailRoutes);
router.use('/drafts', authenticateToken, draftRoutes);
router.use('/users', authenticateToken, userRoutes);
router.use('/gmail', gmailRoutes); // Gmail routes have their own auth middleware

// API info endpoint
router.get('/', (_req, res) => {
  res.json({
    message: 'Gmail AI Assistant API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      emails: '/api/emails',
      drafts: '/api/drafts',
      users: '/api/users',
      webhooks: '/api/webhooks',
      gmail: '/api/gmail',
    },
  });
});

export default router;