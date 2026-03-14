-- Milestone 15: Enterprise Features & Security
-- SSO integration, advanced security, GDPR compliance, enterprise features

-- SSO configurations table
CREATE TABLE sso_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL, -- saml, oauth, ldap, active_directory
  name VARCHAR(255) NOT NULL,
  config JSONB NOT NULL, -- Provider-specific configuration
  enabled BOOLEAN DEFAULT true,
  auto_provision_users BOOLEAN DEFAULT false,
  default_role VARCHAR(50) DEFAULT 'viewer',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- SAML configurations (detailed)
CREATE TABLE saml_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sso_configuration_id UUID REFERENCES sso_configurations(id) ON DELETE CASCADE,
  entity_id VARCHAR(255) NOT NULL,
  sso_url TEXT NOT NULL,
  certificate TEXT,
  signing_algorithm VARCHAR(50) DEFAULT 'RSA-SHA256',
  digest_algorithm VARCHAR(50) DEFAULT 'SHA256',
  name_id_format VARCHAR(100) DEFAULT 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
  attribute_mapping JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- OAuth configurations
CREATE TABLE oauth_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sso_configuration_id UUID REFERENCES sso_configurations(id) ON DELETE CASCADE,
  client_id VARCHAR(255) NOT NULL,
  client_secret TEXT,
  authorization_url TEXT NOT NULL,
  token_url TEXT NOT NULL,
  userinfo_url TEXT,
  scope TEXT[] DEFAULT ARRAY['openid', 'profile', 'email'],
  attribute_mapping JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- LDAP/Active Directory configurations
CREATE TABLE ldap_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sso_configuration_id UUID REFERENCES sso_configurations(id) ON DELETE CASCADE,
  host VARCHAR(255) NOT NULL,
  port INTEGER DEFAULT 389,
  use_ssl BOOLEAN DEFAULT false,
  bind_dn VARCHAR(255),
  bind_password TEXT,
  user_base_dn VARCHAR(255) NOT NULL,
  user_filter VARCHAR(255) DEFAULT '(objectClass=user)',
  user_attributes JSONB DEFAULT '{}',
  group_base_dn VARCHAR(255),
  group_filter VARCHAR(255) DEFAULT '(objectClass=group)',
  group_mapping JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- IP whitelisting
CREATE TABLE ip_whitelist_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  ip_ranges TEXT[] NOT NULL, -- Array of IP ranges in CIDR notation
  description TEXT,
  enabled BOOLEAN DEFAULT true,
  applies_to VARCHAR(50) DEFAULT 'all', -- all, api, dashboard, sso
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Advanced API rate limiting
CREATE TABLE api_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  endpoint_pattern VARCHAR(255), -- Regex pattern for endpoints
  method VARCHAR(10), -- Specific HTTP method or null for all
  requests_per_minute INTEGER DEFAULT 60,
  requests_per_hour INTEGER DEFAULT 1000,
  requests_per_day INTEGER DEFAULT 10000,
  burst_limit INTEGER DEFAULT 10,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(100),
  resource_id UUID,
  details JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  session_id VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- GDPR compliance tools
CREATE TABLE gdpr_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  request_type VARCHAR(50) NOT NULL, -- data_export, data_deletion, consent_withdrawal
  status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processed_at TIMESTAMP WITH TIME ZONE,
  processed_by UUID REFERENCES users(id),
  notes TEXT,
  export_data_url TEXT, -- URL for data export
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User consent records
CREATE TABLE user_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  consent_type VARCHAR(100) NOT NULL, -- marketing, analytics, cookies, third_party
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  withdrawn_at TIMESTAMP WITH TIME ZONE,
  version VARCHAR(50) DEFAULT '1.0',
  metadata JSONB DEFAULT '{}'
);

-- Cookie consent preferences
CREATE TABLE cookie_consent_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  necessary BOOLEAN DEFAULT true,
  analytics BOOLEAN DEFAULT false,
  marketing BOOLEAN DEFAULT false,
  functional BOOLEAN DEFAULT false,
  preferences_set_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- SOC2 compliance features
