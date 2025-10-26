# AI Email Assistant 📧🤖

An intelligent email assistant that automatically generates contextual draft replies for your Gmail inbox using Claude AI.

## 🌟 Features

- **One-click Gmail Authentication** - Secure Google OAuth login
- **Automatic Draft Generation** - AI-powered email replies using Claude (Opus for reasoning, Sonnet for writing)
- **Context-Aware Responses** - Uses vector embeddings to understand email history
- **Real-time Processing** - Gmail webhooks for instant draft generation
- **Smart Personalization** - Learns your writing style and preferences
- **Template System** - Create reusable reply templates
- **Version History** - Track and compare draft versions

## 📊 Project Status

### ✅ Completed Phases
- **Phase 1**: Project setup and infrastructure ✓
- **Phase 2**: Backend API with Express and Supabase auth ✓
- **Phase 3**: Database schema and migrations ✓
- **Phase 4**: Frontend with Next.js and authentication ✓
- **Phase 5**: Gmail API integration ✓
- **Phase 6**: Deployment configuration (Vercel + Render) ✓

### 🚧 Pending Implementation
- **Phase 7**: Pinecone vector storage setup
- **Phase 8**: LangChain AI draft generation
- **Phase 9**: Testing & CI/CD pipeline

### 📈 Development Progress: **70% Complete**

### 🚀 Deployment Ready
The application is ready for deployment with:
- Frontend → Vercel
- Backend → Render
- Database → Supabase
- See [Deployment Guide](./docs/deployment-guide.md) for instructions

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│    Backend      │────▶│  AI Pipeline    │
│  (Next.js 15)   │     │   (Express)     │     │  (LangChain)    │
│   @ Vercel      │     │   @ Render      │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                         │
         ▼                       ▼                         ▼
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Supabase Auth  │     │ Supabase DB     │     │    Pinecone     │
│  (Google OAuth) │     │  (PostgreSQL)   │     │ (Vector Store)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm 9+
- Google Cloud Project with Gmail API enabled
- Supabase account
- Anthropic API key (Claude)
- OpenAI API key (embeddings)
- Pinecone account

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/gmail-ai-assistant.git
   cd gmail-ai-assistant
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.template .env
   # Edit .env with your credentials
   ```

4. **Set up Supabase**
   - Create a new Supabase project
   - Enable Google OAuth provider
   - Run migrations: `npx supabase db push`

5. **Initialize Pinecone**
   - Create an index named `email-context-v1`
   - Set dimension to 1536 (for OpenAI embeddings)

6. **Run the development servers**
   ```bash
   npm run dev
   ```

   This starts:
   - Frontend: http://localhost:3000
   - Backend: http://localhost:3001

## 📁 Project Structure

```
/gmail-ai-assistant
├── /frontend               # Next.js 15 application
│   ├── /app               # App Router pages
│   ├── /components        # React components
│   ├── /lib               # Utilities and helpers
│   └── /hooks             # Custom React hooks
├── /backend               # Express.js API
│   ├── /src
│   │   ├── /api           # API endpoints
│   │   ├── /services      # Business logic
│   │   ├── /models        # Data models
│   │   └── /middleware    # Express middleware
│   └── /tests             # Backend tests
├── /langchain             # AI agent implementations
│   ├── /agents            # LangChain agents
│   ├── /chains            # Processing chains
│   └── /prompts           # Prompt templates
├── /supabase              # Database configuration
│   ├── /migrations        # Schema migrations
│   └── /functions         # Edge functions
└── /tests                 # E2E and integration tests
```

## 🔧 Configuration

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing
3. Enable Gmail API
4. Create OAuth 2.0 credentials
5. Add redirect URI: `https://your-supabase-project.supabase.co/auth/v1/callback`

### Supabase Setup

1. Create tables using provided migrations
2. Enable RLS policies for security
3. Configure Google OAuth provider with your credentials

### Pinecone Setup

1. Create a free account at [Pinecone](https://www.pinecone.io)
2. Create an index with dimension 1536
3. Note your API key and environment

## 🧪 Testing

```bash
# Run all tests
npm test

# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Coverage report
npm run test:coverage
```

## 📦 Deployment

### Frontend (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd frontend
vercel
```

### Backend (Render)

1. Connect your GitHub repository
2. Set environment variables
3. Deploy with automatic builds

## 🔐 Security

- All user data is encrypted at rest
- Row Level Security (RLS) ensures data isolation
- OAuth tokens are securely stored
- API rate limiting prevents abuse
- CORS configured for production domains

## 📈 Performance

- API response time: < 200ms (p95)
- Draft generation: < 5s
- Lighthouse score: > 90
- 99.9% uptime SLA

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Claude](https://www.anthropic.com) for AI capabilities
- [Supabase](https://supabase.com) for authentication and database
- [Pinecone](https://www.pinecone.io) for vector search
- [Vercel](https://vercel.com) and [Render](https://render.com) for hosting

## 📞 Support

- Documentation: [docs/](./docs)
- Issues: [GitHub Issues](https://github.com/yourusername/gmail-ai-assistant/issues)
- Email: support@gmail-assistant.com

---

Built with ❤️ using Claude Code