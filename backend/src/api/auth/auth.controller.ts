import { Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { ApiError } from '@/middleware/error-handler';
import logger from '@/utils/logger';
import { z } from 'zod';

// Initialize Supabase client
const supabase = createClient(
  process.env['SUPABASE_URL']!,
  process.env['SUPABASE_SERVICE_KEY']!
);

// Validation schemas
const googleAuthSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().optional(),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export const googleAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request body
    const { accessToken, refreshToken } = googleAuthSchema.parse(req.body);

    // Exchange Google token for Supabase session
    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: accessToken,
    });

    if (error || !data.user || !data.session) {
      logger.error('Google auth failed', { error });
      throw new ApiError(401, 'Authentication failed');
    }

    // Get or create user in our database
    const { error: dbError } = await supabase
      .from('users')
      .upsert({
        id: data.user.id,
        email: data.user.email,
        google_id: data.user.user_metadata?.['sub'],
        refresh_token: refreshToken,
        updated_at: new Date().toISOString(),
      })
      .eq('id', data.user.id);

    if (dbError) {
      logger.error('Failed to upsert user', { error: dbError });
      throw new ApiError(500, 'Failed to create user account');
    }

    // Return session data
    res.json({
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.['full_name'],
        picture: data.user.user_metadata?.['avatar_url'],
      },
      session: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresIn: data.session.expires_in,
        expiresAt: data.session.expires_at,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ApiError(400, 'Invalid request data', error.errors);
    }
    throw error;
  }
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    // Validate request body
    const { refreshToken } = refreshTokenSchema.parse(req.body);

    // Refresh the session
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data.session) {
      logger.error('Token refresh failed', { error });
      throw new ApiError(401, 'Invalid refresh token');
    }

    // Return new session data
    res.json({
      session: {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresIn: data.session.expires_in,
        expiresAt: data.session.expires_at,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ApiError(400, 'Invalid request data', error.errors);
    }
    throw error;
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.substring(7); // Remove 'Bearer ' prefix

    if (token) {
      // Sign out from Supabase
      const { error } = await supabase.auth.admin.signOut(token);

      if (error) {
        logger.error('Logout failed', { error });
      }
    }

    res.json({ success: true });
  } catch (error) {
    // Always return success for logout
    res.json({ success: true });
  }
};

export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.substring(7); // Remove 'Bearer ' prefix

  if (!token) {
    throw new ApiError(401, 'No authentication token provided');
  }

  // Get user from Supabase
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new ApiError(401, 'Invalid authentication token');
  }

  // Get additional user data from database
  const { data: userData, error: dbError } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  if (dbError) {
    logger.error('Failed to fetch user data', { error: dbError });
  }

  res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.user_metadata?.['full_name'],
      picture: user.user_metadata?.['avatar_url'],
      createdAt: userData?.created_at,
      preferences: userData?.preferences || {},
    },
  });
};