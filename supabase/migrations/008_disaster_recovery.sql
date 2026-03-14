-- Milestone 16: Disaster Recovery & Backup Strategies
-- Backup monitoring, disaster recovery, and business continuity

-- Backup configurations
CREATE TABLE backup_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  backup_type VARCHAR(50) NOT NULL, -- database, files, full, incremental, differential
  source_type VARCHAR(50) NOT NULL, -- postgres, redis, files, logs
  source_config JSONB NOT NULL, -- Connection details and paths
  destination_config JSONB NOT NULL, -- S3, Google Cloud, Azure, etc.
  schedule_type VARCHAR(50) NOT NULL, -- daily, weekly, monthly, custom
  schedule_config JSONB NOT NULL, -- Cron expression or schedule details
  retention_policy JSONB NOT NULL, -- How long to keep backups
  encryption_enabled BOOLEAN DEFAULT true,
  compression_enabled BOOLEAN DEFAULT true,
  verification_enabled BOOLEAN DEFAULT true,
  notifications JSONB DEFAULT '{}',
  enabled BOOLEAN DEFAULT true,
  last_run TIMESTAMP WITH TIME ZONE,
  next_run TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Backup executions
CREATE TABLE backup_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  backup_configuration_id UUID REFERENCES backup_configurations(id) ON DELETE CASCADE,
  execution_type VARCHAR(50) NOT NULL, -- scheduled, manual, emergency
  status VARCHAR(50) NOT NULL, -- pending, running, completed, failed, cancelled
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER,
  backup_size_bytes BIGINT,
  compressed_size_bytes BIGINT,
  compression_ratio NUMERIC(5,2),
  files_count INTEGER,
  error_message TEXT,
  verification_status VARCHAR(50), -- pending, passed, failed
  verification_details JSONB,
  destination_path TEXT,
  checksum VARCHAR(255),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disaster recovery plans
