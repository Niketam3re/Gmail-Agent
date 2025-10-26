# AI Email Assistant - Technical Specification

## 📋 Project Overview

### Product Description
An autonomous AI-powered email assistant that integrates with Gmail to automatically generate contextual draft replies for incoming emails. The system leverages Claude AI models (Opus 4.1 for reasoning, Sonnet 4.5 for implementation) through LangChain to create intelligent, context-aware responses.

### Key Features
- **One-click Gmail authentication** via Google OAuth
- **Automatic draft generation** for new emails
- **Context-aware responses** using vector memory
- **Email thread understanding** and continuity
- **Draft management** with history tracking
- **Real-time processing** via Gmail push notifications

### Target Users
- Professionals managing high email volumes
- Customer support teams
- Sales representatives
- Anyone seeking to optimize email response time

### Success Metrics
- Draft quality score (user feedback)
- Response time reduction (> 80%)
- User engagement rate
- System uptime (99.9%)

---

## 🏗️ Architecture

### System Overview
```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│    Backend      │────▶│  AI Pipeline    │
│  (Next.js 15)   │     │ (Express/FastAPI)│     │  (LangChain)    │
│   @ Vercel      │     │   @ Render      │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                         │
         ▼                       ▼                         ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Supabase Auth  │     │ Supabase DB     │     │    Pinecone     │
│  (Google OAuth) │     │  (PostgreSQL)   │     │ (Vector Store)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### Folder Structure
```
/gmail-ai-assistant
├── /frontend               # Next.js 15 application
│   ├── /app               # App Router pages
│   ├── /components        # Reusable UI components
│   ├── /lib               # Utilities and helpers
│   ├── /hooks             # Custom React hooks
│   └── /styles            # Tailwind configurations
├── /backend               # Express/FastAPI service
│   ├── /api               # API endpoints
│   ├── /services          # Business logic
│   ├── /models            # Data models
│   └── /utils             # Helper functions
├── /langchain             # AI agent implementations
│   ├── /agents            # LangChain agents
│   ├── /chains            # Processing chains
│   ├── /tools             # Custom tools
│   └── /prompts           # Prompt templates
├── /supabase              # Database configurations
│   ├── /migrations        # Schema migrations
│   ├── /functions         # Edge functions
│   └── /seed              # Seed data
├── /tests                 # Test suites
│   ├── /unit              # Vitest unit tests
│   ├── /e2e               # Playwright E2E tests
│   └── /ui                # Cypress UI tests
├── /docs                  # Documentation
├── /reports               # Generated reports
└── /.github               # CI/CD workflows
```

---

## 🛠️ Technical Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS
- **UI Palette**: White/Emerald minimal design
- **Authentication**: Supabase Auth (Google OAuth)
- **State Management**: Zustand/Context API
- **HTTP Client**: SWR/React Query
- **Deployment**: Vercel

### Backend
- **Framework**: Express.js (Node.js) or FastAPI (Python)
- **Runtime**: Node.js 20+ or Python 3.11+
- **Database ORM**: Prisma (Node) or SQLAlchemy (Python)
- **Job Queue**: Bull (Node) or Celery (Python)
- **Deployment**: Render

### Database & Storage
- **Primary DB**: Supabase (PostgreSQL)
- **Vector Store**: Pinecone
- **File Storage**: Supabase Storage
- **Caching**: Redis (optional)

### AI & ML
- **Framework**: LangChain
- **Models**: Claude API
  - Opus 4.1 (reasoning/planning)
  - Sonnet 4.5 (implementation)
- **Embeddings**: OpenAI text-embedding-3-small

### Testing
- **Unit/Integration**: Vitest
- **E2E**: Playwright
- **UI**: Cypress
- **Coverage Target**: ≥ 90%

### DevOps
- **Version Control**: GitHub
- **CI/CD**: GitHub Actions
- **Monitoring**: Lighthouse, Sentry
- **Logging**: Winston/Pino

---

## ✨ Core Features

### 1. Authentication Flow
```
User → Login Page → Google OAuth → Supabase Auth → Dashboard
                                         ↓
                                  Store tokens in DB
