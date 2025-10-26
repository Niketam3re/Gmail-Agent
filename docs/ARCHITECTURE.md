# Architecture Overview

## System Design

The AI Email Assistant is built using a microservices architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Layer                             │
│  ┌─────────────────┐  ┌──────────────┐  ┌─────────────────┐    │
│  │   Web Browser   │  │ Mobile App   │  │  API Clients    │    │
│  └────────┬────────┘  └──────┬───────┘  └────────┬────────┘    │
└───────────┼──────────────────┼──────────────────┼──────────────┘
            │                  │                  │
┌───────────┼──────────────────┼──────────────────┼──────────────┐
│           │         Application Layer           │               │
│  ┌────────▼────────────────────────────────────▼────────┐       │
│  │              Next.js Frontend (Vercel)                │       │
│  │  - React Server Components                            │       │
│  │  - Supabase Auth Integration                          │       │
│  │  - Real-time WebSocket Updates                        │       │
│  └──────────────────────┬────────────────────────────────┘      │
│                         │                                        │
│  ┌──────────────────────▼────────────────────────────────┐      │
│  │              Express Backend (Render)                  │      │
│  │  - RESTful API Endpoints                              │      │
│  │  - Authentication Middleware                          │      │
│  │  - Background Job Processing                          │      │
│  └──────┬──────────────────────────────────┬─────────────┘      │
└─────────┼──────────────────────────────────┼────────────────────┘
          │                                  │
┌─────────┼──────────────────────────────────┼────────────────────┐
│         │            AI Layer              │                    │
│  ┌──────▼──────────┐  ┌───────────────────▼─────────────┐      │
│  │  LangChain      │  │     Claude API                  │      │
│  │  - Agents       │  │  - Opus 4.1 (Reasoning)         │      │
│  │  - Chains       │  │  - Sonnet 4.5 (Writing)        │      │
│  │  - Tools        │  │                                  │      │
│  └─────────────────┘  └──────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────┘
          │                                  │