CREATE TABLE soc2_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  control_id VARCHAR(100) NOT NULL UNIQUE,
  control_name VARCHAR(255) NOT NULL,
  control_category VARCHAR(100),
  control_description TEXT,
  implementation_status VARCHAR(50) DEFAULT 'planned', -- planned, in_progress, implemented, tested
  last_reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID REFERENCES users(id),
  evidence_files TEXT[], -- Array of file paths or URLs
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security incidents
CREATE TABLE security_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  incident_type VARCHAR(100) NOT NULL,
  severity VARCHAR(50) NOT NULL, -- low, medium, high, critical
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'open', -- open, investigating, resolved, closed
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID REFERENCES users(id),
  impact_assessment JSONB,
  remediation_actions JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enterprise branding configurations
CREATE TABLE enterprise_branding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE UNIQUE,
  company_name VARCHAR(255),
  logo_url TEXT,
  primary_color VARCHAR(7), -- Hex color
  secondary_color VARCHAR(7),
  accent_color VARCHAR(7),
  custom_css TEXT,
  custom_domain VARCHAR(255),
  favicon_url TEXT,
  white_label BOOLEAN DEFAULT false,
  hide_guidecraft_branding BOOLEAN DEFAULT false,
  custom_footer_html TEXT,
  custom_header_html TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enterprise feature flags
CREATE TABLE enterprise_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE UNIQUE,
  priority_support BOOLEAN DEFAULT false,
  dedicated_account_manager BOOLEAN DEFAULT false,
  custom_integrations BOOLEAN DEFAULT false,
  advanced_analytics BOOLEAN DEFAULT false,
  sla_guarantee BOOLEAN DEFAULT false,
  data_export_api BOOLEAN DEFAULT false,
  custom_branding BOOLEAN DEFAULT false,
  white_label BOOLEAN DEFAULT false,
  advanced_security BOOLEAN DEFAULT false,
  compliance_tools BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Priority support tickets
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subject VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100),
  priority VARCHAR(50) DEFAULT 'normal', -- low, normal, high, urgent, critical
  status VARCHAR(50) DEFAULT 'open', -- open, in_progress, resolved, closed
  assigned_to UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolution_notes TEXT
);

