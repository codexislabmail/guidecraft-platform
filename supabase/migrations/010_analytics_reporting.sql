-- Milestone 18: Advanced Analytics & Reporting
-- Real-time dashboards, custom reports, business intelligence, data visualization

-- Analytics dashboards
CREATE TABLE analytics_dashboards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  dashboard_type VARCHAR(50) NOT NULL, -- real_time, executive, team, custom
  layout JSONB NOT NULL, -- Dashboard layout configuration
  widgets JSONB NOT NULL, -- Array of widget configurations
  filters JSONB DEFAULT '{}', -- Default filters
  refresh_interval INTEGER DEFAULT 300, -- Refresh interval in seconds
  is_public BOOLEAN DEFAULT false,
  is_template BOOLEAN DEFAULT false,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Dashboard widgets
CREATE TABLE dashboard_widgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dashboard_id UUID REFERENCES analytics_dashboards(id) ON DELETE CASCADE,
  widget_type VARCHAR(50) NOT NULL, -- chart, metric, table, heatmap, funnel, cohort
  title VARCHAR(255) NOT NULL,
  position JSONB NOT NULL, -- x, y, width, height
  configuration JSONB NOT NULL, -- Widget-specific configuration
  data_source JSONB NOT NULL, -- Data source configuration
  refresh_interval INTEGER,
  is_visible BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Custom reports
CREATE TABLE custom_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  report_type VARCHAR(50) NOT NULL, -- scheduled, on_demand, executive
  query_config JSONB NOT NULL, -- SQL query or data source configuration
  visualization_config JSONB NOT NULL, -- Chart and display configuration
  schedule_config JSONB, -- For scheduled reports
  export_formats JSONB DEFAULT '["pdf", "csv"]',
  recipients JSONB DEFAULT '[]', -- Email recipients
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Report executions
CREATE TABLE report_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES custom_reports(id) ON DELETE CASCADE,
  execution_type VARCHAR(50) NOT NULL, -- scheduled, manual
  status VARCHAR(50) NOT NULL, -- running, completed, failed
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  execution_time_ms INTEGER,
  row_count INTEGER,
  file_path TEXT,
  file_size_bytes BIGINT,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Team performance metrics
CREATE TABLE team_performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  team_id UUID,
  team_name VARCHAR(255),
  metric_type VARCHAR(100) NOT NULL, -- tours_created, completion_rate, engagement, revenue
  metric_value NUMERIC NOT NULL,
  metric_unit VARCHAR(50), -- count, percentage, currency, time
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE,
  comparison_period_value NUMERIC,
  comparison_period_percentage_change NUMERIC,
  target_value NUMERIC,
  target_achievement_percentage NUMERIC,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Heatmap data
CREATE TABLE heatmap_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  heatmap_type VARCHAR(50) NOT NULL, -- click_heatmap, scroll_heatmap, attention_heatmap
  page_url TEXT NOT NULL,
  viewport_width INTEGER,
  viewport_height INTEGER,
  data_points JSONB NOT NULL, -- Array of x, y, intensity data
  total_interactions INTEGER,
  session_count INTEGER,
  date_range_start TIMESTAMP WITH TIME ZONE,
  date_range_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User journey maps
CREATE TABLE user_journey_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  session_id VARCHAR(255),
  journey_steps JSONB NOT NULL, -- Array of step objects with timestamp, action, page, duration
  journey_length INTEGER, -- Number of steps
  total_duration_seconds INTEGER,
  conversion_achieved BOOLEAN DEFAULT false,
  conversion_step_index INTEGER,
  exit_point INTEGER,
  entry_point VARCHAR(255),
  exit_page VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Conversion funnels (skip if already exists from targeting tables)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'conversion_funnels' AND column_name = 'date_range_start') THEN
        EXECUTE 'ALTER TABLE conversion_funnels 
        ADD COLUMN IF NOT EXISTS date_range_start TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS date_range_end TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS funnel_steps JSONB NOT NULL DEFAULT ''[]''::jsonb,
        ADD COLUMN IF NOT EXISTS conversion_goal VARCHAR(255),
        ADD COLUMN IF NOT EXISTS total_users INTEGER,
        ADD COLUMN IF NOT EXISTS conversion_rate NUMERIC';
    END IF;
