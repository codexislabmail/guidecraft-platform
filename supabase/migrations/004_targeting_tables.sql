-- GuideCraft SaaS - User Segments & Targeting Tables
-- Milestone 13: Advanced Targeting & Personalization

-- User Segments Table
CREATE TABLE IF NOT EXISTS user_segments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  conditions JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  user_count INTEGER DEFAULT 0
);

-- Targeting Rules Table
CREATE TABLE IF NOT EXISTS targeting_rules (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  entity_type VARCHAR(50) NOT NULL, -- 'tour' or 'announcement'
  entity_id UUID NOT NULL,
  conditions JSONB NOT NULL DEFAULT '{}',
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true
);

-- Behavior Triggers Table
CREATE TABLE IF NOT EXISTS behavior_triggers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  event_type VARCHAR(100) NOT NULL, -- 'page_view', 'click', 'scroll', 'time_on_page', 'custom'
  event_conditions JSONB NOT NULL DEFAULT '{}',
  action_type VARCHAR(100) NOT NULL, -- 'show_tour', 'show_announcement', 'track_event'
  action_config JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  trigger_count INTEGER DEFAULT 0
);

-- User Segment Memberships Table (for caching)
CREATE TABLE IF NOT EXISTS user_segment_memberships (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  segment_id UUID REFERENCES user_segments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  matched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(segment_id, user_id)
);

-- Scheduled Content Table
CREATE TABLE IF NOT EXISTS scheduled_content (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  content_type VARCHAR(50) NOT NULL, -- 'tour' or 'announcement'
  content_id UUID NOT NULL,
  schedule_type VARCHAR(50) NOT NULL, -- 'immediate', 'scheduled', 'recurring'
  schedule_config JSONB NOT NULL DEFAULT '{}',
  timezone VARCHAR(50) DEFAULT 'UTC',
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'active', 'paused', 'completed', 'failed'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  next_run_at TIMESTAMP WITH TIME ZONE,
  last_run_at TIMESTAMP WITH TIME ZONE,
  run_count INTEGER DEFAULT 0
);

-- A/B Tests Table
CREATE TABLE IF NOT EXISTS ab_tests (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  content_type VARCHAR(50) NOT NULL, -- 'tour' or 'announcement'
  variants JSONB NOT NULL DEFAULT '{}', -- Array of variant configurations
  traffic_split JSONB NOT NULL DEFAULT '{}', -- Traffic allocation per variant
  status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'running', 'paused', 'completed'
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  confidence_threshold DECIMAL(3,2) DEFAULT 0.95
);

-- A/B Test Results Table
CREATE TABLE IF NOT EXISTS ab_test_results (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  test_id UUID REFERENCES ab_tests(id) ON DELETE CASCADE,
  variant_id VARCHAR(100) NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_type VARCHAR(100) NOT NULL, -- 'viewed', 'completed', 'converted', 'skipped'
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(test_id, user_id, variant_id, event_type)
);

-- Conversion Funnels Table
CREATE TABLE IF NOT EXISTS conversion_funnels (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  steps JSONB NOT NULL DEFAULT '{}', -- Array of funnel step definitions
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true
);

-- Conversion Events Table
CREATE TABLE IF NOT EXISTS conversion_events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  funnel_id UUID REFERENCES conversion_funnels(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  step_index INTEGER NOT NULL,
  event_type VARCHAR(100) NOT NULL, -- 'entered', 'completed', 'skipped'
  event_data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(funnel_id, user_id, step_index, event_type)
);

-- Enable Row Level Security
ALTER TABLE user_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE targeting_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE behavior_triggers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_segment_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE ab_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE ab_test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversion_funnels ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversion_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for User Segments
CREATE POLICY "Users can view their account's segments" ON user_segments
  FOR SELECT USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can insert their account's segments" ON user_segments
  FOR INSERT WITH CHECK (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can update their account's segments" ON user_segments
  FOR UPDATE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can delete their account's segments" ON user_segments
  FOR DELETE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id from users WHERE id = auth.uid()
    )
  ));