-- Support ticket responses
CREATE TABLE support_ticket_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES support_tickets(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  is_internal BOOLEAN DEFAULT false, -- True for internal notes, False for customer responses
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Service level agreements
CREATE TABLE service_level_agreements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE UNIQUE,
  plan_name VARCHAR(255) NOT NULL,
  response_time_hours INTEGER, -- Maximum response time in hours
  resolution_time_hours INTEGER, -- Maximum resolution time in hours
  uptime_percentage DECIMAL(5,2) DEFAULT 99.9,
  support_hours VARCHAR(100), -- e.g., "9-5, weekdays", "24/7"
  escalation_policy JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE sso_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE saml_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE oauth_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ldap_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ip_whitelist_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE gdpr_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE cookie_consent_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE soc2_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE enterprise_branding ENABLE ROW LEVEL SECURITY;
ALTER TABLE enterprise_features ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_ticket_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_level_agreements ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- SSO configurations
CREATE POLICY "Users can view their own SSO configurations" ON sso_configurations
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage their own SSO configurations" ON sso_configurations
  FOR ALL USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- SAML configs (inherited from parent)
CREATE POLICY "Users can view SAML configs for their SSO configurations" ON saml_configs
  FOR SELECT USING (
    sso_configuration_id IN (
      SELECT id FROM sso_configurations 
      WHERE account_id IN (
        SELECT id FROM accounts 
        WHERE id IN (
          SELECT account_id FROM users 
          WHERE id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can manage SAML configs for their SSO configurations" ON saml_configs
  FOR ALL USING (
    sso_configuration_id IN (
      SELECT id FROM sso_configurations 
      WHERE account_id IN (
        SELECT id FROM accounts 
        WHERE id IN (
          SELECT account_id FROM users 
          WHERE id = auth.uid()
        )
      )
    )
  );

-- OAuth configs (inherited from parent)
CREATE POLICY "Users can view OAuth configs for their SSO configurations" ON oauth_configs
  FOR SELECT USING (
    sso_configuration_id IN (
      SELECT id FROM sso_configurations 
      WHERE account_id IN (
        SELECT id FROM accounts 
        WHERE id IN (
          SELECT account_id FROM users 
          WHERE id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can manage OAuth configs for their SSO configurations" ON oauth_configs
  FOR ALL USING (
    sso_configuration_id IN (
      SELECT id FROM sso_configurations 
      WHERE account_id IN (
        SELECT id FROM accounts 
        WHERE id IN (
          SELECT account_id FROM users 
          WHERE id = auth.uid()
        )
      )
    )
  );

-- LDAP configs (inherited from parent)
CREATE POLICY "Users can view LDAP configs for their SSO configurations" ON ldap_configs
  FOR SELECT USING (
    sso_configuration_id IN (
      SELECT id FROM sso_configurations 
      WHERE account_id IN (
        SELECT id FROM accounts 
        WHERE id IN (
          SELECT account_id FROM users 
          WHERE id = auth.uid()
        )
      )
    )
  );

CREATE POLICY "Users can manage LDAP configs for their SSO configurations" ON ldap_configs
  FOR ALL USING (
    sso_configuration_id IN (
      SELECT id FROM sso_configurations 
      WHERE account_id IN (
        SELECT id FROM accounts 
        WHERE id IN (
          SELECT account_id FROM users 
          WHERE id = auth.uid()
        )
      )
    )
  );

-- IP whitelist rules
CREATE POLICY "Users can view their own IP whitelist rules" ON ip_whitelist_rules
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage their own IP whitelist rules" ON ip_whitelist_rules
  FOR ALL USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- API rate limits
CREATE POLICY "Users can view their own API rate limits" ON api_rate_limits
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can manage their own API rate limits" ON api_rate_limits
  FOR ALL USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Audit logs (read-only for users, admin can manage)
CREATE POLICY "Users can view audit logs for their account" ON audit_logs
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- GDPR requests
CREATE POLICY "Users can view their own GDPR requests" ON gdpr_requests
  FOR SELECT USING (
    user_id = auth.uid()
  );

CREATE POLICY "Users can create their own GDPR requests" ON gdpr_requests
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
  );

-- User consents
CREATE POLICY "Users can manage their own consents" ON user_consents
  FOR ALL USING (
    user_id = auth.uid()
  );

-- Cookie consent preferences
CREATE POLICY "Users can manage their own cookie preferences" ON cookie_consent_preferences
  FOR ALL USING (
    user_id = auth.uid()
  );

-- SOC2 controls (admin only)
CREATE POLICY "Only admins can manage SOC2 controls" ON soc2_controls
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Security incidents
CREATE POLICY "Users can view security incidents for their account" ON security_incidents
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Admins can manage security incidents" ON security_incidents
  FOR INSERT WITH CHECK (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid() 
        AND role = 'admin'
      )
    )
  );

-- Enterprise branding
CREATE POLICY "Users can view their own enterprise branding" ON enterprise_branding
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Admins can manage enterprise branding" ON enterprise_branding
  FOR ALL USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid() 
        AND role = 'admin'
      )
    )
  );

-- Enterprise features
CREATE POLICY "Users can view their own enterprise features" ON enterprise_features
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Admins can manage enterprise features" ON enterprise_features
  FOR ALL USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid() 
        AND role = 'admin'
      )
    )
  );

-- Support tickets
CREATE POLICY "Users can view support tickets for their account" ON support_tickets
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can create support tickets" ON support_tickets
  FOR INSERT WITH CHECK (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can update their own support tickets" ON support_tickets
  FOR UPDATE USING (
    user_id = auth.uid()
  );

-- Support ticket responses
CREATE POLICY "Users can view responses for their account's tickets" ON support_ticket_responses
  FOR SELECT USING (
    ticket_id IN (
      SELECT id FROM support_tickets 
      WHERE account_id IN (
        SELECT id FROM accounts 
        WHERE id IN (
          SELECT account_id FROM users 
          WHERE id = auth.uid()
        )
      )
    )
  );

-- Service level agreements
CREATE POLICY "Users can view their own SLAs" ON service_level_agreements
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Admins can manage SLAs" ON service_level_agreements
  FOR ALL USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid() 
        AND role = 'admin'
      )
    )
  );

