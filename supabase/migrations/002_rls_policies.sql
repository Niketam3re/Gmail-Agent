-- Enable Row Level Security on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE gmail_watch ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_feedback ENABLE ROW LEVEL SECURITY;

-- Users table policies
-- Users can only read their own data
CREATE POLICY "Users can read own data" ON users
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own data
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Service role can manage all users (for backend operations)
CREATE POLICY "Service role can manage users" ON users
  FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- Emails table policies
-- Users can only manage their own emails
CREATE POLICY "Users can manage own emails" ON emails
  FOR ALL USING (auth.uid() = user_id);

-- Service role can manage all emails
CREATE POLICY "Service role can manage emails" ON emails
  FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- Drafts table policies
-- Users can only manage their own drafts
CREATE POLICY "Users can manage own drafts" ON drafts
  FOR ALL USING (auth.uid() = user_id);

-- Service role can manage all drafts
CREATE POLICY "Service role can manage drafts" ON drafts
  FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- User preferences policies
-- Users can manage their own preferences
CREATE POLICY "Users can manage own preferences" ON user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Service role can manage all preferences
CREATE POLICY "Service role can manage preferences" ON user_preferences
  FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- Gmail watch policies
-- Users can manage their own watch settings
CREATE POLICY "Users can manage own watch" ON gmail_watch
  FOR ALL USING (auth.uid() = user_id);

-- Service role can manage all watch settings
CREATE POLICY "Service role can manage watch" ON gmail_watch
  FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- Draft feedback policies
-- Users can manage their own feedback
CREATE POLICY "Users can manage own feedback" ON draft_feedback
  FOR ALL USING (auth.uid() = user_id);

-- Service role can manage all feedback
CREATE POLICY "Service role can manage feedback" ON draft_feedback
  FOR ALL USING (auth.jwt()->>'role' = 'service_role');

-- Create indexes for better query performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_emails_user_received ON emails(user_id, received_at DESC);
CREATE INDEX idx_drafts_email_version ON drafts(email_id, version DESC);
CREATE INDEX idx_feedback_user_created ON draft_feedback(user_id, created_at DESC);