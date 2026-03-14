-- Milestone 16: Performance & Scalability
-- CDN optimization, caching, monitoring, SDK enhancements

-- Performance monitoring tables
CREATE TABLE performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  metric_type VARCHAR(100) NOT NULL, -- page_load, api_response, database_query, cache_hit
  metric_name VARCHAR(255) NOT NULL,
  metric_value NUMERIC NOT NULL,
  metric_unit VARCHAR(50), -- ms, bytes, count, percentage
  tags JSONB DEFAULT '{}',
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- CDN cache status tracking
CREATE TABLE cdn_cache_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_url TEXT NOT NULL,
  cache_key VARCHAR(255) NOT NULL,
  cache_status VARCHAR(50) NOT NULL, -- hit, miss, bypass, error
  response_time_ms INTEGER,
  cache_age_seconds INTEGER,
  edge_location VARCHAR(100),
  user_agent TEXT,
  ip_address INET,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Database query performance tracking
CREATE TABLE query_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_hash VARCHAR(255) NOT NULL,
  query_text TEXT,
  execution_time_ms INTEGER NOT NULL,
  rows_returned INTEGER,
  rows_examined INTEGER,
  index_usage JSONB,
  slow_query BOOLEAN DEFAULT false,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- API response time tracking
CREATE TABLE api_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint VARCHAR(255) NOT NULL,
  method VARCHAR(10) NOT NULL,
  response_time_ms INTEGER NOT NULL,
  status_code INTEGER NOT NULL,
  request_size_bytes INTEGER,
  response_size_bytes INTEGER,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Error tracking
CREATE TABLE error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  error_type VARCHAR(100) NOT NULL,
  error_message TEXT NOT NULL,
  stack_trace TEXT,
  context JSONB DEFAULT '{}',
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  session_id VARCHAR(255),
  ip_address INET,
  user_agent TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES users(id)
);