```

### 2. Email Processing Pipeline
```
Gmail Push → Webhook → Fetch Email → Extract Context → Generate Draft
                              ↓             ↓               ↓
                        Store in DB   Pinecone Query   LangChain Agent
```

### 3. Draft Generation Flow
1. Receive new email notification
2. Fetch email content and metadata
3. Retrieve relevant context from vector store
4. Analyze with Opus 4.1 (tone, intent, context)
5. Generate draft with Sonnet 4.5
6. Store draft in database
7. Notify user (optional)

### 4. User Dashboard
- Last 5 emails with draft status
- "Generate Drafts Now" manual trigger
- Draft history and versions
- Settings (tone preferences, auto-reply rules)

---

## 🔌 API Specifications

### Authentication Endpoints
```typescript
POST /auth/google
  Body: { accessToken: string }
  Response: { user: User, session: Session }

POST /auth/logout
  Headers: { Authorization: "Bearer <token>" }
  Response: { success: boolean }

GET /auth/me
  Headers: { Authorization: "Bearer <token>" }
  Response: { user: User }
```

### Email Endpoints
```typescript
GET /api/emails
  Query: { limit?: number, offset?: number }
  Response: { emails: Email[], total: number }

POST /api/emails/sync
  Headers: { Authorization: "Bearer <token>" }
  Response: { synced: number, errors: string[] }
```

### Draft Endpoints
```typescript
POST /api/draft
  Body: { emailId: string, regenerate?: boolean }
  Response: { draft: Draft, confidence: number }

POST /api/draft/save
  Body: { emailId: string, content: string, send?: boolean }
  Response: { draft: Draft, sent?: boolean }

GET /api/drafts/:emailId
  Response: { drafts: Draft[], selected: string }
```

### Webhook Endpoints
```typescript
POST /webhook/gmail
  Headers: { X-Goog-Resource-State: string }
  Body: { emailAddress: string, historyId: string }
  Response: { processed: boolean }
```

---

## 💾 Data Models

### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  google_id VARCHAR(255) UNIQUE NOT NULL,
  refresh_token TEXT ENCRYPTED,
  access_token TEXT ENCRYPTED,
  token_expiry TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Emails Table
```sql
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
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Drafts Table
```sql
CREATE TABLE drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id UUID REFERENCES emails(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  confidence_score FLOAT,
  status ENUM('draft', 'sent', 'discarded') DEFAULT 'draft',
  version INTEGER DEFAULT 1,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  sent_at TIMESTAMP
);
```

### Vector Embeddings (Pinecone)
```typescript
interface EmailVector {
  id: string;           // email_id
  values: number[];     // embedding vector
  metadata: {
    user_id: string;
    subject: string;
    from: string;
    date: string;
    thread_id: string;
  }
}
```

---

## 🔐 Security & Authentication

### Environment Variables
```env
# Google OAuth
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_REDIRECT_URI=xxx

# Supabase
SUPABASE_URL=xxx
SUPABASE_SERVICE_KEY=xxx
SUPABASE_JWT_SECRET=xxx

# AI Services
ANTHROPIC_API_KEY=xxx
OPENAI_API_KEY=xxx

# Pinecone
PINECONE_API_KEY=xxx
PINECONE_ENVIRONMENT=xxx
PINECONE_INDEX=xxx

# Backend
DATABASE_URL=xxx
REDIS_URL=xxx
JWT_SECRET=xxx

# Deployment
VERCEL_TOKEN=xxx
RENDER_API_KEY=xxx
GITHUB_TOKEN=xxx
```

### Security Measures
1. **Authentication**: OAuth 2.0 with PKCE
2. **Authorization**: JWT with refresh tokens
3. **Database**: Row Level Security (RLS) policies
4. **API**: Rate limiting, CORS configuration
5. **Secrets**: Environment variables, never logged
6. **Encryption**: TLS 1.3, encrypted tokens at rest