END $$;

-- Funnel step data
CREATE TABLE IF NOT EXISTS funnel_step_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  funnel_id UUID REFERENCES conversion_funnels(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  step_name VARCHAR(255) NOT NULL,
  users_entered INTEGER,
  users_completed INTEGER,
  conversion_rate NUMERIC,
  dropoff_rate NUMERIC,
  average_time_to_complete INTEGER, -- in seconds
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cohort analysis
CREATE TABLE cohort_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  cohort_type VARCHAR(50) NOT NULL, -- weekly, monthly, quarterly
  cohort_date DATE NOT NULL,
  cohort_size INTEGER,
  retention_data JSONB NOT NULL, -- Retention rates by period
  metrics JSONB NOT NULL, -- Additional cohort metrics
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Export configurations
CREATE TABLE export_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  export_type VARCHAR(50) NOT NULL, -- pdf, csv, excel, json
  data_source JSONB NOT NULL,
  format_config JSONB NOT NULL, -- Formatting options
  schedule_config JSONB, -- For scheduled exports
  delivery_config JSONB, -- Email, S3, API endpoint
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Export executions
CREATE TABLE export_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  export_config_id UUID REFERENCES export_configurations(id) ON DELETE CASCADE,
  execution_type VARCHAR(50) NOT NULL, -- scheduled, manual
  status VARCHAR(50) NOT NULL, -- running, completed, failed
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  execution_time_ms INTEGER,
  file_path TEXT,
  file_size_bytes BIGINT,
  record_count INTEGER,
  error_message TEXT,
  delivered BOOLEAN DEFAULT false,
  delivery_attempts INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Business intelligence metrics
CREATE TABLE bi_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  metric_category VARCHAR(100) NOT NULL, -- revenue, costs, roi, clv, churn
  metric_name VARCHAR(255) NOT NULL,
  metric_value NUMERIC NOT NULL,
  metric_unit VARCHAR(50),
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE,
  comparison_value NUMERIC,
  comparison_percentage_change NUMERIC,
  target_value NUMERIC,
  target_achievement_percentage NUMERIC,
  calculation_method VARCHAR(255),
  data_sources JSONB DEFAULT '{}',
  confidence_level NUMERIC, -- For statistical metrics
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Revenue attribution
CREATE TABLE revenue_attribution (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  revenue_amount NUMERIC NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  attribution_model VARCHAR(50) NOT NULL, -- first_touch, last_touch, linear, time_decay
  touchpoints JSONB NOT NULL, -- Array of attribution touchpoints
  attributed_tour_id UUID REFERENCES tours(id),
  attributed_announcement_id UUID,
  conversion_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Customer lifetime value
CREATE TABLE customer_lifetime_value (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  clv_amount NUMERIC NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  calculation_method VARCHAR(50) NOT NULL, -- historical, predictive, blended
  calculation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  period_months INTEGER,
  revenue_components JSONB NOT NULL, -- Breakdown of revenue sources
  cost_components JSONB NOT NULL, -- Breakdown of costs
  profit_margin NUMERIC,
  churn_probability NUMERIC,
  next_purchase_probability NUMERIC,
  predicted_clv NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Churn analysis
CREATE TABLE churn_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  analysis_type VARCHAR(50) NOT NULL, -- prediction, retrospective, cohort
  analysis_period_start TIMESTAMP WITH TIME ZONE,
  analysis_period_end TIMESTAMP WITH TIME ZONE,
  total_users INTEGER,
  churned_users INTEGER,
  churn_rate NUMERIC,
  churn_reasons JSONB DEFAULT '{}',
  risk_factors JSONB DEFAULT '{}',
  predictive_model_version VARCHAR(50),
  model_accuracy NUMERIC,
  recommendations JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User churn predictions
CREATE TABLE user_churn_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  churn_probability NUMERIC NOT NULL,
  risk_level VARCHAR(20) NOT NULL, -- low, medium, high, critical
  prediction_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  model_version VARCHAR(50),
  features JSONB DEFAULT '{}',
  intervention_recommendations JSONB DEFAULT '{}',
  actual_churn_date TIMESTAMP WITH TIME ZONE,
  prediction_accuracy NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE analytics_dashboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboard_widgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE heatmap_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_journey_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversion_funnels ENABLE ROW LEVEL SECURITY;
ALTER TABLE funnel_step_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE cohort_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE export_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE export_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bi_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE revenue_attribution ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_lifetime_value ENABLE ROW LEVEL SECURITY;
ALTER TABLE churn_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_churn_predictions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Analytics dashboards
CREATE POLICY "Users can view dashboards for their account" ON analytics_dashboards
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage their own dashboards" ON analytics_dashboards
  FOR ALL USING (
    created_by = auth.uid()
  );

-- Dashboard widgets
CREATE POLICY "Users can view widgets for their account dashboards" ON dashboard_widgets
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM analytics_dashboards ad
      WHERE ad.id = dashboard_widgets.dashboard_id
      AND ad.account_id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Custom reports
CREATE POLICY "Users can view reports for their account" ON custom_reports
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage their own reports" ON custom_reports
  FOR ALL USING (
    created_by = auth.uid()
  );

-- Team performance metrics
CREATE POLICY "Users can view team metrics for their account" ON team_performance_metrics
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Heatmap data
CREATE POLICY "Users can view heatmap data for their account" ON heatmap_data
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- User journey data
CREATE POLICY "Users can view their own journey data" ON user_journey_data
  FOR SELECT USING (
    user_id = auth.uid()
  );

CREATE POLICY "Users can view journey data for their account" ON user_journey_data
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Conversion funnels
CREATE POLICY "Users can view funnels for their account" ON conversion_funnels
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Funnel step data
CREATE POLICY "Users can view funnel step data for their account" ON funnel_step_data
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM conversion_funnels cf
      WHERE cf.id = funnel_step_data.funnel_id
      AND cf.account_id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Cohort analysis
CREATE POLICY "Users can view cohort analysis for their account" ON cohort_analysis
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Export configurations
CREATE POLICY "Users can view export configurations for their account" ON export_configurations
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage their own export configurations" ON export_configurations
  FOR ALL USING (
    created_by = auth.uid()
  );

-- BI metrics
CREATE POLICY "Users can view BI metrics for their account" ON bi_metrics
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Revenue attribution
CREATE POLICY "Users can view revenue attribution for their account" ON revenue_attribution
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Customer lifetime value
CREATE POLICY "Users can view CLV data for their account" ON customer_lifetime_value
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Churn analysis
CREATE POLICY "Users can view churn analysis for their account" ON churn_analysis
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- User churn predictions
CREATE POLICY "Users can view churn predictions for their account" ON user_churn_predictions
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Performance indexes
CREATE INDEX idx_analytics_dashboards_account_type ON analytics_dashboards(account_id, dashboard_type);
CREATE INDEX idx_analytics_dashboards_created_by ON analytics_dashboards(created_by);
CREATE INDEX idx_dashboard_widgets_dashboard_id ON dashboard_widgets(dashboard_id);
CREATE INDEX idx_custom_reports_account_type ON custom_reports(account_id, report_type);
CREATE INDEX idx_custom_reports_created_by ON custom_reports(created_by);
CREATE INDEX idx_report_executions_report_id_status ON report_executions(report_id, status);
CREATE INDEX idx_team_performance_metrics_account_period ON team_performance_metrics(account_id, period_start);
CREATE INDEX idx_heatmap_data_account_type_page ON heatmap_data(account_id, heatmap_type, page_url);
CREATE INDEX idx_user_journey_data_user_session ON user_journey_data(user_id, session_id);
CREATE INDEX idx_conversion_funnels_account_date ON conversion_funnels(account_id, date_range_start);
CREATE INDEX idx_funnel_step_data_funnel_step ON funnel_step_data(funnel_id, step_order);
CREATE INDEX idx_cohort_analysis_account_type_date ON cohort_analysis(account_id, cohort_type, cohort_date);
CREATE INDEX idx_export_configurations_account_active ON export_configurations(account_id, is_active);
CREATE INDEX idx_export_executions_config_status ON export_executions(export_config_id, status);
CREATE INDEX idx_bi_metrics_account_category_period ON bi_metrics(account_id, metric_category, period_start);
CREATE INDEX idx_revenue_attribution_account_user ON revenue_attribution(account_id, user_id);
CREATE INDEX idx_customer_lifetime_value_account_user ON customer_lifetime_value(account_id, user_id);
CREATE INDEX idx_churn_analysis_account_type_period ON churn_analysis(account_id, analysis_type, analysis_period_start);
CREATE INDEX idx_user_churn_predictions_account_probability ON user_churn_predictions(account_id, churn_probability);

-- Analytics functions
CREATE OR REPLACE FUNCTION get_dashboard_data(dashboard_id UUID)
RETURNS TABLE (
  widget_id UUID,
  widget_type VARCHAR,
  title VARCHAR,
  data JSONB,
  last_updated TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      dw.id as widget_id,
      dw.widget_type,
      dw.title,
      jsonb_build_object(
        'configuration', dw.configuration,
        'data_source', dw.data_source,
        'refresh_interval', dw.refresh_interval
      ) as data,
      NOW() as last_updated
    FROM dashboard_widgets dw
    WHERE dw.dashboard_id = get_dashboard_data.dashboard_id
      AND dw.is_visible = true
    ORDER BY (dw.position->>'y')::INTEGER, (dw.position->>'x')::INTEGER;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_team_performance(account_id UUID, period_start TIMESTAMP WITH TIME ZONE, period_end TIMESTAMP WITH TIME ZONE)
RETURNS TABLE (
  team_name VARCHAR,
  metric_type VARCHAR,
  current_value NUMERIC,
  previous_value NUMERIC,
  percentage_change NUMERIC,
  target_achievement NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      tpm.team_name,
      tpm.metric_type,
      tpm.metric_value as current_value,
      COALESCE(tpm_prev.metric_value, 0) as previous_value,
      CASE 
        WHEN tpm_prev.metric_value IS NULL OR tpm_prev.metric_value = 0 THEN 0
        ELSE ((tpm.metric_value - tpm_prev.metric_value) / tpm_prev.metric_value) * 100
      END as percentage_change,
      CASE 
        WHEN tpm.target_value IS NULL OR tpm.target_value = 0 THEN 0
        ELSE (tpm.metric_value / tpm.target_value) * 100
      END as target_achievement
    FROM team_performance_metrics tpm
    LEFT JOIN team_performance_metrics tpm_prev ON 
      tpm.team_name = tpm_prev.team_name 
      AND tpm.metric_type = tpm_prev.metric_type
      AND tpm_prev.period_end = tpm.period_start - INTERVAL '1 second'
    WHERE tpm.account_id = calculate_team_performance.account_id
      AND tpm.period_start = calculate_team_performance.period_start
      AND tpm.period_end = calculate_team_performance.period_end
    ORDER BY tpm.team_name, tpm.metric_type;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_conversion_funnel(funnel_id UUID)
RETURNS TABLE (
  step_name VARCHAR,
  step_order INTEGER,
  users_entered INTEGER,
  users_completed INTEGER,
  conversion_rate NUMERIC,
  dropoff_rate NUMERIC,
  avg_time_seconds NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      fsd.step_name,
      fsd.step_order,
      fsd.users_entered,
      fsd.users_completed,
      fsd.conversion_rate,
      fsd.dropoff_rate,
      fsd.average_time_to_complete as avg_time_seconds
    FROM funnel_step_data fsd
    WHERE fsd.funnel_id = generate_conversion_funnel.funnel_id
    ORDER BY fsd.step_order;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_cohort_retention(account_id UUID, cohort_type VARCHAR, start_date DATE, end_date DATE)
RETURNS TABLE (
  cohort_date DATE,
  cohort_size INTEGER,
  period_1_retention NUMERIC,
  period_2_retention NUMERIC,
  period_3_retention NUMERIC,
  period_4_retention NUMERIC,
  period_5_retention NUMERIC,
  period_6_retention NUMERIC,
  period_7_retention NUMERIC,
  period_8_retention NUMERIC,
  period_9_retention NUMERIC,
  period_10_retention NUMERIC,
  period_11_retention NUMERIC,
  period_12_retention NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      ca.cohort_date,
      ca.cohort_size,
      (ca.retention_data->>'1')::NUMERIC as period_1_retention,
      (ca.retention_data->>'2')::NUMERIC as period_2_retention,
      (ca.retention_data->>'3')::NUMERIC as period_3_retention,
      (ca.retention_data->>'4')::NUMERIC as period_4_retention,
      (ca.retention_data->>'5')::NUMERIC as period_5_retention,
      (ca.retention_data->>'6')::NUMERIC as period_6_retention,
      (ca.retention_data->>'7')::NUMERIC as period_7_retention,
      (ca.retention_data->>'8')::NUMERIC as period_8_retention,
      (ca.retention_data->>'9')::NUMERIC as period_9_retention,
      (ca.retention_data->>'10')::NUMERIC as period_10_retention,
      (ca.retention_data->>'11')::NUMERIC as period_11_retention,
      (ca.retention_data->>'12')::NUMERIC as period_12_retention
    FROM cohort_analysis ca
    WHERE ca.account_id = calculate_cohort_retention.account_id
      AND ca.cohort_type = calculate_cohort_retention.cohort_type
      AND ca.cohort_date BETWEEN calculate_cohort_retention.start_date AND calculate_cohort_retention.end_date
    ORDER BY ca.cohort_date;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_customer_lifetime_value(account_id UUID, user_id UUID, method VARCHAR DEFAULT 'blended')
RETURNS NUMERIC AS $$
DECLARE
  clv_value NUMERIC := 0;
  revenue_total NUMERIC := 0;
  cost_total NUMERIC := 0;
  period_months INTEGER := 12;
BEGIN
    -- Calculate revenue and costs from CLV data
    SELECT 
      COALESCE(SUM(CAST((revenue_components->>'total') AS NUMERIC)), 0),
      COALESCE(SUM(CAST((cost_components->>'total') AS NUMERIC)), 0)
    INTO revenue_total, cost_total
    FROM customer_lifetime_value
    WHERE account_id = calculate_customer_lifetime_value.account_id
      AND user_id = calculate_customer_lifetime_value.user_id
      AND calculation_method = calculate_customer_lifetime_value.method;
    
    -- Calculate CLV (Revenue - Costs)
    clv_value := revenue_total - cost_total;
    
    RETURN clv_value;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION predict_churn_risk(account_id UUID, risk_threshold NUMERIC DEFAULT 0.7)
RETURNS TABLE (
  user_id UUID,
  churn_probability NUMERIC,
  risk_level VARCHAR,
  intervention_priority INTEGER,
  recommended_actions JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      ucp.user_id,
      ucp.churn_probability,
      ucp.risk_level,
      CASE 
        WHEN ucp.churn_probability >= 0.9 THEN 1
        WHEN ucp.churn_probability >= 0.8 THEN 2
        WHEN ucp.churn_probability >= risk_threshold THEN 3
        WHEN ucp.churn_probability >= 0.5 THEN 4
        ELSE 5
      END as intervention_priority,
      ucp.intervention_recommendations as recommended_actions
    FROM user_churn_predictions ucp
    WHERE ucp.account_id = predict_churn_risk.account_id
      AND ucp.churn_probability >= risk_threshold
      AND ucp.actual_churn_date IS NULL
    ORDER BY ucp.churn_probability DESC;
END;
$$ LANGUAGE plpgsql;

-- Insert sample analytics dashboards
INSERT INTO analytics_dashboards (account_id, name, description, dashboard_type, layout, widgets, created_by) VALUES
(
  (SELECT id FROM accounts LIMIT 1),
  'Executive Dashboard',
  'High-level overview of key business metrics and KPIs',
  'executive',
  '{"columns": 4, "row_height": 100}',
  '[
    {
      "id": "revenue_overview",
      "type": "metric",
      "title": "Total Revenue",
      "position": {"x": 0, "y": 0, "w": 2, "h": 1},
      "config": {"metric": "revenue", "period": "30d", "format": "currency"}
    },
    {
      "id": "active_users",
      "type": "metric",
      "title": "Active Users",
      "position": {"x": 2, "y": 0, "w": 2, "h": 1},
      "config": {"metric": "active_users", "period": "30d"}
    },
    {
      "id": "conversion_funnel",
      "type": "funnel",
      "title": "Conversion Funnel",
      "position": {"x": 0, "y": 1, "w": 4, "h": 2},
      "config": {"funnel_id": "main_conversion", "period": "30d"}
    }
  ]',
  (SELECT id FROM users WHERE role = 'admin' LIMIT 1)
),
(
  (SELECT id FROM accounts LIMIT 1),
  'Team Performance Dashboard',
  'Team-specific metrics and performance indicators',
  'team',
  '{"columns": 3, "row_height": 100}',
  '[
    {
      "id": "team_tours",
      "type": "chart",
      "title": "Tours Created by Team",
      "position": {"x": 0, "y": 0, "w": 3, "h": 2},
      "config": {"chart_type": "bar", "metric": "tours_created", "period": "30d"}
    },
    {
      "id": "team_engagement",
      "type": "metric",
      "title": "Team Engagement Rate",
      "position": {"x": 0, "y": 2, "w": 1, "h": 1},
      "config": {"metric": "engagement_rate", "period": "30d"}
    }
  ]',
  (SELECT id FROM users WHERE role = 'admin' LIMIT 1)
);

-- Insert sample conversion funnel (only if not exists)
INSERT INTO conversion_funnels (account_id, name, description, funnel_steps, conversion_goal, date_range_start, date_range_end, total_users, conversion_rate)
SELECT 
  (SELECT id FROM accounts LIMIT 1),
  'Main Tour Conversion Funnel',
  'Tracks user journey from tour start to completion',
  '[
    {"step_name": "Tour Started", "step_type": "event", "event_name": "tour_started"},
    {"step_name": "Step 1 Completed", "step_type": "event", "event_name": "tour_step_completed", "step_index": 1},
    {"step_name": "Step 2 Completed", "step_type": "event", "event_name": "tour_step_completed", "step_index": 2},
    {"step_name": "Step 3 Completed", "step_type": "event", "event_name": "tour_step_completed", "step_index": 3},
    {"step_name": "Tour Completed", "step_type": "event", "event_name": "tour_completed"}
  ]',
  'Complete Tour',
  NOW() - INTERVAL '30 days',
  NOW(),
  1000,
  45.5
WHERE NOT EXISTS (
  SELECT 1 FROM conversion_funnels WHERE name = 'Main Tour Conversion Funnel'
);

-- Insert sample funnel step data (only if not exists)
INSERT INTO funnel_step_data (funnel_id, step_order, step_name, users_entered, users_completed, conversion_rate, dropoff_rate, average_time_to_complete)
SELECT 
  cf.id,
  step_index + 1 as step_order,
  step->>'step_name' as step_name,
  CASE 
    WHEN step_index = 0 THEN 1000
    WHEN step_index = 1 THEN 850
    WHEN step_index = 2 THEN 700
    WHEN step_index = 3 THEN 600
    WHEN step_index = 4 THEN 500
    ELSE 0
  END as users_entered,
  CASE 
    WHEN step_index = 0 THEN 850
    WHEN step_index = 1 THEN 700
    WHEN step_index = 2 THEN 600
    WHEN step_index = 3 THEN 500
    WHEN step_index = 4 THEN 455
    ELSE 0
  END as users_completed,
  CASE 
    WHEN step_index = 0 THEN 85.0
    WHEN step_index = 1 THEN 82.4
    WHEN step_index = 2 THEN 85.7
    WHEN step_index = 3 THEN 83.3
    WHEN step_index = 4 THEN 91.0
    ELSE 0
  END as conversion_rate,
  CASE 
    WHEN step_index = 0 THEN 15.0
    WHEN step_index = 1 THEN 17.6
    WHEN step_index = 2 THEN 14.3
    WHEN step_index = 3 THEN 16.7
    WHEN step_index = 4 THEN 9.0
    ELSE 0
  END as dropoff_rate,
  CASE 
    WHEN step_index = 0 THEN 120
    WHEN step_index = 1 THEN 180
    WHEN step_index = 2 THEN 150
    WHEN step_index = 3 THEN 200
    WHEN step_index = 4 THEN 300
    ELSE 0
  END as average_time_to_complete
FROM conversion_funnels cf
CROSS JOIN jsonb_array_elements(cf.funnel_steps) WITH ORDINALITY AS t(step, step_index)
WHERE cf.name = 'Main Tour Conversion Funnel'
AND NOT EXISTS (
  SELECT 1 FROM funnel_step_data fsd 
  WHERE fsd.funnel_id = cf.id 
  AND fsd.step_order = step_index + 1
);

-- Create analytics monitoring views
CREATE VIEW dashboard_overview AS
SELECT 
  ad.account_id,
  ad.dashboard_type,
  COUNT(*) as total_dashboards,
  COUNT(*) FILTER (WHERE ad.is_public = true) as public_dashboards,
  COUNT(*) FILTER (WHERE ad.is_template = true) as template_dashboards,
  AVG((SELECT COUNT(*) FROM dashboard_widgets dw WHERE dw.dashboard_id = ad.id)) as avg_widgets_per_dashboard
FROM analytics_dashboards ad
GROUP BY ad.account_id, ad.dashboard_type;

CREATE VIEW report_execution_summary AS
SELECT 
  cr.account_id,
  cr.report_type,
  COUNT(re.id) as total_executions,
  COUNT(*) FILTER (WHERE re.status = 'completed') as successful_executions,
  COUNT(*) FILTER (WHERE re.status = 'failed') as failed_executions,
  AVG(re.execution_time_ms) as avg_execution_time_ms,
  AVG(re.row_count) as avg_row_count
FROM custom_reports cr
LEFT JOIN report_executions re ON cr.id = re.report_id
GROUP BY cr.account_id, cr.report_type;

CREATE VIEW export_performance_summary AS
SELECT 
  ec.account_id,
  ec.export_type,
  COUNT(ee.id) as total_exports,
  COUNT(*) FILTER (WHERE ee.status = 'completed') as successful_exports,
  COUNT(*) FILTER (WHERE ee.status = 'failed') as failed_exports,
  AVG(ee.execution_time_ms) as avg_execution_time_ms,
  AVG(ee.file_size_bytes) as avg_file_size_bytes
FROM export_configurations ec
LEFT JOIN export_executions ee ON ec.id = ee.export_config_id
GROUP BY ec.account_id, ec.export_type;
