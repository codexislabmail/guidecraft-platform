-- GuideCraft SaaS - Row Level Security (RLS) Policies
-- Milestone 2: Multi-tenant security implementation

-- Enable RLS on all tables
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcement_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing ENABLE ROW LEVEL SECURITY;

-- Helper function to get user's account_id
CREATE OR REPLACE FUNCTION get_user_account_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT account_id FROM users WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is account admin/owner
CREATE OR REPLACE FUNCTION is_account_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users 
    WHERE id = auth.uid() 
    AND role IN ('owner', 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Accounts table policies
CREATE POLICY "Users can view their own account" ON accounts
  FOR SELECT USING (id = get_user_account_id());

CREATE POLICY "Account admins can update their account" ON accounts
  FOR UPDATE USING (id = get_user_account_id() AND is_account_admin());

-- Users table policies
CREATE POLICY "Users can view users in same account" ON users
  FOR SELECT USING (account_id = get_user_account_id());

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "Account admins can manage users in their account" ON users
  FOR ALL USING (account_id = get_user_account_id() AND is_account_admin());

CREATE POLICY "Allow insert for new users" ON users
  FOR INSERT WITH CHECK (account_id = get_user_account_id());

-- Projects table policies
CREATE POLICY "Users can view projects they have access to" ON projects
  FOR SELECT USING (
    account_id = get_user_account_id() AND
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = projects.id 
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Project owners and admins can manage projects" ON projects
  FOR ALL USING (
    account_id = get_user_account_id() AND
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = projects.id 
      AND user_id = auth.uid()
      AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Account admins can create projects" ON projects
  FOR INSERT WITH CHECK (account_id = get_user_account_id() AND is_account_admin());

-- Project users table policies
CREATE POLICY "Users can view project memberships for their projects" ON project_users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = project_users.project_id 
      AND projects.account_id = get_user_account_id()
      AND EXISTS (
        SELECT 1 FROM project_users 
        WHERE project_id = projects.id 
        AND user_id = auth.uid()
      )
    )
  );

CREATE POLICY "Project owners and admins can manage memberships" ON project_users
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM project_users pu
      WHERE pu.project_id = project_users.project_id 
      AND pu.user_id = auth.uid()
      AND pu.role IN ('owner', 'admin')
    )
  );

-- API Keys table policies
CREATE POLICY "Users can view API keys for their projects" ON api_keys
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = api_keys.project_id 
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Project owners and admins can manage API keys" ON api_keys
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = api_keys.project_id 
      AND user_id = auth.uid()
      AND role IN ('owner', 'admin')
    )
  );

-- Templates table policies
CREATE POLICY "Users can view templates in their account" ON templates
  FOR SELECT USING (account_id = get_user_account_id());

CREATE POLICY "Users can view public templates" ON templates
  FOR SELECT USING (is_public = true);

CREATE POLICY "Users can create templates in their account" ON templates
  FOR INSERT WITH CHECK (account_id = get_user_account_id());

CREATE POLICY "Template creators and account admins can manage templates" ON templates
  FOR ALL USING (
    account_id = get_user_account_id() AND
    (created_by = auth.uid() OR is_account_admin())
  );

-- Tours table policies
CREATE POLICY "Users can view tours for their projects" ON tours
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = tours.project_id 
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Project owners and admins can manage tours" ON tours
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = tours.project_id 
      AND user_id = auth.uid()
      AND role IN ('owner', 'admin', 'editor')
    )
  );

-- Tour steps table policies
CREATE POLICY "Users can view tour steps for their tours" ON tour_steps
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tours t
      JOIN project_users pu ON pu.project_id = t.project_id
      WHERE t.id = tour_steps.tour_id 
      AND pu.user_id = auth.uid()
    )
  );

CREATE POLICY "Tour managers can manage tour steps" ON tour_steps
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tours t
      JOIN project_users pu ON pu.project_id = t.project_id
      WHERE t.id = tour_steps.tour_id 
      AND pu.user_id = auth.uid()
      AND pu.role IN ('owner', 'admin', 'editor')
    )
  );

-- Announcements table policies
CREATE POLICY "Users can view announcements for their projects" ON announcements
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = announcements.project_id 
      AND user_id = auth.uid()
    )
  );

CREATE POLICY "Project owners and admins can manage announcements" ON announcements
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM project_users 
      WHERE project_id = announcements.project_id 
      AND user_id = auth.uid()
      AND role IN ('owner', 'admin', 'editor')
    )
  );

-- Tour events table policies (SDK access)
CREATE POLICY "SDK can insert tour events" ON tour_events
  FOR INSERT WITH CHECK (true); -- SDK will use service role key

CREATE POLICY "Users can view tour events for their tours" ON tour_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tours t
      JOIN project_users pu ON pu.project_id = t.project_id
      WHERE t.id = tour_events.tour_id 
      AND pu.user_id = auth.uid()
    )
  );

-- Announcement events table policies (SDK access)
CREATE POLICY "SDK can insert announcement events" ON announcement_events
  FOR INSERT WITH CHECK (true); -- SDK will use service role key

CREATE POLICY "Users can view announcement events for their announcements" ON announcement_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM announcements a
      JOIN project_users pu ON pu.project_id = a.project_id
      WHERE a.id = announcement_events.announcement_id 
      AND pu.user_id = auth.uid()
    )
  );

-- Subscriptions table policies
CREATE POLICY "Account admins can view subscriptions" ON subscriptions
  FOR SELECT USING (account_id = get_user_account_id() AND is_account_admin());

CREATE POLICY "System can manage subscriptions" ON subscriptions
  FOR ALL USING (true); -- Managed by Stripe webhooks

-- Billing table policies
CREATE POLICY "Account admins can view billing" ON billing
  FOR SELECT USING (account_id = get_user_account_id() AND is_account_admin());

CREATE POLICY "System can manage billing" ON billing
  FOR ALL USING (true); -- Managed by Stripe webhooks