┌─────────┼──────────────────────────────────┼────────────────────┐
│         │         Data Layer              │                    │
│  ┌──────▼──────────┐  ┌───────────────────▼─────────────┐      │
│  │   Supabase      │  │      Pinecone                   │      │
│  │  - PostgreSQL   │  │  - Vector Embeddings            │      │
│  │  - Auth         │  │  - Semantic Search              │      │
│  │  - Real-time    │  │                                  │      │
│  └─────────────────┘  └──────────────────────────────────┘      │
│                                                                 │
│  ┌───────────────────┐  ┌────────────────────────────────┐     │
│  │   Gmail API      │  │      Redis Cache               │     │
│  │  - Email Fetch   │  │  - Session Storage             │     │
│  │  - Webhooks      │  │  - Job Queue                   │     │
│  └───────────────────┘  └────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────────┘
```

## Key Components

### Frontend (Next.js 15)
- **Server Components**: For optimal performance and SEO
- **App Router**: Modern routing with layouts
- **Tailwind CSS**: Utility-first styling
- **Real-time Updates**: Supabase subscriptions

### Backend (Express.js)
- **RESTful API**: Clean endpoint design
- **JWT Authentication**: Secure token-based auth
- **Job Queue**: Bull for background processing
- **Webhook Handler**: Gmail push notifications

### AI Pipeline (LangChain)
- **EmailDraftAgent**: Orchestrates the AI workflow
- **Dual-Model Approach**:
  - Opus for analysis and reasoning
  - Sonnet for content generation
- **Context Retrieval**: Pinecone vector search
- **Prompt Templates**: Customizable prompts

### Database (Supabase)
- **PostgreSQL**: Relational data storage
- **Row Level Security**: Data isolation
- **Real-time Subscriptions**: Live updates
- **Edge Functions**: Serverless compute

### Vector Store (Pinecone)
- **Embeddings**: OpenAI text-embedding-3-small
- **Semantic Search**: Context retrieval
- **Metadata Filtering**: User-specific queries
- **High Performance**: <100ms queries

## Data Flow

### Email Processing Flow
1. Gmail sends webhook notification
2. Backend fetches new email via Gmail API
3. Email saved to Supabase
4. Embedding generated and stored in Pinecone
5. Draft generation triggered (if enabled)
6. User notified via WebSocket

### Draft Generation Flow
1. User requests draft or auto-generation triggers
2. Email content retrieved from database
3. Similar emails fetched from Pinecone
4. Opus analyzes intent and context
5. Sonnet generates draft content
6. Draft saved with confidence score
7. Frontend updated in real-time

## Security Architecture

### Authentication Flow
```
User → Google OAuth → Supabase Auth → JWT Token → API Access
```

### Data Protection
- **Encryption at Rest**: All sensitive data encrypted
- **TLS 1.3**: In-transit encryption
- **Token Security**: Refresh tokens encrypted
- **API Rate Limiting**: Prevent abuse
- **CORS**: Strict origin policies

### Access Control
- **RLS Policies**: Database-level security
- **JWT Validation**: Every API request
- **User Isolation**: Complete data separation
- **Audit Logs**: Track all actions

## Scalability Design

### Horizontal Scaling
- **Frontend**: Vercel edge network
- **Backend**: Render auto-scaling
- **Database**: Supabase managed scaling
- **Vector Store**: Pinecone serverless

### Performance Optimization
- **Caching**: Redis for frequent queries
- **CDN**: Static asset delivery
- **Database Indexes**: Optimized queries
- **Connection Pooling**: Efficient DB usage

### Load Distribution
- **Job Queue**: Async processing
- **Webhook Queue**: Prevent overload
- **Rate Limiting**: Fair usage
- **Circuit Breakers**: Fault tolerance

## Deployment Architecture

### Production Environment
```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│     Vercel      │     │     Render      │     │    Supabase     │
│   (Frontend)    │────▶│   (Backend)     │────▶│   (Database)    │
│                 │     │                 │     │                 │
│  Edge Network   │     │  Auto-scaling   │     │   Managed DB    │
│  Global CDN     │     │  Health Checks  │     │   Backups       │
│  SSL/TLS        │     │  Zero-downtime  │     │   HA Replicas   │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### CI/CD Pipeline
```
GitHub Push → GitHub Actions → Tests → Build → Deploy
     │                │                          │
     │                ├── Unit Tests             ├── Vercel (Frontend)
     │                ├── Integration Tests      └── Render (Backend)
     │                └── E2E Tests
     │
     └── Branch Protection → Code Review → Merge
```

## Monitoring & Observability

### Application Monitoring
- **Sentry**: Error tracking
- **Lighthouse CI**: Performance metrics
- **Custom Metrics**: Business KPIs
- **Health Checks**: Uptime monitoring

### Infrastructure Monitoring
- **Render Metrics**: CPU, Memory, Response times
- **Vercel Analytics**: Web Vitals
- **Supabase Dashboard**: Query performance
- **Pinecone Console**: Vector operations

### Logging Strategy
- **Structured Logging**: JSON format
- **Log Levels**: Error, Warn, Info, Debug
- **Centralized Storage**: CloudWatch/Datadog
- **Log Retention**: 30 days

## Disaster Recovery

### Backup Strategy
- **Database**: Daily automated backups
- **Code**: Git version control
- **Configs**: Encrypted secret storage
- **Vectors**: Pinecone persistence

### Recovery Procedures
- **RTO**: < 1 hour
- **RPO**: < 24 hours
- **Rollback**: Automated via CI/CD
- **Data Recovery**: Point-in-time restore

## Future Considerations

### Planned Enhancements
- GraphQL API migration
- Kubernetes deployment
- Multi-region support
- Offline capabilities

### Scaling Preparations
- Database sharding strategy
- Microservices decomposition
- Event-driven architecture
- Edge computing integration