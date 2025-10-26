-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  google_id VARCHAR(255) UNIQUE NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  token_expiry TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create emails table
CREATE TABLE emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  gmail_id VARCHAR(255) UNIQUE NOT NULL,
  thread_id VARCHAR(255) NOT NULL,
  from_email VARCHAR(255) NOT NULL,
  to_email VARCHAR(255) NOT NULL,
  subject TEXT,
  body_plain TEXT,
  body_html TEXT,
  received_at TIMESTAMP NOT NULL,
  is_processed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),

  INDEX idx_emails_user_id (user_id),
  INDEX idx_emails_thread_id (thread_id),
  INDEX idx_emails_received_at (received_at DESC),
  INDEX idx_emails_is_processed (is_processed)
);

-- Create drafts table
CREATE TABLE drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id UUID REFERENCES emails(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  confidence_score FLOAT CHECK (confidence_score >= 0 AND confidence_score <= 1),
  status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'discarded')),
  version INTEGER DEFAULT 1,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  sent_at TIMESTAMP,

  INDEX idx_drafts_email_id (email_id),
  INDEX idx_drafts_user_id (user_id),
  INDEX idx_drafts_status (status)
);

-- Create user_preferences table
CREATE TABLE user_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  style VARCHAR(20) DEFAULT 'adaptive' CHECK (style IN ('formal', 'casual', 'adaptive')),
  tone_settings JSONB DEFAULT '{}',
  sign_off VARCHAR(100) DEFAULT 'Best regards',
  max_length INTEGER DEFAULT 300 CHECK (max_length >= 50 AND max_length <= 1000),
  auto_reply_config JSONB DEFAULT '{"enabled": false, "rules": []}',
  templates JSONB DEFAULT '[]',
  working_hours JSONB,
  language_settings JSONB DEFAULT '{"primary": "en", "autoTranslate": false}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create gmail_watch table for webhook tracking
CREATE TABLE gmail_watch (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  history_id VARCHAR(255) NOT NULL,
  expiration TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create feedback table for learning
CREATE TABLE draft_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id UUID REFERENCES drafts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  improvements TEXT[],
  final_content TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create update trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_gmail_watch_updated_at BEFORE UPDATE ON gmail_watch
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();