### Supabase RLS Policies
```sql
-- Users can only read their own data
CREATE POLICY "Users can read own data" ON users
  FOR SELECT USING (auth.uid() = id);

-- Emails belong to authenticated user
CREATE POLICY "Users can manage own emails" ON emails
  FOR ALL USING (auth.uid() = user_id);

-- Drafts belong to authenticated user
CREATE POLICY "Users can manage own drafts" ON drafts
  FOR ALL USING (auth.uid() = user_id);
```

---

## 🧪 Testing Strategy

### Unit Testing (Vitest)
- **Coverage**: All service methods, utilities
- **Target**: 90%+ coverage
- **Location**: `/tests/unit/`

```typescript
// Example test structure
describe('DraftService', () => {
  test('should generate draft for email', async () => {
    // Test implementation
  });
});
```

### Integration Testing
- **Scope**: API endpoints, database operations
- **Tools**: Supertest, test containers
- **Location**: `/tests/integration/`

### E2E Testing (Playwright)
- **Flows**: Login → Email sync → Draft generation
- **Browsers**: Chrome, Firefox, Safari
- **Location**: `/tests/e2e/`

### UI Testing (Cypress)
- **Components**: Dashboard, email list, draft editor
- **Snapshots**: Visual regression tests
- **Location**: `/tests/ui/`

### Performance Testing
- **Tool**: Lighthouse CI
- **Metrics**: Performance, Accessibility, SEO
- **Target**: All scores > 90

---

## 🚀 Deployment Pipeline

### Development Workflow
```
Feature Branch → Tests → PR → Review → Merge → Deploy
      ↓            ↓       ↓      ↓       ↓        ↓
   Develop     All Pass  Auto  Approve  Main   Staging
                         Tests                    ↓
                                              Production
```

### CI/CD Pipeline (GitHub Actions)
```yaml
name: CI/CD Pipeline
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    - Run linting
    - Run unit tests
    - Run integration tests
    - Generate coverage report

  e2e:
    - Run Playwright tests
    - Run Cypress tests

  deploy:
    - Deploy frontend to Vercel
    - Deploy backend to Render
    - Run Lighthouse audit
    - Create deployment report
```

### Deployment Environments
1. **Development**: Local development
2. **Staging**: Pre-production testing
3. **Production**: Live environment

### Monitoring & Alerts
- **Uptime**: Render health checks
- **Performance**: Lighthouse scheduled audits
- **Errors**: Sentry error tracking
- **Logs**: Centralized logging

---

## 🔧 LangChain Agent Architecture

### EmailDraftAgent Chain
```python
class EmailDraftAgent:
    def __init__(self):
        self.reasoning_llm = Claude(model="opus-4.1")
        self.writing_llm = Claude(model="sonnet-4.5")
        self.tools = [
            GmailReadTool(),
            GmailDraftTool(),
            SupabaseQueryTool(),
            PineconeSearchTool()
        ]

    async def process(self, email_id: str):
        # 1. Fetch email content
        email = await self.tools.gmail_read(email_id)

        # 2. Retrieve context
        context = await self.tools.pinecone_search(
            query=email.content,
            filter={"user_id": email.user_id}
        )

        # 3. Analyze with Opus
        analysis = await self.reasoning_llm.analyze({
            "email": email,
            "context": context,
            "task": "analyze_tone_intent_context"
        })

        # 4. Generate with Sonnet
        draft = await self.writing_llm.generate({
            "analysis": analysis,
            "style": user_preferences,
            "task": "write_email_reply"
        })

        # 5. Save draft
        await self.tools.supabase_save(draft)

        return draft
```

### Tools Implementation
```python
# Gmail Tool
class GmailReadTool(BaseTool):
    name = "gmail_read"
    description = "Read email content from Gmail"

# Supabase Tool
class SupabaseQueryTool(BaseTool):
    name = "supabase_query"
    description = "Query Supabase database"

# Pinecone Tool
class PineconeSearchTool(BaseTool):
    name = "pinecone_search"
    description = "Search vector embeddings"
```

---

## 🎯 MCP Integration Details

### 1. Supabase MCP
- **Operations**: CRUD for users, emails, drafts
- **Migrations**: Schema versioning
- **RLS**: Row-level security policies