-- Indexes for performance
CREATE INDEX idx_sso_configurations_account_id ON sso_configurations(account_id);
CREATE INDEX idx_sso_configurations_provider ON sso_configurations(provider);
CREATE INDEX idx_sso_configurations_enabled ON sso_configurations(enabled);
CREATE INDEX idx_saml_configs_sso_configuration_id ON saml_configs(sso_configuration_id);
CREATE INDEX idx_oauth_configs_sso_configuration_id ON oauth_configs(sso_configuration_id);
CREATE INDEX idx_ldap_configs_sso_configuration_id ON ldap_configs(sso_configuration_id);
CREATE INDEX idx_ip_whitelist_rules_account_id ON ip_whitelist_rules(account_id);
CREATE INDEX idx_ip_whitelist_rules_enabled ON ip_whitelist_rules(enabled);
CREATE INDEX idx_api_rate_limits_account_id ON api_rate_limits(account_id);
CREATE INDEX idx_api_rate_limits_enabled ON api_rate_limits(enabled);
CREATE INDEX idx_audit_logs_account_id ON audit_logs(account_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_gdpr_requests_account_id ON gdpr_requests(account_id);
CREATE INDEX idx_gdpr_requests_user_id ON gdpr_requests(user_id);
CREATE INDEX idx_gdpr_requests_status ON gdpr_requests(status);
CREATE INDEX idx_user_consents_user_id ON user_consents(user_id);
CREATE INDEX idx_user_consents_consent_type ON user_consents(consent_type);
CREATE INDEX idx_cookie_consent_preferences_user_id ON cookie_consent_preferences(user_id);
CREATE INDEX idx_soc2_controls_category ON soc2_controls(control_category);
CREATE INDEX idx_soc2_controls_status ON soc2_controls(implementation_status);
CREATE INDEX idx_security_incidents_account_id ON security_incidents(account_id);
CREATE INDEX idx_security_incidents_status ON security_incidents(status);
CREATE INDEX idx_security_incidents_severity ON security_incidents(severity);
CREATE INDEX idx_enterprise_branding_account_id ON enterprise_branding(account_id);
CREATE INDEX idx_enterprise_features_account_id ON enterprise_features(account_id);
CREATE INDEX idx_support_tickets_account_id ON support_tickets(account_id);
CREATE INDEX idx_support_tickets_user_id ON support_tickets(user_id);
CREATE INDEX idx_support_tickets_status ON support_tickets(status);
CREATE INDEX idx_support_tickets_priority ON support_tickets(priority);
CREATE INDEX idx_support_ticket_responses_ticket_id ON support_ticket_responses(ticket_id);
CREATE INDEX idx_service_level_agreements_account_id ON service_level_agreements(account_id);

-- Updated at trigger
CREATE TRIGGER update_sso_configurations_updated_at BEFORE UPDATE ON sso_configurations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_saml_configs_updated_at BEFORE UPDATE ON saml_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_oauth_configs_updated_at BEFORE UPDATE ON oauth_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ldap_configs_updated_at BEFORE UPDATE ON ldap_configs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ip_whitelist_rules_updated_at BEFORE UPDATE ON ip_whitelist_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_api_rate_limits_updated_at BEFORE UPDATE ON api_rate_limits
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enterprise_branding_updated_at BEFORE UPDATE ON enterprise_branding
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_enterprise_features_updated_at BEFORE UPDATE ON enterprise_features
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_support_tickets_updated_at BEFORE UPDATE ON support_tickets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_level_agreements_updated_at BEFORE UPDATE ON service_level_agreements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default SOC2 controls
INSERT INTO soc2_controls (control_id, control_name, control_category, control_description, implementation_status) VALUES
('CC-1.1', 'Access Control', 'Security', 'Logical and physical access controls are implemented and enforced', 'implemented'),
('CC-2.1', 'Risk Assessment', 'Risk Management', 'Risk assessments are performed to identify and mitigate risks', 'implemented'),
('CC-3.1', 'System Monitoring', 'Operations', 'Systems are monitored for security events and anomalies', 'implemented'),
('CC-4.1', 'Data Encryption', 'Security', 'Data is encrypted in transit and at rest', 'implemented'),
('CC-5.1', 'Incident Response', 'Security', 'Incident response procedures are established and tested', 'implemented'),
('CC-6.1', 'Compliance Management', 'Governance', 'Compliance requirements are identified and managed', 'implemented'),
('CC-7.1', 'Vendor Management', 'Risk Management', 'Vendors are assessed and managed according to risk', 'implemented'),
('CC-8.1', 'Change Management', 'Operations', 'Changes to systems are documented, tested, and approved', 'implemented');
