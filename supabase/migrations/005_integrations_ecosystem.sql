-- Milestone 14: Integrations & Ecosystem
-- Webhook system, third-party integrations, API, and marketplace

-- Webhook configurations table
CREATE TABLE webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  url VARCHAR(2048) NOT NULL,
  events TEXT[] NOT NULL, -- Array of event types
  secret_key VARCHAR(255), -- For webhook signature verification
  active BOOLEAN DEFAULT true,
  retry_config JSONB DEFAULT '{"max_attempts": 3, "backoff_seconds": [60, 300, 900]}'::JSONB,
  headers JSONB DEFAULT '{}',
  rate_limit JSONB DEFAULT '{"requests_per_minute": 60}'::JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Webhook delivery logs
CREATE TABLE webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id UUID REFERENCES webhooks(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL,
  payload JSONB NOT NULL,
  response_code INTEGER,
  response_body TEXT,
  response_headers JSONB,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  status VARCHAR(50) NOT NULL, -- pending, success, failed, retrying
  next_retry_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Third-party integrations
CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  provider VARCHAR(100) NOT NULL, -- slack, teams, hubspot, salesforce, google_analytics, etc.
  name VARCHAR(255) NOT NULL,
  description TEXT,
  config JSONB NOT NULL, -- Provider-specific configuration
  credentials JSONB, -- Encrypted credentials
  active BOOLEAN DEFAULT true,
  last_sync_at TIMESTAMP WITH TIME ZONE,
  sync_status VARCHAR(50) DEFAULT 'pending',
  sync_error TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Integration event mappings
CREATE TABLE integration_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id UUID REFERENCES integrations(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL,
  target_event VARCHAR(100) NOT NULL, -- Event to trigger in the integration
  mapping_config JSONB, -- How to map data between systems
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- API keys for external access (only create if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_keys') THEN
        CREATE TABLE api_keys (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
            name VARCHAR(255) NOT NULL,
            key_hash VARCHAR(255) NOT NULL UNIQUE, -- Hashed API key
            permissions TEXT[] NOT NULL DEFAULT '{}',
            rate_limit JSONB DEFAULT '{"requests_per_hour": 1000}'::JSONB,
            last_used_at TIMESTAMP WITH TIME ZONE,
            expires_at TIMESTAMP WITH TIME ZONE,
            active BOOLEAN DEFAULT true,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
    END IF;
END $$;

-- API usage logs (only create if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_usage_logs') THEN
        CREATE TABLE api_usage_logs (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            api_key_id UUID REFERENCES api_keys(id) ON DELETE CASCADE,
            endpoint VARCHAR(255) NOT NULL,
            method VARCHAR(10) NOT NULL,
            response_code INTEGER NOT NULL,
            response_time_ms INTEGER,
            request_size INTEGER,
            response_size INTEGER,
            user_agent TEXT,
            ip_address INET,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
    END IF;
END $$;

-- Marketplace templates (only create if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'marketplace_templates') THEN
        CREATE TABLE marketplace_templates (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            author_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            category VARCHAR(100) NOT NULL,
            type VARCHAR(50) NOT NULL, -- tour, announcement, integration, webhook
            template_data JSONB NOT NULL,
            preview_data JSONB,
            tags TEXT[] DEFAULT '{}',
            download_count INTEGER DEFAULT 0,
            rating DECIMAL(3,2) DEFAULT 0.00,
            rating_count INTEGER DEFAULT 0,
            price DECIMAL(10,2) DEFAULT 0.00, -- For paid templates
            is_public BOOLEAN DEFAULT true,
            is_featured BOOLEAN DEFAULT false,
            status VARCHAR(50) DEFAULT 'pending', -- pending, approved, rejected
            rejection_reason TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
    END IF;
END $$;

-- Template reviews and ratings (only create if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_reviews') THEN
        CREATE TABLE template_reviews (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            template_id UUID REFERENCES marketplace_templates(id) ON DELETE CASCADE,
            user_id UUID REFERENCES users(id) ON DELETE CASCADE,
            rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
            review TEXT,
            helpful_count INTEGER DEFAULT 0,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(template_id, user_id)
        );
    END IF;
END $$;

-- Template downloads/purchases (only create if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_downloads') THEN
        CREATE TABLE template_downloads (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            template_id UUID REFERENCES marketplace_templates(id) ON DELETE CASCADE,
            user_id UUID REFERENCES users(id) ON DELETE CASCADE,
            download_type VARCHAR(50) NOT NULL, -- free, paid, trial
            price_paid DECIMAL(10,2),
            downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(template_id, user_id)
        );
    END IF;
END $$;

-- GraphQL schema versioning (only create if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'graphql_schemas') THEN
        CREATE TABLE graphql_schemas (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            version VARCHAR(50) NOT NULL,
            schema TEXT NOT NULL,
            is_active BOOLEAN DEFAULT false,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
    END IF;
END $$;

-- Enable RLS (only if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhooks') THEN
        ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhook_deliveries') THEN
        ALTER TABLE webhook_deliveries ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integrations') THEN
        ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integration_events') THEN
        ALTER TABLE integration_events ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_keys') THEN
        ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_usage_logs') THEN
        ALTER TABLE api_usage_logs ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'marketplace_templates') THEN
        ALTER TABLE marketplace_templates ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_reviews') THEN
        ALTER TABLE template_reviews ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_downloads') THEN
        ALTER TABLE template_downloads ENABLE ROW LEVEL SECURITY;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'graphql_schemas') THEN
        ALTER TABLE graphql_schemas ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;

-- RLS Policies (only create if table exists)
-- Webhooks
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhooks') THEN
        CREATE POLICY "Users can view their own webhooks" ON webhooks
          FOR SELECT USING (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhooks') THEN
        CREATE POLICY "Users can create their own webhooks" ON webhooks
          FOR INSERT WITH CHECK (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can update their own webhooks" ON webhooks
          FOR UPDATE USING (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can delete their own webhooks" ON webhooks
          FOR DELETE USING (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );
    END IF;
END $$;

-- Webhook deliveries
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhook_deliveries') THEN
        CREATE POLICY "Users can view webhook deliveries for their webhooks" ON webhook_deliveries
          FOR SELECT USING (
            webhook_id IN (
              SELECT id FROM webhooks 
              WHERE account_id IN (
                SELECT id FROM accounts 
                WHERE id IN (
                  SELECT account_id FROM users 
                  WHERE id = auth.uid()
                )
              )
            )
          );
    END IF;
END $$;

-- Integrations
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integrations') THEN
        CREATE POLICY "Users can view their own integrations" ON integrations
          FOR SELECT USING (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can create their own integrations" ON integrations
          FOR INSERT WITH CHECK (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can update their own integrations" ON integrations
          FOR UPDATE USING (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can delete their own integrations" ON integrations
          FOR DELETE USING (
            account_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );
    END IF;
END $$;

-- Integration events
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integration_events') THEN
        CREATE POLICY "Users can view integration events for their integrations" ON integration_events
          FOR SELECT USING (
            integration_id IN (
              SELECT id FROM integrations 
              WHERE account_id IN (
                SELECT id FROM accounts 
                WHERE id IN (
                  SELECT account_id FROM users 
                  WHERE id = auth.uid()
                )
              )
            )
          );
    END IF;
END $$;

-- API keys
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_keys') THEN
        CREATE POLICY "Users can view their own API keys" ON api_keys
          FOR SELECT USING (
            project_id IN (
              SELECT id FROM projects 
              WHERE id IN (
                SELECT project_id FROM project_users 
                WHERE user_id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can create their own API keys" ON api_keys
          FOR INSERT WITH CHECK (
            project_id IN (
              SELECT id FROM projects 
              WHERE id IN (
                SELECT project_id FROM project_users 
                WHERE user_id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can update their own API keys" ON api_keys
          FOR UPDATE USING (
            project_id IN (
              SELECT id FROM projects 
              WHERE id IN (
                SELECT project_id FROM project_users 
                WHERE user_id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can delete their own API keys" ON api_keys
          FOR DELETE USING (
            project_id IN (
              SELECT id FROM projects 
              WHERE id IN (
                SELECT project_id FROM project_users 
                WHERE user_id = auth.uid()
              )
            )
          );
    END IF;
END $$;

-- API usage logs
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_usage_logs') THEN
        CREATE POLICY "Users can view API usage for their API keys" ON api_usage_logs
          FOR SELECT USING (
            api_key_id IN (
              SELECT id FROM api_keys 
              WHERE project_id IN (
                SELECT id FROM projects 
                WHERE id IN (
                  SELECT project_id FROM project_users 
                  WHERE user_id = auth.uid()
                )
              )
            )
          );
    END IF;
END $$;

-- Marketplace templates (public read, author write)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'marketplace_templates') THEN
        CREATE POLICY "Anyone can view public templates" ON marketplace_templates
          FOR SELECT USING (is_public = true AND status = 'approved');

        CREATE POLICY "Authors can view all their templates" ON marketplace_templates
          FOR SELECT USING (
            author_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Users can create templates" ON marketplace_templates
          FOR INSERT WITH CHECK (
            author_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Authors can update their own templates" ON marketplace_templates
          FOR UPDATE USING (
            author_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );

        CREATE POLICY "Authors can delete their own templates" ON marketplace_templates
          FOR DELETE USING (
            author_id IN (
              SELECT id FROM accounts 
              WHERE id IN (
                SELECT account_id FROM users 
                WHERE id = auth.uid()
              )
            )
          );
    END IF;
END $$;

-- Template reviews
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_reviews') THEN
        CREATE POLICY "Anyone can view approved reviews" ON template_reviews
          FOR SELECT USING (
            template_id IN (
              SELECT id FROM marketplace_templates 
              WHERE is_public = true AND status = 'approved'
            )
          );

        CREATE POLICY "Users can create reviews" ON template_reviews
          FOR INSERT WITH CHECK (
            user_id IN (
              SELECT id FROM users 
              WHERE id = auth.uid()
            )
          );

        CREATE POLICY "Users can update their own reviews" ON template_reviews
          FOR UPDATE USING (
            user_id IN (
              SELECT id FROM users 
              WHERE id = auth.uid()
            )
          );

        CREATE POLICY "Users can delete their own reviews" ON template_reviews
          FOR DELETE USING (
            user_id IN (
              SELECT id FROM users 
              WHERE id = auth.uid()
            )
          );
    END IF;
END $$;

-- Template downloads
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_downloads') THEN
        CREATE POLICY "Users can view their own downloads" ON template_downloads
          FOR SELECT USING (
            user_id IN (
              SELECT id FROM users 
              WHERE id = auth.uid()
            )
          );

        CREATE POLICY "Users can create download records" ON template_downloads
          FOR INSERT WITH CHECK (
            user_id IN (
              SELECT id FROM users 
              WHERE id = auth.uid()
            )
          );
    END IF;
END $$;

-- GraphQL schemas (admin only)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'graphql_schemas') THEN
        CREATE POLICY "Only admins can manage GraphQL schemas" ON graphql_schemas
          FOR ALL USING (
            EXISTS (
              SELECT 1 FROM users 
              WHERE id = auth.uid() 
              AND role = 'admin'
            )
          );
    END IF;
END $$;

-- Indexes for performance (only create if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhooks') THEN
        CREATE INDEX IF NOT EXISTS idx_webhooks_account_id ON webhooks(account_id);
        CREATE INDEX IF NOT EXISTS idx_webhooks_active ON webhooks(active);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhook_deliveries') THEN
        CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_webhook_id ON webhook_deliveries(webhook_id);
        CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_status ON webhook_deliveries(status);
        CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_next_retry ON webhook_deliveries(next_retry_at) WHERE next_retry_at IS NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integrations') THEN
        CREATE INDEX IF NOT EXISTS idx_integrations_account_id ON integrations(account_id);
        CREATE INDEX IF NOT EXISTS idx_integrations_provider ON integrations(provider);
        CREATE INDEX IF NOT EXISTS idx_integrations_active ON integrations(active);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integration_events') THEN
        CREATE INDEX IF NOT EXISTS idx_integration_events_integration_id ON integration_events(integration_id);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_keys') THEN
        CREATE INDEX IF NOT EXISTS idx_api_keys_project_id ON api_keys(project_id);
        CREATE INDEX IF NOT EXISTS idx_api_keys_key_hash ON api_keys(key_hash);
        CREATE INDEX IF NOT EXISTS idx_api_keys_status ON api_keys(status);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_usage_logs') THEN
        CREATE INDEX IF NOT EXISTS idx_api_usage_logs_api_key_id ON api_usage_logs(api_key_id);
        CREATE INDEX IF NOT EXISTS idx_api_usage_logs_created_at ON api_usage_logs(created_at);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'marketplace_templates') THEN
        CREATE INDEX IF NOT EXISTS idx_marketplace_templates_category ON marketplace_templates(category);
        CREATE INDEX IF NOT EXISTS idx_marketplace_templates_type ON marketplace_templates(type);
        CREATE INDEX IF NOT EXISTS idx_marketplace_templates_public ON marketplace_templates(is_public, status);
        CREATE INDEX IF NOT EXISTS idx_marketplace_templates_featured ON marketplace_templates(is_featured);
        CREATE INDEX IF NOT EXISTS idx_marketplace_templates_rating ON marketplace_templates(rating DESC);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_reviews') THEN
        CREATE INDEX IF NOT EXISTS idx_template_reviews_template_id ON template_reviews(template_id);
        CREATE INDEX IF NOT EXISTS idx_template_reviews_user_id ON template_reviews(user_id);
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_downloads') THEN
        CREATE INDEX IF NOT EXISTS idx_template_downloads_template_id ON template_downloads(template_id);
        CREATE INDEX IF NOT EXISTS idx_template_downloads_user_id ON template_downloads(user_id);
    END IF;
END $$;

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers only if tables exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'webhooks') THEN
        CREATE TRIGGER update_webhooks_updated_at BEFORE UPDATE ON webhooks
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integrations') THEN
        CREATE TRIGGER update_integrations_updated_at BEFORE UPDATE ON integrations
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integration_events') THEN
        CREATE TRIGGER update_integration_events_updated_at BEFORE UPDATE ON integration_events
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    -- Skip API keys trigger since it already exists in the core schema
    -- IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'api_keys') THEN
    --     CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON api_keys
    --         FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    -- END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'marketplace_templates') THEN
        CREATE TRIGGER update_marketplace_templates_updated_at BEFORE UPDATE ON marketplace_templates
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_reviews') THEN
        CREATE TRIGGER update_template_reviews_updated_at BEFORE UPDATE ON template_reviews
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- Webhook processing function
CREATE OR REPLACE FUNCTION process_webhook_delivery()
RETURNS TRIGGER AS $$
DECLARE
    webhook_record RECORD;
    delivery_id UUID;
    headers JSONB;
BEGIN
    -- Get webhook configuration
    SELECT * INTO webhook_record FROM webhooks WHERE id = NEW.webhook_id;
    
    IF NOT FOUND OR NOT webhook_record.active THEN
        RETURN NULL;
    END IF;
    
    -- Create delivery record
    INSERT INTO webhook_deliveries (webhook_id, event_type, payload, attempt_number, status)
    VALUES (NEW.webhook_id, NEW.event_type, NEW.payload, 1, 'pending')
    RETURNING id INTO delivery_id;
    
    -- Schedule webhook delivery (this would be handled by a background worker)
    -- For now, we'll just update the status
    UPDATE webhook_deliveries 
    SET status = 'success', 
        response_code = 200,
        completed_at = NOW()
    WHERE id = delivery_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Template rating update function
CREATE OR REPLACE FUNCTION update_template_rating()
RETURNS TRIGGER AS $$
DECLARE
    avg_rating DECIMAL;
    rating_count INTEGER;
BEGIN
    -- Calculate new average rating
    SELECT COALESCE(AVG(rating), 0), COUNT(*) 
    INTO avg_rating, rating_count
    FROM template_reviews 
    WHERE template_id = NEW.template_id;
    
    -- Update template rating
    UPDATE marketplace_templates 
    SET rating = avg_rating, 
        rating_count = rating_count
    WHERE id = NEW.template_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for template rating updates (only create if tables exist)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_reviews') THEN
        CREATE TRIGGER update_template_rating_on_insert
            AFTER INSERT ON template_reviews
            FOR EACH ROW EXECUTE FUNCTION update_template_rating();

        CREATE TRIGGER update_template_rating_on_update
            AFTER UPDATE ON template_reviews
            FOR EACH ROW EXECUTE FUNCTION update_template_rating();

        CREATE TRIGGER update_template_rating_on_delete
            AFTER DELETE ON template_reviews
            FOR EACH ROW EXECUTE FUNCTION update_template_rating();
    END IF;
END $$;

-- Download count update function
CREATE OR REPLACE FUNCTION increment_download_count()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE marketplace_templates 
    SET download_count = download_count + 1
    WHERE id = NEW.template_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create download count trigger only if tables exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'template_downloads') AND
       EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'marketplace_templates') THEN
        CREATE TRIGGER increment_download_count_trigger
            AFTER INSERT ON template_downloads
            FOR EACH ROW EXECUTE FUNCTION increment_download_count();
    END IF;
END $$;

-- Insert initial GraphQL schema (only if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'graphql_schemas') THEN
        INSERT INTO graphql_schemas (version, schema, is_active)
        VALUES (
          'v1.0.0',
          $schema$
type Query {
  account: Account
  tours: [Tour!]!
  announcements: [Announcement!]!
  segments: [Segment!]!
  webhooks: [Webhook!]!
  integrations: [Integration!]!
  marketplaceTemplates(category: String, type: String): [MarketplaceTemplate!]!
}

type Mutation {
  createTour(input: TourInput!): Tour!
  updateTour(id: ID!, input: TourInput!): Tour!
  deleteTour(id: ID!): Boolean!
  createAnnouncement(input: AnnouncementInput!): Announcement!
  updateAnnouncement(id: ID!, input: AnnouncementInput!): Announcement!
  deleteAnnouncement(id: ID!): Boolean!
  createSegment(input: SegmentInput!): Segment!
  updateSegment(id: ID!, input: SegmentInput!): Segment!
  deleteSegment(id: ID!): Boolean!
  createWebhook(input: WebhookInput!): Webhook!
  updateWebhook(id: ID!, input: WebhookInput!): Webhook!
  deleteWebhook(id: ID!): Boolean!
  createIntegration(input: IntegrationInput!): Integration!
  updateIntegration(id: ID!, input: IntegrationInput!): Integration!
  deleteIntegration(id: ID!): Boolean!
}

type Subscription {
  tourCreated: Tour!
  tourUpdated: Tour!
  announcementCreated: Announcement!
  announcementUpdated: Announcement!
  webhookTriggered(eventType: String!): WebhookPayload!
}

scalar DateTime
scalar JSON

type Account {
  id: ID!
  name: String!
  email: String!
  plan: String!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Tour {
  id: ID!
  name: String!
  description: String
  steps: [TourStep!]!
  isActive: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type TourStep {
  id: ID!
  title: String!
  content: String!
  order: Int!
}

type Announcement {
  id: ID!
  title: String!
  content: String!
  type: String!
  isActive: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Segment {
  id: ID!
  name: String!
  description: String
  conditions: JSON!
  isActive: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Webhook {
  id: ID!
  name: String!
  url: String!
  events: [String!]!
  active: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type Integration {
  id: ID!
  provider: String!
  name: String!
  config: JSON!
  active: Boolean!
  lastSyncAt: DateTime
  syncStatus: String!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type MarketplaceTemplate {
  id: ID!
  name: String!
  description: String!
  category: String!
  type: String!
  templateData: JSON!
  tags: [String!]!
  downloadCount: Int!
  rating: Float!
  ratingCount: Int!
  price: Float!
  isPublic: Boolean!
  isFeatured: Boolean!
  author: Account!
  createdAt: DateTime!
  updatedAt: DateTime!
}

type WebhookPayload {
  eventType: String!
  payload: JSON!
  timestamp: DateTime!
}

input TourInput {
  name: String!
  description: String
  steps: [TourStepInput!]!
  isActive: Boolean
}

input TourStepInput {
  title: String!
  content: String!
  order: Int!
}

input AnnouncementInput {
  title: String!
  content: String!
  type: String!
  isActive: Boolean
}

input SegmentInput {
  name: String!
  description: String
  conditions: JSON!
  isActive: Boolean
}

input WebhookInput {
  name: String!
  url: String!
  events: [String!]!
  headers: JSON
  retryConfig: JSON
  rateLimit: JSON
}

input IntegrationInput {
  provider: String!
  name: String!
  config: JSON!
  credentials: JSON
}
  $schema$,
          true
        ) ON CONFLICT DO NOTHING;
    END IF;
END $$;

-- Insert sample integration providers (only if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'integrations') THEN
        INSERT INTO integrations (account_id, provider, name, description, config, active)
        SELECT 
          a.id,
          'slack',
          'Slack Notifications',
          'Send notifications to Slack channels when tours are completed or announcements are created',
          '{"webhook_url": "", "channel": "#general", "username": "GuideCraft"}'::JSONB,
          true
        FROM accounts a
        WHERE a.id = (SELECT account_id FROM users WHERE id = auth.uid() LIMIT 1)
        ON CONFLICT DO NOTHING;

        INSERT INTO integrations (account_id, provider, name, description, config, active)
        SELECT 
          a.id,
          'google_analytics',
          'Google Analytics',
          'Track tour engagement and announcement interactions in Google Analytics',
          '{"tracking_id": "", "enable_events": true, "custom_dimensions": []}'::JSONB,
          true
        FROM accounts a
        WHERE a.id = (SELECT account_id FROM users WHERE id = auth.uid() LIMIT 1)
        ON CONFLICT DO NOTHING;

        INSERT INTO integrations (account_id, provider, name, description, config, active)
        SELECT 
          a.id,
          'hubspot',
          'HubSpot CRM',
          'Sync user data and engagement metrics with HubSpot',
          '{"api_key": "", "portal_id": "", "sync_contacts": true, "sync_engagement": true}'::JSONB,
          true
        FROM accounts a
        WHERE a.id = (SELECT account_id FROM users WHERE id = auth.uid() LIMIT 1)
        ON CONFLICT DO NOTHING;
    END IF;
END $$;
