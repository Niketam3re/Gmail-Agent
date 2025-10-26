# Deployment Guide for AI Email Assistant

## Prerequisites

1. **Accounts Required**:
   - Vercel account (for frontend)
   - Render account (for backend)
   - Supabase account (for database & auth)
   - Google Cloud Platform account (for Gmail API)
   - Pinecone account (for vector storage)
   - OpenAI account (for embeddings)

2. **API Keys & Credentials**:
   - Supabase project URL and keys
   - Google OAuth Client ID & Secret
   - OpenAI API key
   - Pinecone API key

## Frontend Deployment (Vercel)

### Step 1: Deploy to Vercel

```bash
cd frontend
npx vercel
```

Follow the prompts:
- Link to your Vercel account
- Select "Create new project"
- Name: `gmail-assistant`
- Framework: Next.js (auto-detected)

### Step 2: Set Environment Variables

In Vercel Dashboard:
1. Go to Project Settings → Environment Variables
2. Add the following:

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
NEXT_PUBLIC_API_URL=https://your-render-url.onrender.com/api
```

### Step 3: Deploy Production

```bash
npx vercel --prod
```

## Backend Deployment (Render)

### Option A: Using Render Blueprint

1. Push code to GitHub
2. In Render Dashboard:
   - Click "New" → "Blueprint"
   - Connect GitHub repository
   - Select `render.yaml`
   - Deploy

### Option B: Manual Setup

1. Create new Web Service in Render
2. Connect GitHub repository
3. Configure:
   - Name: `gmail-assistant-api`
   - Runtime: Node
   - Build Command: `cd backend && npm install && npm run build`
   - Start Command: `cd backend && npm start`
   - Plan: Standard

### Step 2: Set Environment Variables

Add these in Render Dashboard:

```
NODE_ENV=production
PORT=3001
DATABASE_URL=your-supabase-postgres-url
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_KEY=your-service-key
SUPABASE_JWT_SECRET=your-jwt-secret
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GMAIL_PUBSUB_TOPIC=projects/your-project/topics/gmail-watch
OPENAI_API_KEY=your-openai-key
FRONTEND_URL=https://gmail-assistant.vercel.app
JWT_SECRET=generate-secure-secret
```

## Google OAuth Setup

### 1. Create OAuth Credentials

In Google Cloud Console:
1. APIs & Services → Credentials
2. Create Credentials → OAuth client ID
3. Application type: Web application
4. Add redirect URIs:
   - `https://your-supabase-project.supabase.co/auth/v1/callback`
   - `http://localhost:3000/auth/callback` (for development)

### 2. Enable Gmail API

1. APIs & Services → Library
2. Search "Gmail API"
3. Enable it

### 3. Configure OAuth Consent Screen

1. OAuth consent screen
2. Add scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/gmail.compose`
   - `https://www.googleapis.com/auth/gmail.send`

## Supabase Configuration

### 1. Database Setup

Run migrations in Supabase SQL Editor:

```sql
-- Run 001_initial_schema.sql
-- Run 002_add_google_tokens.sql
```

### 2. Authentication Setup

1. Authentication → Providers
2. Enable Google
3. Add Client ID and Secret from Google Cloud Console

### 3. Update Redirect URLs

In Supabase Dashboard:
- Add `https://gmail-assistant.vercel.app` to Site URL
- Add redirect URLs for OAuth callback

## Post-Deployment Steps

### 1. Test Authentication Flow
1. Visit production URL
2. Click "Sign in with Google"
3. Authorize Gmail access
4. Verify redirect to dashboard

### 2. Set up Gmail Webhooks
1. Create Pub/Sub topic in Google Cloud
2. Configure push endpoint: `https://your-render-url.onrender.com/api/gmail/webhook`
3. Grant Gmail API permissions to publish

### 3. Monitor Health
- Frontend: Check Vercel Analytics
- Backend: Check Render logs
- Database: Monitor Supabase dashboard

## Troubleshooting

### Common Issues:

1. **CORS Errors**:
   - Verify FRONTEND_URL in backend env vars
   - Check CORS configuration in Express

2. **Auth Redirect Issues**:
   - Verify redirect URLs in Google, Supabase, and app config
   - Check NEXT_PUBLIC_SUPABASE_URL

3. **Gmail API Errors**:
   - Verify OAuth scopes
   - Check token refresh logic
   - Ensure user has authorized Gmail access

4. **Database Connection**:
   - Verify DATABASE_URL format
   - Check Supabase connection pooling settings

## Monitoring & Maintenance

1. **Set up monitoring**:
   - Vercel Analytics for frontend
   - Render metrics for backend
   - Supabase observability

2. **Regular tasks**:
   - Monitor Gmail watch expiration
   - Check API rate limits
   - Review error logs

3. **Backup strategy**:
   - Enable Supabase daily backups
   - Export critical data regularly

## Production Checklist

- [ ] All environment variables set
- [ ] OAuth redirect URLs configured
- [ ] Database migrations applied
- [ ] RLS policies enabled
- [ ] CORS properly configured
- [ ] SSL certificates active
- [ ] Health endpoints responding
- [ ] Error tracking configured
- [ ] Backup strategy in place
- [ ] Monitoring alerts set up

---

## Quick Commands

### Frontend
```bash
# Deploy to preview
cd frontend && vercel

# Deploy to production
cd frontend && vercel --prod

# Check deployment
vercel ls
```

### Backend
```bash
# Check logs
render logs gmail-assistant-api

# Restart service
render restart gmail-assistant-api
```

### Database
```sql
-- Check user count
SELECT COUNT(*) FROM users;

-- Check email sync status
SELECT email, gmail_watch_expiration FROM users;
```