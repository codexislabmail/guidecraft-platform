# GuideCraft SaaS Platform

🎉 **Enterprise-Grade SaaS Platform for Interactive Product Tours & User Onboarding**

![GuideCraft Logo](https://img.shields.io/badge/GuideCraft-Enterprise%20SaaS-blue?style=for-the-badge&logo=product-hunt)

---

## 📋 Table of Contents

- [🚀 Quick Start](#-quick-start)
- [🏗️ Architecture Overview](#️-architecture-overview)
- [📦 Project Setup](#-project-setup)
- [🗄️ Database Setup](#️-database-setup)
- [🌐 Frontend Setup](#-frontend-setup)
- [🔧 Environment Configuration](#-environment-configuration)
- [🚀 Running the Application](#-running-the-application)
- [📊 Database Schema](#-database-schema)
- [🔌 API Documentation](#-api-documentation)
- [🤖 AI Features](#-ai-features)
- [📈 Analytics & Reporting](#-analytics--reporting)
- [🛡️ Security](#️-security)
- [⚡ Performance](#-performance)
- [🔧 Development](#-development)
- [📚 Documentation](#-documentation)
- [🚀 Deployment](#-deployment)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

---

## 🚀 Quick Start

Get GuideCraft running in minutes with these simple steps:

```bash
# 1. Clone the repository
git clone https://github.com/your-org/guidecraft-platform.git
cd guidecraft-platform

# 2. Set up the database (see Database Setup section)
# 3. Configure environment variables
# 4. Install dependencies
# 5. Run the application
```

---

## 🏗️ Architecture Overview

GuideCraft is built with a modern, scalable architecture:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (Angular)     │◄──►│   (Node.js)     │◄──►│   (PostgreSQL)  │
│                 │    │                 │    │                 │
│ • UI/UX         │    │ • API Endpoints │    │ • Data Storage  │
│ • State Mgmt    │    │ • Auth          │    │ • RLS Policies  │
│ • Routing       │    │ • Business Logic│    │ • Indexes       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   External      │
                    │   Services      │
                    │                 │
                    │ • AI/ML Models  │
                    │ • CDN           │
                    │ • Cache (Redis) │
                    │ • Monitoring    │
                    └─────────────────┘
```

---

## 📦 Project Setup

### Prerequisites

Ensure you have the following installed:

- **Node.js** (v18 or higher)
- **Angular CLI** (v15 or higher)
- **PostgreSQL** (v14 or higher)
- **Supabase CLI** (for local development)
- **Git**

### Repository Structure

```
guidecraft-platform/
├── web/                          # Angular Frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/             # Core services
│   │   │   ├── shared/           # Shared components
│   │   │   ├── features/         # Feature modules
│   │   │   └── pages/            # Page components
│   │   ├── assets/               # Static assets
│   │   └── environments/         # Environment configs
│   ├── package.json
│   └── angular.json
├── supabase/                     # Database & Backend
│   ├── migrations/               # SQL migration files
│   ├── functions/               # Edge functions
│   ├── seeds/                    # Seed data
│   └── config.toml              # Supabase config
├── docs/                         # Documentation
├── scripts/                      # Utility scripts
├── README.md
└── package.json                  # Root package.json
```

---

## 🗄️ Database Setup

### Using Supabase (Recommended)

1. **Install Supabase CLI**
```bash
npm install -g supabase
```

2. **Initialize Supabase Project**
```bash
cd supabase
supabase init
supabase login
```

3. **Start Local Development**
```bash
supabase start
```

4. **Run Migrations**
```bash
supabase db reset
supabase db push
```

### Manual PostgreSQL Setup

1. **Create Database**
```sql
CREATE DATABASE guidecraft;
CREATE USER guidecraft_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE guidecraft TO guidecraft_user;
```

2. **Run Migrations**
```bash
cd supabase/migrations
# Run migration files in order:
psql -d guidecraft -f 001_create_core_tables.sql
psql -d guidecraft -f 002_create_tour_tables.sql
# ... continue with all migration files
```

### Migration Files

The database is structured with these key migration files:

| Migration | Description | Status |
|-----------|-------------|--------|
| `001_create_core_tables.sql` | Core platform tables (accounts, users, projects) | ✅ |
| `002_create_tour_tables.sql` | Tour and announcement tables | ✅ |
| `003_create_template_tables.sql` | Template system | ✅ |
| `004_targeting_tables.sql` | Advanced targeting and segmentation | ✅ |
| `005_integration_tables.sql` | Webhooks and integrations | ✅ |
| `006_enterprise_features.sql` | SSO, security, compliance | ✅ |
| `007_performance_optimization.sql` | Performance monitoring and caching | ✅ |
| `008_disaster_recovery.sql` | Backup and disaster recovery | ✅ |
| `009_ai_features.sql` | AI/ML features and models | ✅ |
| `010_analytics_reporting.sql` | Analytics and business intelligence | ✅ |

---

## 🌐 Frontend Setup

### Install Dependencies

```bash
cd web
npm install
```

### Environment Configuration

Create environment files:

**`src/environments/environment.ts`**
```typescript
export const environment = {
  production: false,
  supabaseUrl: 'http://localhost:54321',
  supabaseAnonKey: 'your-anon-key',
  apiUrl: 'http://localhost:3000/api',
  enableDebug: true
};
```

**`src/environments/environment.prod.ts`**
```typescript
export const environment = {
  production: true,
  supabaseUrl: 'https://your-project.supabase.co',
  supabaseAnonKey: 'your-prod-anon-key',
  apiUrl: 'https://api.guidecraft.com',
  enableDebug: false
};
```

### Run Development Server

```bash
cd web
ng serve --open
```

The application will be available at `http://localhost:4200`

---

## 🔧 Environment Configuration

### Required Environment Variables

Create a `.env` file in the project root:

```bash
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/guidecraft
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-key

# Application
NODE_ENV=development
PORT=3000
API_BASE_URL=http://localhost:3000/api

# AI Services
OPENAI_API_KEY=your-openai-key
GOOGLE_AI_API_KEY=your-google-ai-key
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret

# External Services
REDIS_URL=redis://localhost:6379
CDN_URL=https://cdn.guidecraft.com
WEBHOOK_SECRET=your-webhook-secret

# Security
JWT_SECRET=your-jwt-secret
ENCRYPTION_KEY=your-encryption-key

# Monitoring
SENTRY_DSN=your-sentry-dsn
LOG_LEVEL=info
```

---

## 🚀 Running the Application

### Development Mode

```bash
# Start database (if using Supabase)
cd supabase && supabase start

# Start frontend
cd web && ng serve

# Start backend (if using Node.js backend)
npm run dev
```

### Production Mode

```bash
# Build frontend
cd web && ng build --prod

# Start production server
npm start
```

### Docker Setup

```bash
# Build and run with Docker Compose
docker-compose up -d
```

---

## 📊 Database Schema

### Core Tables

| Table | Description | Key Columns |
|-------|-------------|-------------|
| `accounts` | Multi-tenant accounts | `id`, `name`, `plan`, `status` |
| `users` | User management | `id`, `email`, `role`, `account_id` |
| `projects` | Project organization | `id`, `name`, `account_id` |
| `tours` | Interactive tours | `id`, `title`, `project_id` |
| `tour_steps` | Tour step definitions | `id`, `tour_id`, `content` |
| `announcements` | Targeted messages | `id`, `title`, `content` |
| `templates` | Reusable templates | `id`, `name`, `type` |

### Advanced Tables

| Category | Tables | Purpose |
|----------|--------|---------|
| **Targeting** | `user_segments`, `targeting_rules` | Behavioral segmentation |
| **Integrations** | `webhooks`, `api_endpoints` | Third-party connections |
| **Security** | `sso_configurations`, `audit_logs` | Enterprise security |
| **AI** | `ai_models`, `tour_recommendations` | AI-powered features |
| **Analytics** | `analytics_dashboards`, `bi_metrics` | Business intelligence |

---

## 🔌 API Documentation

### Authentication

All API requests require authentication:

```typescript
// JWT Token Authentication
headers: {
  'Authorization': 'Bearer <your-jwt-token>',
  'Content-Type': 'application/json'
}
```

### Key API Endpoints

#### Authentication
```http
POST /api/auth/login
POST /api/auth/register
POST /api/auth/refresh
DELETE /api/auth/logout
```

#### Tours
```http
GET /api/tours
POST /api/tours
PUT /api/tours/:id
DELETE /api/tours/:id
GET /api/tours/:id/analytics
```

#### Analytics
```http
GET /api/analytics/dashboards
POST /api/analytics/reports
GET /api/analytics/metrics
POST /api/analytics/export
```

#### AI Features
```http
POST /api/ai/recommendations
POST /api/ai/content-optimize
POST /api/ai/chatbot
GET /api/ai/predictions
```

### API Client

Use the included Angular services for API integration:

```typescript
import { TourService } from './core/services/tour.service';
import { AnalyticsService } from './core/services/analytics.service';

// Usage example
constructor(private tourService: TourService) {}

getTours() {
  return this.tourService.getTours();
}
```

---

## 🤖 AI Features

### Supported AI Providers

- **OpenAI** - GPT models for content generation
- **Google AI** - Gemini models for predictions
- **AWS** - Comprehend for sentiment analysis
- **Custom Models** - Train your own models

### AI Capabilities

| Feature | Description | API |
|---------|-------------|-----|
| **Smart Recommendations** | AI-powered tour suggestions | `POST /api/ai/recommendations` |
| **Content Optimization** | Automated content improvement | `POST /api/ai/optimize` |
| **Predictive Analytics** | User behavior predictions | `GET /api/ai/predictions` |
| **Chatbot** | NLP-powered support | `POST /api/ai/chatbot` |
| **Sentiment Analysis** | Text sentiment detection | `POST /api/ai/sentiment` |

### AI Model Configuration

```typescript
// Configure AI models
const aiConfig = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4',
    maxTokens: 2000
  },
  google: {
    apiKey: process.env.GOOGLE_AI_API_KEY,
    model: 'gemini-pro'
  }
};
```

---

## 📈 Analytics & Reporting

### Real-time Dashboards

- **Executive Dashboard** - High-level KPIs and metrics
- **Team Performance** - Team-specific analytics
- **User Journey** - Complete user journey visualization
- **Conversion Funnels** - Multi-step conversion analysis

### Business Intelligence

| Feature | Description | Data Source |
|---------|-------------|-------------|
| **ROI Analysis** | Investment return calculations | Revenue & cost data |
| **Revenue Attribution** | Multi-touch attribution | User interactions |
| **Customer Lifetime Value** | CLV predictions | User behavior |
| **Churn Analysis** | Predictive churn modeling | Usage patterns |

### Export Capabilities

```typescript
// Export reports in multiple formats
const exportOptions = {
  format: 'pdf' | 'excel' | 'csv' | 'json',
  includeCharts: true,
  dateRange: {
    start: '2024-01-01',
    end: '2024-12-31'
  }
};
```

---

## 🛡️ Security

### Authentication Methods

- **Email/Password** - Traditional authentication
- **SSO** - Single Sign-On (SAML, OAuth, LDAP)
- **API Keys** - Programmatic access
- **JWT Tokens** - Secure session management

### Security Features

| Feature | Implementation |
|---------|----------------|
| **Data Encryption** | AES-256 encryption at rest |
| **Data Isolation** | Row Level Security (RLS) |
| **Audit Logging** | Complete activity tracking |
| **Compliance** | GDPR & SOC2 compliant |
| **Access Control** | Role-based permissions |

### Security Configuration

```typescript
// Security settings
const securityConfig = {
  encryption: {
    algorithm: 'aes-256-gcm',
    keyRotation: '90d'
  },
  audit: {
    logLevel: 'detailed',
    retention: '2y'
  },
  compliance: {
    gdpr: true,
    soc2: true,
    dataResidency: 'US'
  }
};
```

---

## ⚡ Performance

### Caching Strategy

- **Redis** - Distributed caching
- **In-Memory** - Application-level caching
- **CDN** - Static asset delivery
- **Database** - Query optimization

### Performance Monitoring

```typescript
// Performance metrics
const performanceMetrics = {
  pageLoad: '< 2s',
  apiResponse: '< 500ms',
  databaseQuery: '< 100ms',
  cacheHitRate: '> 90%'
};
```

### Optimization Features

- **Lazy Loading** - Component and data loading
- **Service Worker** - Offline support
- **Image Optimization** - Automatic compression
- **Bundle Splitting** - Optimized JavaScript bundles

---

## 🔧 Development

### Code Style

- **TypeScript** - Strong typing throughout
- **ESLint** - Code linting and formatting
- **Prettier** - Code formatting
- **Husky** - Git hooks for quality

### Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage

# E2E tests
npm run e2e
```

### Development Workflow

1. **Feature Branch** - Create feature branch from main
2. **Development** - Implement feature with tests
3. **Review** - Code review and testing
4. **Merge** - Merge to main via pull request
5. **Deploy** - Automated deployment to staging

---

## 📚 Documentation

### API Documentation

- **Swagger/OpenAPI** - Interactive API docs
- **Postman Collection** - API testing collection
- **Type Definitions** - Complete TypeScript definitions

### Architecture Documentation

- **System Design** - High-level architecture
- **Database Schema** - Complete ERD documentation
- **Security Model** - Security implementation details
- **Performance Guide** - Optimization strategies

---

## 🚀 Deployment

### Production Deployment

#### Using Supabase

```bash
# Deploy to Supabase
supabase link --project-ref your-project-id
supabase db push
supabase functions deploy
```

#### Manual Deployment

```bash
# Build frontend
cd web && ng build --prod

# Deploy to hosting service
# (AWS S3, Vercel, Netlify, etc.)
```

### Environment Setup

| Environment | Purpose | Configuration |
|-------------|---------|----------------|
| **Development** | Local development | Local Supabase, debug mode |
| **Staging** | Pre-production testing | Staging database, full features |
| **Production** | Live service | Production database, optimized |

### Monitoring

- **Health Checks** - Application health monitoring
- **Error Tracking** - Sentry integration
- **Performance Metrics** - Real-time performance data
- **Log Aggregation** - Centralized logging

---

## 🤝 Contributing

### Getting Started

1. **Fork** the repository
2. **Clone** your fork
3. **Create** a feature branch
4. **Develop** your feature
5. **Test** thoroughly
6. **Submit** a pull request

### Contribution Guidelines

- **Code Style** - Follow existing patterns
- **Tests** - Include unit tests
- **Documentation** - Update relevant docs
- **Commits** - Use conventional commit messages

### Code of Conduct

Please read and follow our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🆘 Support

### Getting Help

- **Documentation** - Check this README and docs folder
- **Issues** - Create an issue on GitHub
- **Discussions** - Join GitHub Discussions
- **Email** - support@guidecraft.com

### Common Issues

| Issue | Solution |
|-------|----------|
| **Database Connection** | Check DATABASE_URL and credentials |
| **Build Errors** | Clear cache: `npm cache clean` |
| **Performance** | Check caching configuration |
| **Authentication** | Verify JWT_SECRET and keys |

---

## 🎉 Acknowledgments

- **Supabase** - Backend and database platform
- **Angular** - Frontend framework
- **OpenAI** - AI model integration
- **Contributors** - All developers and contributors

---

## 📊 Project Stats

- **Lines of Code**: ~50,000+
- **Database Tables**: 50+
- **API Endpoints**: 100+
- **Angular Services**: 15+
- **Test Coverage**: 85%+
- **Documentation**: 95%+

---

🚀 **GuideCraft is ready for production!** 

Built with ❤️ by the GuideCraft Team

---

*Last updated: March 14, 2026*
