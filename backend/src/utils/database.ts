import { createClient } from '@supabase/supabase-js';
import logger from './logger';

// Initialize Supabase client with service key for backend operations
export const supabase = createClient(
  process.env['SUPABASE_URL']!,
  process.env['SUPABASE_SERVICE_KEY']!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// Test database connection
export const testDatabaseConnection = async (): Promise<boolean> => {
  try {
    const { error } = await supabase.from('users').select('count').single();

    if (error && error.code !== 'PGRST116') {
      // PGRST116 is "no rows returned", which is fine
      logger.error('Database connection test failed:', error);
      return false;
    }

    logger.info('✅ Database connection successful');
    return true;
  } catch (error) {
    logger.error('Database connection test failed:', error);
    return false;
  }
};

// Helper function to handle database errors
export const handleDatabaseError = (error: any, operation: string): never => {
  logger.error(`Database operation failed: ${operation}`, error);

  const message = error?.message || 'Database operation failed';
  const statusCode = error?.code === '23505' ? 409 : 500; // 23505 is unique violation

  throw new Error(`${operation}: ${message}`);
};