-- RLS Policies for Targeting Rules
CREATE POLICY "Users can view their account's targeting rules" ON targeting_rules
  FOR SELECT USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can insert their account's targeting rules" ON targeting_rules
  FOR INSERT WITH CHECK (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can update their account's targeting rules" ON targeting_rules
  FOR UPDATE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can delete their account's targeting rules" ON targeting_rules
  FOR DELETE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

-- RLS Policies for Behavior Triggers
CREATE POLICY "Users can view their account's behavior triggers" ON behavior_triggers
  FOR SELECT USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can insert their account's behavior triggers" ON behavior_triggers
  FOR INSERT WITH CHECK (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can update their account's behavior triggers" ON behavior_triggers
  FOR UPDATE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can delete their account's behavior triggers" ON behavior_triggers
  FOR DELETE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

-- RLS Policies for User Segment Memberships
CREATE POLICY "Users can view their segment memberships" ON user_segment_memberships
  FOR SELECT USING (segment_id IN (
    SELECT id FROM user_segments WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can insert their segment memberships" ON user_segment_memberships
  FOR INSERT WITH CHECK (segment_id IN (
    SELECT id FROM user_segments WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can delete their segment memberships" ON user_segment_memberships
  FOR DELETE USING (segment_id IN (
    SELECT id FROM user_segments WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

-- RLS Policies for Scheduled Content
CREATE POLICY "Users can view their account's scheduled content" ON scheduled_content
  FOR SELECT USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can insert their account's scheduled content" ON scheduled_content
  FOR INSERT WITH CHECK (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can update their account's scheduled content" ON scheduled_content
  FOR UPDATE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can delete their account's scheduled content" ON scheduled_content
  FOR DELETE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

-- RLS Policies for A/B Tests
CREATE POLICY "Users can view their account's A/B tests" ON ab_tests
  FOR SELECT USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can insert their account's A/B tests" ON ab_tests
  FOR INSERT WITH CHECK (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can update their account's A/B tests" ON ab_tests
  FOR UPDATE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can delete their account's A/B tests" ON ab_tests
  FOR DELETE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

-- RLS Policies for A/B Test Results
CREATE POLICY "Users can view their account's A/B test results" ON ab_test_results
  FOR SELECT USING (test_id IN (
    SELECT id FROM ab_tests WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can insert their account's A/B test results" ON ab_test_results
  FOR INSERT WITH CHECK (test_id IN (
    SELECT id FROM ab_tests WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can update their account's A/B test results" ON ab_test_results
  FOR UPDATE USING (test_id IN (
    SELECT id FROM ab_tests WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can delete their account's A/B test results" ON ab_test_results
  FOR DELETE USING (test_id IN (
    SELECT id FROM ab_tests WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

-- RLS Policies for Conversion Funnels
CREATE POLICY "Users can view their account's conversion funnels" ON conversion_funnels
  FOR SELECT USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can insert their account's conversion funnels" ON conversion_funnels
  FOR INSERT WITH CHECK (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can update their account's conversion funnels" ON conversion_funnels
  FOR UPDATE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

CREATE POLICY "Users can delete their account's conversion funnels" ON conversion_funnels
  FOR DELETE USING (account_id IN (
    SELECT id FROM accounts WHERE id IN (
      SELECT account_id FROM users WHERE id = auth.uid()
    )
  ));

-- RLS Policies for Conversion Events
CREATE POLICY "Users can view their account's conversion events" ON conversion_events
  FOR SELECT USING (funnel_id IN (
    SELECT id FROM conversion_funnels WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can insert their account's conversion events" ON conversion_events
  FOR INSERT WITH CHECK (funnel_id IN (
    SELECT id FROM conversion_funnels WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can update their account's conversion events" ON conversion_events
  FOR UPDATE USING (funnel_id IN (
    SELECT id FROM conversion_funnels WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

CREATE POLICY "Users can delete their account's conversion events" ON conversion_events
  FOR DELETE USING (funnel_id IN (
    SELECT id FROM conversion_funnels WHERE account_id IN (
      SELECT id FROM accounts WHERE id IN (
        SELECT account_id FROM users WHERE id = auth.uid()
      )
    )
  ));

-- Performance Indexes
CREATE INDEX idx_user_segments_account_id ON user_segments(account_id);
CREATE INDEX idx_user_segments_active ON user_segments(is_active) WHERE is_active = true;
CREATE INDEX idx_targeting_rules_account_entity ON targeting_rules(account_id, entity_type, entity_id);
CREATE INDEX idx_targeting_rules_active ON targeting_rules(is_active) WHERE is_active = true;
CREATE INDEX idx_behavior_triggers_account_event ON behavior_triggers(account_id, event_type);
CREATE INDEX idx_behavior_triggers_active ON behavior_triggers(is_active) WHERE is_active = true;
CREATE INDEX idx_scheduled_content_next_run ON scheduled_content(next_run_at) WHERE status = 'pending';
CREATE INDEX idx_ab_tests_account_status ON ab_tests(account_id, status);
CREATE INDEX idx_ab_test_results_test_variant ON ab_test_results(test_id, variant_id);
CREATE INDEX idx_conversion_funnels_account ON conversion_funnels(account_id);
CREATE INDEX idx_conversion_events_funnel_user ON conversion_events(funnel_id, user_id);

-- Functions for updating timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updating timestamps
CREATE TRIGGER update_user_segments_updated_at BEFORE UPDATE ON user_segments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_targeting_rules_updated_at BEFORE UPDATE ON targeting_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_behavior_triggers_updated_at BEFORE UPDATE ON behavior_triggers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scheduled_content_updated_at BEFORE UPDATE ON scheduled_content
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ab_tests_updated_at BEFORE UPDATE ON ab_tests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conversion_funnels_updated_at BEFORE UPDATE ON conversion_funnels
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
