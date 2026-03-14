-- GuideCraft SaaS - Performance Indexes
-- Milestone 2: Database performance optimization

-- Accounts table indexes
CREATE INDEX idx_accounts_slug ON accounts(slug);
CREATE INDEX idx_accounts_plan ON accounts(plan);
CREATE INDEX idx_accounts_status ON accounts(status);
CREATE INDEX idx_accounts_created_at ON accounts(created_at);

-- Users table indexes
CREATE INDEX idx_users_account_id ON users(account_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_last_sign_in_at ON users(last_sign_in_at);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Projects table indexes
CREATE INDEX idx_projects_account_id ON projects(account_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_domain ON projects(domain);
CREATE INDEX idx_projects_created_at ON projects(created_at);

-- Composite index for account projects
CREATE INDEX idx_projects_account_status ON projects(account_id, status);

-- Project users table indexes
CREATE INDEX idx_project_users_project_id ON project_users(project_id);
CREATE INDEX idx_project_users_user_id ON project_users(user_id);
CREATE INDEX idx_project_users_role ON project_users(role);
CREATE INDEX idx_project_users_joined_at ON project_users(joined_at);

-- Composite indexes for project users
CREATE INDEX idx_project_users_project_user ON project_users(project_id, user_id);
CREATE INDEX idx_project_users_user_role ON project_users(user_id, role);

-- API Keys table indexes
CREATE INDEX idx_api_keys_project_id ON api_keys(project_id);
CREATE INDEX idx_api_keys_environment ON api_keys(environment);
CREATE INDEX idx_api_keys_status ON api_keys(status);
CREATE INDEX idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX idx_api_keys_last_used_at ON api_keys(last_used_at);
CREATE INDEX idx_api_keys_expires_at ON api_keys(expires_at);

-- Composite index for active API keys
CREATE INDEX idx_api_keys_project_env_status ON api_keys(project_id, environment, status);

-- Templates table indexes
CREATE INDEX idx_templates_account_id ON templates(account_id);
CREATE INDEX idx_templates_type ON templates(type);
CREATE INDEX idx_templates_is_public ON templates(is_public);
CREATE INDEX idx_templates_status ON templates(status);
CREATE INDEX idx_templates_created_by ON templates(created_by);
CREATE INDEX idx_templates_created_at ON templates(created_at);

-- Composite index for account templates
CREATE INDEX idx_templates_account_status ON templates(account_id, status);

-- Tours table indexes
CREATE INDEX idx_tours_project_id ON tours(project_id);
CREATE INDEX idx_tours_status ON tours(status);
CREATE INDEX idx_tours_created_by ON tours(created_by);
CREATE INDEX idx_tours_created_at ON tours(created_at);
CREATE INDEX idx_tours_target_url ON tours(target_url);

-- Composite index for project tours
CREATE INDEX idx_tours_project_status ON tours(project_id, status);

-- Tour steps table indexes
CREATE INDEX idx_tour_steps_tour_id ON tour_steps(tour_id);
CREATE INDEX idx_tour_steps_template_id ON tour_steps(template_id);
CREATE INDEX idx_tour_steps_order_index ON tour_steps(order_index);
CREATE INDEX idx_tour_steps_created_at ON tour_steps(created_at);

-- Composite index for tour steps ordering
CREATE INDEX idx_tour_steps_tour_order ON tour_steps(tour_id, order_index);

-- Announcements table indexes
CREATE INDEX idx_announcements_project_id ON announcements(project_id);
CREATE INDEX idx_announcements_type ON announcements(type);
CREATE INDEX idx_announcements_status ON announcements(status);
CREATE INDEX idx_announcements_created_by ON announcements(created_by);
CREATE INDEX idx_announcements_created_at ON announcements(created_at);

-- Composite index for project announcements
CREATE INDEX idx_announcements_project_status ON announcements(project_id, status);

-- Tour events table indexes (analytics)
CREATE INDEX idx_tour_events_tour_id ON tour_events(tour_id);
CREATE INDEX idx_tour_events_step_id ON tour_events(step_id);
CREATE INDEX idx_tour_events_user_id ON tour_events(user_id);
CREATE INDEX idx_tour_events_event_type ON tour_events(event_type);
CREATE INDEX idx_tour_events_created_at ON tour_events(created_at);

-- Composite indexes for tour events analytics
CREATE INDEX idx_tour_events_tour_user ON tour_events(tour_id, user_id);
CREATE INDEX idx_tour_events_tour_type ON tour_events(tour_id, event_type);
CREATE INDEX idx_tour_events_user_type ON tour_events(user_id, event_type);
CREATE INDEX idx_tour_events_created_date ON tour_events(date_trunc('day', created_at));

-- Announcement events table indexes (analytics)
CREATE INDEX idx_announcement_events_announcement_id ON announcement_events(announcement_id);
CREATE INDEX idx_announcement_events_user_id ON announcement_events(user_id);
CREATE INDEX idx_announcement_events_event_type ON announcement_events(event_type);
CREATE INDEX idx_announcement_events_created_at ON announcement_events(created_at);

-- Composite indexes for announcement events analytics
CREATE INDEX idx_announcement_events_announcement_user ON announcement_events(announcement_id, user_id);
CREATE INDEX idx_announcement_events_announcement_type ON announcement_events(announcement_id, event_type);
CREATE INDEX idx_announcement_events_user_type ON announcement_events(user_id, event_type);
CREATE INDEX idx_announcement_events_created_date ON announcement_events(date_trunc('day', created_at));

-- Subscriptions table indexes
CREATE INDEX idx_subscriptions_account_id ON subscriptions(account_id);
CREATE INDEX idx_subscriptions_plan ON subscriptions(plan);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);
CREATE INDEX idx_subscriptions_current_period_end ON subscriptions(current_period_end);
CREATE INDEX idx_subscriptions_created_at ON subscriptions(created_at);

-- Composite index for active subscriptions
CREATE INDEX idx_subscriptions_account_status ON subscriptions(account_id, status);

-- Billing table indexes
CREATE INDEX idx_billing_account_id ON billing(account_id);
CREATE INDEX idx_billing_status ON billing(status);
CREATE INDEX idx_billing_period_start ON billing(period_start);
CREATE INDEX idx_billing_period_end ON billing(period_end);
CREATE INDEX idx_billing_created_at ON billing(created_at);

-- Composite index for account billing
CREATE INDEX idx_billing_account_status ON billing(account_id, status);

-- GIN indexes for JSONB columns (for complex queries)
CREATE INDEX idx_accounts_settings_gin ON accounts USING GIN(settings);
CREATE INDEX idx_users_settings_gin ON users USING GIN(settings);
CREATE INDEX idx_projects_settings_gin ON projects USING GIN(settings);
CREATE INDEX idx_templates_content_gin ON templates USING GIN(content);
CREATE INDEX idx_templates_styles_gin ON templates USING GIN(styles);
CREATE INDEX idx_tours_settings_gin ON tours USING GIN(settings);
CREATE INDEX idx_tour_steps_highlight_style_gin ON tour_steps USING GIN(highlight_style);
CREATE INDEX idx_announcements_targeting_gin ON announcements USING GIN(targeting);
CREATE INDEX idx_announcements_schedule_gin ON announcements USING GIN(schedule);
CREATE INDEX idx_announcements_styles_gin ON announcements USING GIN(styles);
CREATE INDEX idx_tour_events_metadata_gin ON tour_events USING GIN(metadata);
CREATE INDEX idx_announcement_events_metadata_gin ON announcement_events USING GIN(metadata);
CREATE INDEX idx_subscriptions_metadata_gin ON subscriptions USING GIN(metadata);
CREATE INDEX idx_billing_metadata_gin ON billing USING GIN(metadata);

-- Partial indexes for better performance on common queries
CREATE INDEX idx_active_projects ON projects(account_id) WHERE status = 'active';
CREATE INDEX idx_active_tours ON tours(project_id) WHERE status = 'active';
CREATE INDEX idx_active_announcements ON announcements(project_id) WHERE status = 'active';
CREATE INDEX idx_active_api_keys ON api_keys(project_id, environment) WHERE status = 'active';
CREATE INDEX idx_public_templates ON templates(account_id) WHERE is_public = true AND status = 'active';

-- Time-based indexes for analytics queries
CREATE INDEX idx_tour_events_recent ON tour_events(created_at DESC) WHERE created_at > NOW() - INTERVAL '30 days';
CREATE INDEX idx_announcement_events_recent ON announcement_events(created_at DESC) WHERE created_at > NOW() - INTERVAL '30 days';

-- Create index statistics for better query planning
ANALYZE accounts;
ANALYZE users;
ANALYZE projects;
ANALYZE project_users;
ANALYZE api_keys;
ANALYZE templates;
ANALYZE tours;
ANALYZE tour_steps;
ANALYZE announcements;
ANALYZE tour_events;
ANALYZE announcement_events;
ANALYZE subscriptions;
ANALYZE billing;