-- System health monitoring
CREATE TABLE system_health (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_name VARCHAR(100) NOT NULL,
  status VARCHAR(50) NOT NULL, -- healthy, degraded, unhealthy, down
  response_time_ms INTEGER,
  cpu_usage_percentage NUMERIC(5,2),
  memory_usage_percentage NUMERIC(5,2),
  disk_usage_percentage NUMERIC(5,2),
  active_connections INTEGER,
  error_rate_percentage NUMERIC(5,2),
  uptime_percentage NUMERIC(5,2),
  last_check TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cache performance tracking
CREATE TABLE cache_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_type VARCHAR(50) NOT NULL, -- redis, memory, cdn, database
  operation VARCHAR(20) NOT NULL, -- get, set, delete, clear
  key_pattern VARCHAR(255),
  hit BOOLEAN,
  response_time_ms INTEGER,
  cache_size_bytes INTEGER,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Backup monitoring
CREATE TABLE backup_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  backup_type VARCHAR(50) NOT NULL, -- database, files, full, incremental
  status VARCHAR(50) NOT NULL, -- started, running, completed, failed
  start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  end_time TIMESTAMP WITH TIME ZONE,
  backup_size_bytes BIGINT,
  compression_ratio NUMERIC(5,2),
  location TEXT,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Load balancing metrics
CREATE TABLE load_balancer_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  node_id VARCHAR(100) NOT NULL,
  node_address VARCHAR(255) NOT NULL,
  active_connections INTEGER,
  requests_per_second NUMERIC(10,2),
  response_time_ms INTEGER,
  cpu_usage_percentage NUMERIC(5,2),
  memory_usage_percentage NUMERIC(5,2),
  status VARCHAR(50) NOT NULL, -- active, draining, maintenance, offline
  health_check_status VARCHAR(50) NOT NULL, -- healthy, unhealthy
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE cdn_cache_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE cache_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE load_balancer_metrics ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Performance metrics
CREATE POLICY "Users can view their own performance metrics" ON performance_metrics
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Error logs
CREATE POLICY "Users can view their own error logs" ON error_logs
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Admins can manage error logs" ON error_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- API performance
CREATE POLICY "Users can view their own API performance" ON api_performance
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- System health (admin only)
CREATE POLICY "Only admins can view system health" ON system_health
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Performance indexes
CREATE INDEX idx_performance_metrics_account_type_timestamp ON performance_metrics(account_id, metric_type, timestamp DESC);
CREATE INDEX idx_performance_metrics_type_timestamp ON performance_metrics(metric_type, timestamp DESC);
CREATE INDEX idx_cdn_cache_status_timestamp ON cdn_cache_status(timestamp DESC);
CREATE INDEX idx_cdn_cache_status_cache_key ON cdn_cache_status(cache_key);
CREATE INDEX idx_query_performance_execution_time ON query_performance(execution_time_ms DESC) WHERE slow_query = true;
CREATE INDEX idx_query_performance_timestamp ON query_performance(timestamp DESC);
CREATE INDEX idx_api_performance_endpoint_timestamp ON api_performance(endpoint, timestamp DESC);
CREATE INDEX idx_api_performance_response_time ON api_performance(response_time_ms DESC);
CREATE INDEX idx_error_logs_timestamp ON error_logs(timestamp DESC);
CREATE INDEX idx_error_logs_resolved ON error_logs(resolved, timestamp DESC);
CREATE INDEX idx_system_health_service_timestamp ON system_health(service_name, last_check DESC);
CREATE INDEX idx_cache_performance_type_timestamp ON cache_performance(cache_type, timestamp DESC);
CREATE INDEX idx_backup_status_type_timestamp ON backup_status(backup_type, start_time DESC);
CREATE INDEX idx_load_balancer_node_timestamp ON load_balancer_metrics(node_id, timestamp DESC);

-- Performance optimization functions
CREATE OR REPLACE FUNCTION cleanup_old_performance_data()
RETURNS TRIGGER AS $$
BEGIN
    -- Delete performance metrics older than 90 days
    DELETE FROM performance_metrics 
    WHERE timestamp < NOW() - INTERVAL '90 days';
    
    -- Delete CDN cache status older than 30 days
    DELETE FROM cdn_cache_status 
    WHERE timestamp < NOW() - INTERVAL '30 days';
    
    -- Delete query performance older than 60 days
    DELETE FROM query_performance 
    WHERE timestamp < NOW() - INTERVAL '60 days';
    
    -- Delete API performance older than 30 days
    DELETE FROM api_performance 
    WHERE timestamp < NOW() - INTERVAL '30 days';
    
    -- Delete resolved error logs older than 90 days
    DELETE FROM error_logs 
    WHERE resolved = true 
    AND resolved_at < NOW() - INTERVAL '90 days';
    
    -- Delete cache performance older than 30 days
    DELETE FROM cache_performance 
    WHERE timestamp < NOW() - INTERVAL '30 days';
    
    -- Delete system health older than 7 days
    DELETE FROM system_health 
    WHERE last_check < NOW() - INTERVAL '7 days';
    
    -- Delete load balancer metrics older than 7 days
    DELETE FROM load_balancer_metrics 
    WHERE timestamp < NOW() - INTERVAL '7 days';
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Automated cleanup trigger (runs daily)
CREATE OR REPLACE FUNCTION trigger_cleanup_performance_data()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM cleanup_old_performance_data();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job trigger (this would typically be handled by pg_cron or external scheduler)
-- For now, we'll create a manual trigger that can be called

-- Performance aggregation functions
CREATE OR REPLACE FUNCTION get_performance_summary(account_id UUID, period INTERVAL DEFAULT INTERVAL '24 hours')
RETURNS TABLE (
  metric_type VARCHAR,
  avg_value NUMERIC,
  min_value NUMERIC,
  max_value NUMERIC,
  count_samples BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      pm.metric_type,
      AVG(pm.metric_value)::NUMERIC as avg_value,
      MIN(pm.metric_value)::NUMERIC as min_value,
      MAX(pm.metric_value)::NUMERIC as max_value,
      COUNT(*)::BIGINT as count_samples
    FROM performance_metrics pm
    WHERE pm.account_id = get_performance_summary.account_id
      AND pm.timestamp >= NOW() - get_performance_summary.period
    GROUP BY pm.metric_type;
END;
$$ LANGUAGE plpgsql;

-- Slow query detection function
CREATE OR REPLACE FUNCTION get_slow_queries(threshold_ms INTEGER DEFAULT 1000, limit_count INTEGER DEFAULT 50)
RETURNS TABLE (
  query_hash VARCHAR,
  avg_execution_time NUMERIC,
  max_execution_time NUMERIC,
  query_count BIGINT,
  sample_query TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      qp.query_hash,
      AVG(qp.execution_time_ms)::NUMERIC as avg_execution_time,
      MAX(qp.execution_time_ms)::NUMERIC as max_execution_time,
      COUNT(*)::BIGINT as query_count,
      qp.query_text as sample_query
    FROM query_performance qp
    WHERE qp.execution_time_ms >= get_slow_queries.threshold_ms
      AND qp.timestamp >= NOW() - INTERVAL '24 hours'
    GROUP BY qp.query_hash, qp.query_text
    ORDER BY avg_execution_time DESC
    LIMIT get_slow_queries.limit_count;
END;
$$ LANGUAGE plpgsql;

-- Error rate calculation function
CREATE OR REPLACE FUNCTION get_error_rate(account_id UUID, period INTERVAL DEFAULT INTERVAL '24 hours')
RETURNS NUMERIC AS $$
DECLARE
  total_requests BIGINT;
  error_requests BIGINT;
BEGIN
  -- Get total API requests
  SELECT COUNT(*) INTO total_requests
  FROM api_performance ap
  WHERE ap.account_id = get_error_rate.account_id
    AND ap.timestamp >= NOW() - get_error_rate.period;
  
  -- Get error requests (4xx and 5xx status codes)
  SELECT COUNT(*) INTO error_requests
  FROM api_performance ap
  WHERE ap.account_id = get_error_rate.account_id
    AND ap.timestamp >= NOW() - get_error_rate.period
    AND ap.status_code >= 400;
  
  -- Return error rate as percentage
  RETURN CASE 
    WHEN total_requests > 0 THEN (error_requests::NUMERIC / total_requests::NUMERIC) * 100
    ELSE 0
  END;
END;
$$ LANGUAGE plpgsql;

-- Cache hit rate calculation function
CREATE OR REPLACE FUNCTION get_cache_hit_rate(cache_type VARCHAR DEFAULT 'redis', period INTERVAL DEFAULT INTERVAL '1 hour')
RETURNS NUMERIC AS $$
DECLARE
  total_operations BIGINT;
  hit_operations BIGINT;
BEGIN
  -- Get total cache operations
  SELECT COUNT(*) INTO total_operations
  FROM cache_performance cp
  WHERE cp.cache_type = get_cache_hit_rate.cache_type
    AND cp.operation = 'get'
    AND cp.timestamp >= NOW() - get_cache_hit_rate.period;
  
  -- Get cache hits
  SELECT COUNT(*) INTO hit_operations
  FROM cache_performance cp
  WHERE cp.cache_type = get_cache_hit_rate.cache_type
    AND cp.operation = 'get'
    AND cp.hit = true
    AND cp.timestamp >= NOW() - get_cache_hit_rate.period;
  
  -- Return hit rate as percentage
  RETURN CASE 
    WHEN total_operations > 0 THEN (hit_operations::NUMERIC / total_operations::NUMERIC) * 100
    ELSE 0
  END;
END;
$$ LANGUAGE plpgsql;

-- Insert sample performance data for testing
INSERT INTO performance_metrics (account_id, metric_type, metric_name, metric_value, metric_unit, tags) VALUES
  ((SELECT id FROM accounts LIMIT 1), 'page_load', 'first_contentful_paint', 1200, 'ms', '{"page": "dashboard", "browser": "chrome"}'),
  ((SELECT id FROM accounts LIMIT 1), 'page_load', 'largest_contentful_paint', 2500, 'ms', '{"page": "dashboard", "browser": "chrome"}'),
  ((SELECT id FROM accounts LIMIT 1), 'api_response', 'tours_api', 150, 'ms', '{"endpoint": "/api/tours", "method": "GET"}'),
  ((SELECT id FROM accounts LIMIT 1), 'api_response', 'announcements_api', 200, 'ms', '{"endpoint": "/api/announcements", "method": "GET"}'),
  ((SELECT id FROM accounts LIMIT 1), 'database_query', 'user_lookup', 25, 'ms', '{"table": "users", "index_used": "users_pkey"}'),
  ((SELECT id FROM accounts LIMIT 1), 'cache_hit', 'redis_cache', 95, 'percentage', '{"cache_key": "user_sessions"}');

INSERT INTO system_health (service_name, status, response_time_ms, cpu_usage_percentage, memory_usage_percentage, active_connections, error_rate_percentage, uptime_percentage) VALUES
  ('api_server', 'healthy', 45, 25.5, 60.2, 150, 0.1, 99.9),
  ('database', 'healthy', 12, 15.3, 45.8, 25, 0.0, 99.95),
  ('redis_cache', 'healthy', 2, 5.2, 30.1, 10, 0.0, 99.99),
  ('cdn', 'healthy', 8, 0.0, 0.0, 0, 0.0, 100.0);

-- Create performance monitoring view
CREATE VIEW performance_dashboard AS
SELECT 
  account_id,
  metric_type,
  AVG(metric_value) as avg_value,
  MIN(metric_value) as min_value,
  MAX(metric_value) as max_value,
  COUNT(*) as sample_count,
  DATE_TRUNC('hour', timestamp) as hour_bucket
FROM performance_metrics
WHERE timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY account_id, metric_type, DATE_TRUNC('hour', timestamp);

-- Create slow queries view
CREATE VIEW slow_queries_dashboard AS
SELECT 
  query_hash,
  AVG(execution_time_ms) as avg_execution_time,
  MAX(execution_time_ms) as max_execution_time,
  COUNT(*) as execution_count,
  query_text,
  DATE_TRUNC('hour', timestamp) as hour_bucket
FROM query_performance
WHERE slow_query = true
  AND timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY query_hash, query_text, DATE_TRUNC('hour', timestamp)
ORDER BY avg_execution_time DESC;

-- Create error trends view
CREATE VIEW error_trends_dashboard AS
SELECT 
  account_id,
  error_type,
  COUNT(*) as error_count,
  DATE_TRUNC('hour', timestamp) as hour_bucket
FROM error_logs
WHERE timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY account_id, error_type, DATE_TRUNC('hour', timestamp)
ORDER BY error_count DESC;
