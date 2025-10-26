-- Seed data for development environment
-- WARNING: This should only be run in development

-- Insert test user
INSERT INTO users (id, email, google_id, created_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'test@example.com', 'google_test_123', NOW())
ON CONFLICT (id) DO NOTHING;

-- Insert test emails
INSERT INTO emails (id, user_id, gmail_id, thread_id, from_email, to_email, subject, body_plain, received_at, is_processed)
VALUES
  ('22222222-2222-2222-2222-222222222222',
   '11111111-1111-1111-1111-111111111111',
   'gmail_msg_1',
   'thread_1',
   'client@example.com',
   'test@example.com',
   'Project Update Request',
   'Hi, Could you please provide an update on the current project status? We need to review progress before the meeting tomorrow. Thanks!',
   NOW() - INTERVAL '2 hours',
   true),

  ('33333333-3333-3333-3333-333333333333',
   '11111111-1111-1111-1111-111111111111',
   'gmail_msg_2',
   'thread_2',
   'colleague@example.com',
   'test@example.com',
   'Meeting Reschedule',
   'Hey, I need to reschedule our meeting from 2pm to 4pm today. Does that work for you?',
   NOW() - INTERVAL '1 hour',
   false),

  ('44444444-4444-4444-4444-444444444444',
   '11111111-1111-1111-1111-111111111111',
   'gmail_msg_3',
   'thread_3',
   'support@service.com',
   'test@example.com',
   'Your Support Ticket #12345',
   'Thank you for contacting support. We have received your request and will respond within 24 hours.',
   NOW() - INTERVAL '30 minutes',
   false)
ON CONFLICT (id) DO NOTHING;

-- Insert test drafts
INSERT INTO drafts (id, email_id, user_id, content, confidence_score, status, version)
VALUES
  ('55555555-5555-5555-5555-555555555555',
   '22222222-2222-2222-2222-222222222222',
   '11111111-1111-1111-1111-111111111111',
   'Hi,

Thank you for reaching out about the project update. I''m happy to provide you with the current status.

The project is progressing well and we''re on track to meet our deliverables. Here are the key highlights:

1. Development phase is 80% complete
2. Testing has begun on completed modules
3. Documentation is being updated in parallel

I''ll have a comprehensive report ready for tomorrow''s meeting with detailed metrics and timeline updates.

Best regards',
   0.85,
   'draft',
   1)
ON CONFLICT (id) DO NOTHING;

-- Insert test user preferences
INSERT INTO user_preferences (user_id, style, sign_off, max_length, auto_reply_config)
VALUES
  ('11111111-1111-1111-1111-111111111111',
   'adaptive',
   'Best regards',
   300,
   '{"enabled": false, "rules": []}')
ON CONFLICT (user_id) DO NOTHING;

-- Insert test gmail watch
INSERT INTO gmail_watch (user_id, email, history_id, expiration)
VALUES
  ('11111111-1111-1111-1111-111111111111',
   'test@example.com',
   '12345',
   NOW() + INTERVAL '7 days')
ON CONFLICT (user_id) DO NOTHING;