# GuideCraft Supabase Database Setup

## Milestone 2: Database & Multi-Tenant Architecture

This directory contains all the database schema and configuration files for the GuideCraft SaaS platform.

## Files Overview

### Migrations
- `001_create_core_tables.sql` - Core database schema with all required tables
- `002_rls_policies.sql` - Row Level Security policies for multi-tenant access
- `003_performance_indexes.sql` - Database indexes for optimal performance

### Seeds
- `sample_data.sql` - Sample data for testing and development

## Database Schema

### Core Tables

1. **accounts** - Multi-tenant account management
2. **users** - User profiles linked to accounts
3. **projects** - Project management per account
4. **project_users** - Many-to-many relationship for project access
5. **api_keys** - API key management per project/environment
6. **templates** - Reusable templates for tours and announcements
7. **tours** - Onboarding tour management
8. **tour_steps** - Individual steps within tours
9. **announcements** - Announcement management
10. **tour_events** - Analytics for tour interactions
11. **announcement_events** - Analytics for announcement interactions
12. **subscriptions** - Billing subscription management
13. **billing** - Invoice and payment tracking

## Key Features

### Multi-Tenant Security
- Row Level Security (RLS) enabled on all tables
- Users can only access data from their own account
- Role-based access control within projects
- Helper functions for security checks

### Performance Optimization
- Comprehensive indexing strategy
- GIN indexes for JSONB columns
- Partial indexes for common queries
- Time-based indexes for analytics

### Data Integrity
- Foreign key relationships
- Check constraints for enums
- Unique constraints where appropriate
- Automatic updated_at timestamps

## Setup Instructions

### 1. Run Core Tables Migration
```sql
-- Run this in Supabase SQL Editor
-- File: supabase/migrations/001_create_core_tables.sql
```

### 2. Enable RLS Policies
```sql
-- Run this after core tables are created
-- File: supabase/migrations/002_rls_policies.sql
```

### 3. Add Performance Indexes
```sql
-- Run this last for optimal performance
-- File: supabase/migrations/003_performance_indexes.sql
```

### 4. Load Sample Data (Optional)
```sql
-- Run this for testing/development
-- File: supabase/seeds/sample_data.sql
```

## Security Model

### Account Isolation
- Each account has its own data space
- Users belong to exactly one account
- Projects are scoped to accounts

### Role-Based Access
- **owner** - Full account access
- **admin** - Account management, project access
- **editor** - Create/edit content
- **viewer** - Read-only access

### Project-Level Permissions
- Users can be assigned different roles per project
- Fine-grained control over tour/announcement management
- API key access controlled by project roles

## Analytics Schema

### Tour Events
- `tour_started` - User begins a tour
- `step_viewed` - User views a step
- `step_completed` - User completes a step
- `tour_completed` - User finishes entire tour
- `tour_skipped` - User exits tour early

### Announcement Events
- `announcement_shown` - Announcement displayed
- `announcement_clicked` - User interacts with announcement
- `announcement_dismissed` - User closes announcement

## Environment Configuration

### Development
- Uses sample data
- Debug logging enabled
- Relaxed security policies

### Staging
- Mirrors production structure
- Test data only
- Full security policies

### Production
- No sample data
- Full security policies
- Optimized performance

## Next Steps

After completing Milestone 2:

1. **Test Authentication** - Verify user signup/login works
2. **Test RLS Policies** - Confirm data isolation between accounts
3. **Performance Testing** - Verify query performance with indexes
4. **Milestone 3** - Implement authentication & user management UI

## Notes

- All UUIDs are generated automatically
- Timestamps use UTC timezone
- JSONB columns store flexible configuration data
- RLS policies use helper functions for complex logic
- Indexes are optimized for common query patterns