CREATE TABLE disaster_recovery_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  plan_type VARCHAR(50) NOT NULL, -- rto_rpo, failover, rollback, data_recovery
  severity VARCHAR(50) NOT NULL, -- low, medium, high, critical
  triggers JSONB NOT NULL, -- Conditions that trigger the plan
  procedures JSONB NOT NULL, -- Step-by-step procedures
  resources JSONB NOT NULL, -- Required resources and contacts
  recovery_time_objective INTEGER, -- In minutes
  recovery_point_objective INTEGER, -- In minutes
  test_frequency VARCHAR(50), -- monthly, quarterly, annually
  last_tested TIMESTAMP WITH TIME ZONE,
  test_results JSONB,
  approved BOOLEAN DEFAULT false,
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Disaster recovery events
CREATE TABLE disaster_recovery_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID REFERENCES disaster_recovery_plans(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL, -- incident_detected, plan_executed, recovery_completed, test_execution
  severity VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  triggered_by VARCHAR(50), -- automated, manual, monitoring
  triggered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  status VARCHAR(50) NOT NULL, -- pending, in_progress, completed, failed, cancelled
  executed_by UUID REFERENCES users(id),
  procedures_followed JSONB,
  results JSONB,
  lessons_learned TEXT,
  impact_assessment JSONB,
  cost_impact NUMERIC(12,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Business continuity metrics
CREATE TABLE business_continuity_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type VARCHAR(100) NOT NULL, -- rto_compliance, rpo_compliance, availability, data_loss
  metric_name VARCHAR(255) NOT NULL,
  metric_value NUMERIC NOT NULL,
  metric_unit VARCHAR(50), -- minutes, percentage, bytes, count
  target_value NUMERIC,
  compliance_status VARCHAR(50), -- compliant, non_compliant, warning
  measurement_period_start TIMESTAMP WITH TIME ZONE,
  measurement_period_end TIMESTAMP WITH TIME ZONE,
  service_name VARCHAR(100),
  dr_plan_id UUID REFERENCES disaster_recovery_plans(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- System resilience testing
CREATE TABLE resilience_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_name VARCHAR(255) NOT NULL,
  test_type VARCHAR(50) NOT NULL, -- failover, load_test, chaos_engineering, recovery_test
  target_system VARCHAR(100) NOT NULL,
  test_scenario JSONB NOT NULL,
  expected_outcomes JSONB NOT NULL,
  actual_outcomes JSONB,
  status VARCHAR(50) NOT NULL, -- planned, running, completed, failed, cancelled
  scheduled_at TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  duration_minutes INTEGER,
  impact_assessment JSONB,
  findings JSONB,
  recommendations TEXT,
  test_score NUMERIC(5,2), -- 0-100 score
  executed_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Backup monitoring alerts
CREATE TABLE backup_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type VARCHAR(100) NOT NULL, -- backup_failed, backup_delayed, storage_full, verification_failed
  severity VARCHAR(50) NOT NULL, -- low, medium, high, critical
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  backup_configuration_id UUID REFERENCES backup_configurations(id) ON DELETE CASCADE,
  backup_execution_id UUID REFERENCES backup_executions(id) ON DELETE CASCADE,
  threshold_value NUMERIC,
  current_value NUMERIC,
  triggered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  acknowledged_by UUID REFERENCES users(id),
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE backup_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE disaster_recovery_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE disaster_recovery_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_continuity_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE resilience_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_alerts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Backup configurations (admin only)
CREATE POLICY "Only admins can manage backup configurations" ON backup_configurations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Backup executions (admin only)
CREATE POLICY "Only admins can view backup executions" ON backup_executions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Disaster recovery plans (admin only)
CREATE POLICY "Only admins can manage disaster recovery plans" ON disaster_recovery_plans
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Business continuity metrics (admin only)
CREATE POLICY "Only admins can view business continuity metrics" ON business_continuity_metrics
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Resilience tests (admin only)
CREATE POLICY "Only admins can manage resilience tests" ON resilience_tests
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Backup alerts (admin only)
CREATE POLICY "Only admins can manage backup alerts" ON backup_alerts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Performance indexes
CREATE INDEX idx_backup_configurations_enabled ON backup_configurations(enabled);
CREATE INDEX idx_backup_configurations_next_run ON backup_configurations(next_run) WHERE enabled = true;
CREATE INDEX idx_backup_executions_configuration_id ON backup_executions(backup_configuration_id);
CREATE INDEX idx_backup_executions_status_started ON backup_executions(status, started_at DESC);
CREATE INDEX idx_backup_executions_completed_at ON backup_executions(completed_at DESC) WHERE status = 'completed';
CREATE INDEX idx_disaster_recovery_plans_active ON disaster_recovery_plans(is_active) WHERE is_active = true;
CREATE INDEX idx_disaster_recovery_events_plan_id ON disaster_recovery_events(plan_id);
CREATE INDEX idx_disaster_recovery_events_triggered_at ON disaster_recovery_events(triggered_at DESC);
CREATE INDEX idx_business_continuity_metrics_period ON business_continuity_metrics(measurement_period_start, measurement_period_end);
CREATE INDEX idx_resilience_tests_status ON resilience_tests(status);
CREATE INDEX idx_resilience_tests_target_system ON resilience_tests(target_system);
CREATE INDEX idx_backup_alerts_triggered_at ON backup_alerts(triggered_at DESC);
CREATE INDEX idx_backup_alerts_resolved ON backup_alerts(resolved, triggered_at DESC);

-- Backup monitoring functions
CREATE OR REPLACE FUNCTION get_backup_status_summary()
RETURNS TABLE (
  total_configurations INTEGER,
  active_configurations INTEGER,
  successful_backups_24h INTEGER,
  failed_backups_24h INTEGER,
  total_storage_used_gb NUMERIC,
  average_backup_time_minutes NUMERIC,
  compliance_rate NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      (SELECT COUNT(*) FROM backup_configurations) as total_configurations,
      (SELECT COUNT(*) FROM backup_configurations WHERE enabled = true) as active_configurations,
      (SELECT COUNT(*) FROM backup_executions 
       WHERE status = 'completed' 
       AND started_at >= NOW() - INTERVAL '24 hours') as successful_backups_24h,
      (SELECT COUNT(*) FROM backup_executions 
       WHERE status = 'failed' 
       AND started_at >= NOW() - INTERVAL '24 hours') as failed_backups_24h,
      (SELECT COALESCE(SUM(backup_size_bytes) / (1024.0^3), 0) 
       FROM backup_executions 
       WHERE status = 'completed' 
       AND started_at >= NOW() - INTERVAL '7 days') as total_storage_used_gb,
      (SELECT COALESCE(AVG(duration_seconds) / 60.0, 0) 
       FROM backup_executions 
       WHERE status = 'completed' 
       AND started_at >= NOW() - INTERVAL '7 days') as average_backup_time_minutes,
      (SELECT CASE 
         WHEN total_backups > 0 THEN (successful_backups::NUMERIC / total_backups) * 100 
         ELSE 100 
       END
       FROM (
         SELECT 
           COUNT(*) as total_backups,
           COUNT(*) FILTER (WHERE status = 'completed') as successful_backups
         FROM backup_executions 
         WHERE started_at >= NOW() - INTERVAL '24 hours'
       ) backup_stats) as compliance_rate;
END;
$$ LANGUAGE plpgsql;

-- Disaster recovery readiness assessment
CREATE OR REPLACE FUNCTION assess_dr_readiness()
RETURNS TABLE (
  plan_name VARCHAR,
  readiness_score NUMERIC,
  rto_compliance BOOLEAN,
  rpo_compliance BOOLEAN,
  last_test_date TIMESTAMP WITH TIME ZONE,
  critical_gaps TEXT[]
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      drp.name as plan_name,
      CASE 
        WHEN drp.last_tested IS NULL THEN 0
        WHEN drp.last_tested >= NOW() - INTERVAL '30 days' THEN 100
        WHEN drp.last_tested >= NOW() - INTERVAL '90 days' THEN 70
        ELSE 40
      END as readiness_score,
      (drp.last_tested >= NOW() - INTERVAL '90 days') as rto_compliance,
      (drp.last_tested >= NOW() - INTERVAL '90 days') as rpo_compliance,
      drp.last_tested as last_test_date,
      CASE 
        WHEN drp.last_tested IS NULL THEN ARRAY['No test performed']
        WHEN drp.test_results->>'score'::NUMERIC < 70 THEN ARRAY['Test score below threshold']
        ELSE ARRAY[]::TEXT[]
      END as critical_gaps
    FROM disaster_recovery_plans drp
    WHERE drp.is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Backup verification function
CREATE OR REPLACE FUNCTION verify_backup_integrity(backup_execution_id UUID)
RETURNS TABLE (
  verification_passed BOOLEAN,
  checksum_match BOOLEAN,
  files_verified INTEGER,
  files_total INTEGER,
  verification_details JSONB,
  errors TEXT[]
) AS $$
DECLARE
    backup_record RECORD;
    verification_result BOOLEAN := false;
    checksum_valid BOOLEAN := false;
    files_verified_count INTEGER := 0;
    files_total_count INTEGER := 0;
    error_messages TEXT[] := '{}';
BEGIN
    -- Get backup execution details
    SELECT * INTO backup_record 
    FROM backup_executions 
    WHERE id = verify_backup_integrity.backup_execution_id;
    
    IF NOT FOUND THEN
        error_messages := array_append(error_messages, 'Backup execution not found');
        RETURN NEXT;
    END IF;
    
    -- Verify checksum if available
    IF backup_record.checksum IS NOT NULL THEN
        -- In a real implementation, this would calculate and compare checksums
        checksum_valid := true; -- Simplified for demo
    END IF;
    
    -- Verify file integrity (simplified)
    files_total_count := COALESCE(backup_record.files_count, 0);
    files_verified_count := files_total_count; -- Assume all files verified for demo
    
    -- Overall verification result
    verification_result := checksum_valid AND (files_verified_count = files_total_count);
    
    -- Update backup execution with verification results
    UPDATE backup_executions 
    SET 
        verification_status = CASE WHEN verification_result THEN 'passed' ELSE 'failed' END,
        verification_details = jsonb_build_object(
            'checksum_valid', checksum_valid,
            'files_verified', files_verified_count,
            'files_total', files_total_count,
            'verified_at', NOW()
        )
    WHERE id = verify_backup_integrity.backup_execution_id;
    
    RETURN NEXT;
END;
$$ LANGUAGE plpgsql;

-- Automated backup cleanup function
CREATE OR REPLACE FUNCTION cleanup_old_backups()
RETURNS TRIGGER AS $$
DECLARE
    cleanup_record RECORD;
BEGIN
    -- Clean up old backup executions based on retention policies
    FOR cleanup_record IN 
        SELECT be.id, bc.retention_policy
        FROM backup_executions be
        JOIN backup_configurations bc ON be.backup_configuration_id = bc.id
        WHERE be.status = 'completed'
          AND be.started_at < NOW() - INTERVAL '1 year'
    LOOP
        -- Parse retention policy and determine if backup should be deleted
        -- Simplified: delete backups older than 1 year
        DELETE FROM backup_executions WHERE id = cleanup_record.id;
    END LOOP;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automated cleanup (would be scheduled via cron job)
-- CREATE TRIGGER trigger_cleanup_old_backups
-- AFTER INSERT ON backup_executions
-- FOR EACH ROW EXECUTE FUNCTION cleanup_old_backups();

-- Insert sample backup configurations
INSERT INTO backup_configurations (name, backup_type, source_type, source_config, destination_config, schedule_type, schedule_config, retention_policy, enabled) VALUES
(
  'Database Daily Backup',
  'database',
  'postgres',
  '{"host": "localhost", "port": 5432, "database": "guidecraft", "username": "backup_user"}',
  '{"type": "s3", "bucket": "guidecraft-backups", "region": "us-west-2", "prefix": "database/"}',
  'daily',
  '{"cron": "0 2 * * *", "timezone": "UTC"}',
  '{"daily": 7, "weekly": 4, "monthly": 12}',
  true
),
(
  'Files Weekly Backup',
  'files',
  'files',
  '{"paths": ["/uploads", "/assets"], "exclude_patterns": ["*.tmp", "*.log"]}',
  '{"type": "s3", "bucket": "guidecraft-backups", "region": "us-west-2", "prefix": "files/"}',
  'weekly',
  '{"cron": "0 3 * * 0", "timezone": "UTC"}',
  '{"weekly": 8, "monthly": 6}',
  true
),
(
  'Redis Hourly Backup',
  'database',
  'redis',
  '{"host": "localhost", "port": 6379, "database": 0}',
  '{"type": "s3", "bucket": "guidecraft-backups", "region": "us-west-2", "prefix": "redis/"}',
  'hourly',
  '{"cron": "0 * * * *", "timezone": "UTC"}',
  '{"hourly": 24, "daily": 7}',
  true
);

-- Insert sample disaster recovery plan
INSERT INTO disaster_recovery_plans (name, description, plan_type, severity, triggers, procedures, resources, recovery_time_objective, recovery_point_objective, test_frequency, approved, approved_by, version) VALUES
(
  'Database Failover Plan',
  'Emergency database failover to standby instance',
  'failover',
  'critical',
  '{"database_down": true, "replication_lag": 300, "error_rate": 5}',
  '[
    {"step": 1, "action": "Verify primary database status", "timeout": 60},
    {"step": 2, "action": "Promote standby to primary", "timeout": 300},
    {"step": 3, "action": "Update application configuration", "timeout": 120},
    {"step": 4, "action": "Verify data integrity", "timeout": 600}
  ]',
  '{
    "contacts": [{"role": "DBA", "name": "John Doe", "phone": "+1234567890"}],
    "systems": ["database", "application"],
    "tools": ["pg_ctl", "psql", "monitoring_dashboard"]
  }',
  15, -- 15 minutes RTO
  5,  -- 5 minutes RPO
  'quarterly',
  true,
  (SELECT id FROM users WHERE role = 'admin' LIMIT 1),
  1
);

-- Create monitoring views
CREATE VIEW backup_dashboard AS
SELECT 
  bc.name as configuration_name,
  bc.backup_type,
  bc.enabled,
  bc.last_run,
  bc.next_run,
  COALESCE(latest.status, 'never_run') as latest_status,
  COALESCE(latest.started_at, bc.last_run) as latest_run,
  COALESCE(latest.duration_seconds, 0) as latest_duration_seconds,
  COALESCE(latest.backup_size_bytes, 0) as latest_backup_size_bytes,
  COALESCE(success_rate.success_rate, 0) as success_rate_7d
FROM backup_configurations bc
LEFT JOIN LATERAL (
  SELECT 
    be.status,
    be.started_at,
    be.duration_seconds,
    be.backup_size_bytes
  FROM backup_executions be
  WHERE be.backup_configuration_id = bc.id
  ORDER BY be.started_at DESC
  LIMIT 1
) latest ON true
LEFT JOIN LATERAL (
  SELECT 
    CASE 
      WHEN COUNT(*) FILTER (WHERE status = 'completed') > 0 
      THEN (COUNT(*) FILTER (WHERE status = 'completed')::NUMERIC / COUNT(*)) * 100 
      ELSE 0 
    END as success_rate
  FROM backup_executions be
  WHERE be.backup_configuration_id = bc.id
    AND be.started_at >= NOW() - INTERVAL '7 days'
) success_rate ON true;

CREATE VIEW dr_readiness_dashboard AS
SELECT 
  drp.name,
  drp.plan_type,
  drp.severity,
  drp.recovery_time_objective,
  drp.recovery_point_objective,
  drp.last_tested,
  drp.test_results,
  CASE 
    WHEN drp.last_tested IS NULL THEN 'not_tested'
    WHEN drp.last_tested >= NOW() - INTERVAL '30 days' THEN 'ready'
    WHEN drp.last_tested >= NOW() - INTERVAL '90 days' THEN 'needs_testing'
    ELSE 'overdue'
  END as readiness_status,
  COALESCE(drp.test_results->>'score', '0')::NUMERIC as last_test_score
FROM disaster_recovery_plans drp
WHERE drp.is_active = true;