### 2. Gmail MCP
- **Auth**: OAuth token management
- **Operations**: List, read, draft, send
- **Webhooks**: Push notification handling

### 3. LangChain MCP
- **Chains**: EmailDraftAgent execution
- **Memory**: Conversation history
- **Tools**: Dynamic tool loading

### 4. Pinecone MCP
- **Index**: email-context-v1
- **Operations**: Upsert, query, delete
- **Dimensions**: 1536 (text-embedding-3-small)

### 5. GitHub MCP
- **Workflow**: Feature branches → PR → Merge
- **Automation**: Test status checks
- **Releases**: Semantic versioning

### 6. Lighthouse MCP
- **Schedule**: Post-deployment audits
- **Metrics**: Performance, A11y, SEO, PWA
- **Reports**: `/reports/lighthouse-YYYYMMDD.md`

### 7. Render MCP
- **Services**: Backend API deployment
- **Logs**: Real-time log streaming
- **Scaling**: Auto-scaling policies

### 8. Vercel MCP
- **Deployment**: Frontend hosting
- **Preview**: Branch deployments
- **Analytics**: Web vitals tracking

---

## 📈 Performance Requirements

### Response Times
- **API Endpoints**: < 200ms (p95)
- **Draft Generation**: < 5s
- **Page Load**: < 1s (FCP)

### Scalability
- **Concurrent Users**: 10,000+
- **Emails/Day**: 100,000+
- **Storage**: Unlimited (Supabase)

### Reliability
- **Uptime**: 99.9%
- **Error Rate**: < 0.1%
- **Recovery Time**: < 5 minutes

---

## 🔄 Development Workflow

### 1. Feature Development
```bash
# Create feature branch
git checkout -b feature/email-threading

# Develop with hot reload
npm run dev         # Frontend
npm run dev:backend # Backend

# Run tests continuously
npm run test:watch

# Create PR when ready
gh pr create --title "Add email threading support"
```

### 2. Testing Protocol
```bash
# Before committing
npm run lint
npm run test
npm run test:e2e

# Generate coverage
npm run coverage
```

### 3. Deployment Process
```bash
# Staging deployment
git push origin develop

# Production deployment
git checkout main
git merge develop
git push origin main

# Verify deployment
npm run audit:lighthouse
```

---

## 📊 Success Criteria

### MVP Launch (Week 4)
- [ ] Google OAuth login working
- [ ] Basic email fetching
- [ ] Simple draft generation
- [ ] Minimal dashboard UI

### Beta Release (Week 8)
- [ ] Context-aware drafts
- [ ] Email threading support
- [ ] Draft history
- [ ] Performance optimization

### Production Release (Week 12)
- [ ] 90%+ test coverage
- [ ] Lighthouse scores > 90
- [ ] Full monitoring suite
- [ ] Documentation complete

---

## 🚨 Risk Mitigation

### Technical Risks
1. **Gmail API Rate Limits**
   - Solution: Implement exponential backoff
   - Cache frequently accessed data

2. **AI Response Quality**
   - Solution: User feedback loop
   - A/B testing different prompts

3. **Data Privacy**
   - Solution: Encryption at rest
   - Minimal data retention policy

### Operational Risks
1. **Scaling Issues**
   - Solution: Horizontal scaling on Render
   - Database connection pooling

2. **Cost Management**
   - Solution: Usage monitoring
   - Tier-based pricing model

---

## 📚 Additional Resources

### Documentation
- [Next.js 15 Docs](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [LangChain Docs](https://docs.langchain.com)
- [Claude API Docs](https://docs.anthropic.com)

### Repositories
- Frontend: `github.com/[org]/gmail-assistant-frontend`
- Backend: `github.com/[org]/gmail-assistant-backend`
- Infrastructure: `github.com/[org]/gmail-assistant-infra`

### Support
- Technical: `tech@gmail-assistant.com`
- Security: `security@gmail-assistant.com`
- Business: `hello@gmail-assistant.com`

---

*Last Updated: 2025-01-26*
*Version: 1.0.0*