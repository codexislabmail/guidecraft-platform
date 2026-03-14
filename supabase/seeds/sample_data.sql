-- GuideCraft SaaS - Sample Seed Data
-- Milestone 2: Sample data for testing and development

-- Sample Accounts
INSERT INTO accounts (id, name, slug, plan, status, settings) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Acme Corporation', 'acme-corp', 'growth', 'active', '{"theme": "dark", "timezone": "UTC"}'),
('550e8400-e29b-41d4-a716-446655440002', 'Tech Startup Inc', 'tech-startup', 'starter', 'active', '{"theme": "light", "timezone": "PST"}'),
('550e8400-e29b-41d4-a716-446655440003', 'Design Agency', 'design-agency', 'enterprise', 'active', '{"theme": "light", "timezone": "EST"}');

-- Sample Users (these would correspond to Supabase auth.users)
INSERT INTO users (id, account_id, email, first_name, last_name, role, settings) VALUES
-- Acme Corporation users
('650e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'john.doe@acme.com', 'John', 'Doe', 'owner', '{"notifications": true}'),
('650e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'jane.smith@acme.com', 'Jane', 'Smith', 'admin', '{"notifications": true}'),
('650e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 'bob.wilson@acme.com', 'Bob', 'Wilson', 'editor', '{"notifications": false}'),
('650e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', 'alice.brown@acme.com', 'Alice', 'Brown', 'viewer', '{"notifications": false}'),

-- Tech Startup users
('650e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', 'sarah.jones@techstartup.com', 'Sarah', 'Jones', 'owner', '{"notifications": true}'),
('650e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440002', 'mike.davis@techstartup.com', 'Mike', 'Davis', 'admin', '{"notifications": true}'),

-- Design Agency users
('650e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440003', 'emily.chen@designagency.com', 'Emily', 'Chen', 'owner', '{"notifications": true}'),
('650e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440003', 'david.lee@designagency.com', 'David', 'Lee', 'admin', '{"notifications": true}');

-- Sample Projects
INSERT INTO projects (id, account_id, name, description, domain, status, settings) VALUES
-- Acme Corporation projects
('750e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'Main Product', 'Our flagship SaaS application', 'app.acme.com', 'active', '{"tracking_enabled": true}'),
('750e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'Mobile App', 'iOS and Android mobile application', 'mobile.acme.com', 'active', '{"tracking_enabled": true}'),
('750e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 'Admin Portal', 'Internal admin dashboard', 'admin.acme.com', 'active', '{"tracking_enabled": false}'),

-- Tech Startup projects
('750e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440002', 'Web Platform', 'Main web application', 'app.techstartup.com', 'active', '{"tracking_enabled": true}'),
('750e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', 'Landing Page', 'Marketing landing page', 'techstartup.com', 'active', '{"tracking_enabled": true}'),

-- Design Agency projects
('750e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440003', 'Portfolio Site', 'Company portfolio website', 'designagency.com', 'active', '{"tracking_enabled": true}'),
('750e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440003', 'Client Portal', 'Client project management portal', 'clients.designagency.com', 'active', '{"tracking_enabled": true}');

-- Sample Project Users
INSERT INTO project_users (project_id, user_id, role, invited_by) VALUES
-- Main Product (Acme Corp)
('750e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440001', 'owner', NULL),
('750e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440002', 'admin', '650e8400-e29b-41d4-a716-446655440001'),
('750e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440003', 'editor', '650e8400-e29b-41d4-a716-446655440001'),
('750e8400-e29b-41d4-a716-446655440001', '650e8400-e29b-41d4-a716-446655440004', 'viewer', '650e8400-e29b-41d4-a716-446655440002'),

-- Mobile App (Acme Corp)
('750e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440001', 'owner', NULL),
('750e8400-e29b-41d4-a716-446655440002', '650e8400-e29b-41d4-a716-446655440003', 'admin', '650e8400-e29b-41d4-a716-446655440001'),

-- Web Platform (Tech Startup)
('750e8400-e29b-41d4-a716-446655440004', '650e8400-e29b-41d4-a716-446655440005', 'owner', NULL),
('750e8400-e29b-41d4-a716-446655440004', '650e8400-e29b-41d4-a716-446655440006', 'admin', '650e8400-e29b-41d4-a716-446655440005'),

-- Portfolio Site (Design Agency)
('750e8400-e29b-41d4-a716-446655440006', '650e8400-e29b-41d4-a716-446655440007', 'owner', NULL),
('750e8400-e29b-41d4-a716-446655440006', '650e8400-e29b-41d4-a716-446655440008', 'admin', '650e8400-e29b-41d4-a716-446655440007');

-- Sample API Keys
INSERT INTO api_keys (id, project_id, name, key_hash, environment, status, created_by) VALUES
-- Main Product API Keys
('850e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', 'Development Key', 'hash_dev_12345', 'development', 'active', '650e8400-e29b-41d4-a716-446655440001'),
('850e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', 'Staging Key', 'hash_staging_12345', 'staging', 'active', '650e8400-e29b-41d4-a716-446655440001'),
('850e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440001', 'Production Key', 'hash_prod_12345', 'production', 'active', '650e8400-e29b-41d4-a716-446655440001'),

-- Web Platform API Keys
('850e8400-e29b-41d4-a716-446655440004', '750e8400-e29b-41d4-a716-446655440004', 'Dev Key', 'hash_dev_67890', 'development', 'active', '650e8400-e29b-41d4-a716-446655440005'),
('850e8400-e29b-41d4-a716-446655440005', '750e8400-e29b-41d4-a716-446655440004', 'Prod Key', 'hash_prod_67890', 'production', 'active', '650e8400-e29b-41d4-a716-446655440005');

-- Sample Templates
INSERT INTO templates (id, account_id, name, type, content, styles, is_public, created_by) VALUES
-- Acme Corp Templates
('950e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'Welcome Tour', 'text', '{"title": "Welcome to our app!", "content": "Let us show you around..."}', '{"background": "#3b82f6", "color": "white"}', true, '650e8400-e29b-41d4-a716-446655440001'),
('950e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'Feature Introduction', 'text_image', '{"title": "New Feature", "content": "Check out our latest feature...", "image": "/images/feature.png"}', '{"background": "#10b981", "color": "white"}', false, '650e8400-e29b-41d4-a716-446655440002'),
('950e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 'Video Tutorial', 'video', '{"title": "Quick Tutorial", "video_url": "https://example.com/tutorial.mp4"}', '{"background": "#8b5cf6", "color": "white"}', false, '650e8400-e29b-41d4-a716-446655440003'),

-- Tech Startup Templates
('950e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440002', 'Getting Started', 'interactive_card', '{"title": "Getting Started", "content": "Follow these steps to get started...", "actions": [{"text": "Start Tour", "action": "start_tour"}]}', '{"background": "#f59e0b", "color": "white"}', true, '650e8400-e29b-41d4-a716-446655440005'),

-- Design Agency Templates
('950e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440003', 'Portfolio Tour', 'html', '{"html": "<div class=\"portfolio-tour\"><h2>Welcome to our portfolio</h2><p>Explore our work...</p></div>"}', '{"background": "#ec4899", "color": "white"}', false, '650e8400-e29b-41d4-a716-446655440007');

-- Sample Tours
INSERT INTO tours (id, project_id, name, description, status, settings, target_url, created_by) VALUES
-- Main Product Tours
('a50e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', 'Product Onboarding', 'Complete product tour for new users', 'active', '{"auto_start": false, "show_progress": true}', 'https://app.acme.com', '650e8400-e29b-41d4-a716-446655440001'),
('a50e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', 'Dashboard Tour', 'Quick dashboard overview', 'active', '{"auto_start": true, "show_progress": false}', 'https://app.acme.com/dashboard', '650e8400-e29b-41d4-a716-446655440002'),

-- Web Platform Tours
('a50e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440004', 'Platform Introduction', 'Introduction to the platform', 'draft', '{"auto_start": false, "show_progress": true}', 'https://app.techstartup.com', '650e8400-e29b-41d4-a716-446655440005');

-- Sample Tour Steps
INSERT INTO tour_steps (id, tour_id, title, content, target_selector, template_id, placement, order_index, is_optional) VALUES
-- Product Onboarding Steps
('b50e8400-e29b-41d4-a716-446655440001', 'a50e8400-e29b-41d4-a716-446655440001', 'Welcome!', 'Welcome to our amazing product! Let us show you around.', '.navbar', '950e8400-e29b-41d4-a716-446655440001', 'bottom', 1, false),
('b50e8400-e29b-41d4-a716-446655440002', 'a50e8400-e29b-41d4-a716-446655440001', 'Dashboard', 'This is your main dashboard where you can see all your important information.', '.dashboard', '950e8400-e29b-41d4-a716-446655440002', 'right', 2, false),
('b50e8400-e29b-41d4-a716-446655440003', 'a50e8400-e29b-41d4-a716-446655440001', 'Settings', 'Here you can customize your experience.', '.settings-button', '950e8400-e29b-41d4-a716-446655440003', 'left', 3, true),

-- Dashboard Tour Steps
('b50e8400-e29b-41d4-a716-446655440004', 'a50e8400-e29b-41d4-a716-446655440002', 'Quick Stats', 'View your key metrics at a glance.', '.stats-container', NULL, 'top', 1, false),
('b50e8400-e29b-41d4-a716-446655440005', 'a50e8400-e29b-41d4-a716-446655440002', 'Recent Activity', 'See your recent activity here.', '.activity-feed', NULL, 'bottom', 2, false);

-- Sample Announcements
INSERT INTO announcements (id, project_id, name, content, type, status, targeting, schedule, styles, created_by) VALUES
-- Main Product Announcements
('c50e8400-e29b-41d4-a716-446655440001', '750e8400-e29b-41d4-a716-446655440001', 'New Feature Release', 'We just launched an amazing new feature! Check it out now.', 'banner', 'active', '{"show_to_all": true}', '{"start_date": "2024-01-01", "end_date": "2024-01-31"}', '{"background": "#3b82f6", "color": "white"}', '650e8400-e29b-41d4-a716-446655440001'),
('c50e8400-e29b-41d4-a716-446655440002', '750e8400-e29b-41d4-a716-446655440001', 'Maintenance Notice', 'Scheduled maintenance this weekend.', 'modal', 'draft', '{"show_to_all": true}', '{"start_date": "2024-01-15", "end_date": "2024-01-16"}', '{"background": "#ef4444", "color": "white"}', '650e8400-e29b-41d4-a716-446655440002'),

-- Web Platform Announcements
('c50e8400-e29b-41d4-a716-446655440003', '750e8400-e29b-41d4-a716-446655440004', 'Beta Program', 'Join our beta program and get early access to new features!', 'slideout', 'active', '{"user_segments": ["new_users"]}', '{"start_date": "2024-01-01", "end_date": "2024-02-01"}', '{"background": "#10b981", "color": "white"}', '650e8400-e29b-41d4-a716-446655440005');

-- Sample Tour Events (Analytics)
INSERT INTO tour_events (tour_id, step_id, user_id, event_type, metadata) VALUES
('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440001', 'user_12345', 'tour_started', '{"browser": "Chrome", "os": "Windows"}'),
('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440001', 'user_12345', 'step_viewed', '{"time_spent": 5}'),
('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440002', 'user_12345', 'step_viewed', '{"time_spent": 10}'),
('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440002', 'user_12345', 'step_completed', '{"time_spent": 15}'),
('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440003', 'user_12345', 'step_viewed', '{"time_spent": 8}'),
('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440003', 'user_12345', 'tour_completed', '{"total_time": 38}'),

('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440001', 'user_67890', 'tour_started', '{"browser": "Firefox", "os": "Mac"}'),
('a50e8400-e29b-41d4-a716-446655440001', 'b50e8400-e29b-41d4-a716-446655440001', 'user_67890', 'tour_skipped', '{"skip_reason": "experienced_user"}');

-- Sample Announcement Events (Analytics)
INSERT INTO announcement_events (announcement_id, user_id, event_type, metadata) VALUES
('c50e8400-e29b-41d4-a716-446655440001', 'user_12345', 'announcement_shown', '{"browser": "Chrome", "os": "Windows"}'),
('c50e8400-e29b-41d4-a716-446655440001', 'user_12345', 'announcement_clicked', '{"click_time": "2024-01-01T10:30:00Z"}'),
('c50e8400-e29b-41d4-a716-446655440001', 'user_67890', 'announcement_shown', '{"browser": "Firefox", "os": "Mac"}'),
('c50e8400-e29b-41d4-a716-446655440001', 'user_67890', 'announcement_dismissed', '{"dismiss_time": "2024-01-01T11:15:00Z"}');

-- Sample Subscriptions
INSERT INTO subscriptions (id, account_id, stripe_subscription_id, plan, status, current_period_start, current_period_end, cancel_at_period_end) VALUES
('d50e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'sub_12345', 'growth', 'active', '2024-01-01 00:00:00', '2024-02-01 00:00:00', false),
('d50e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', 'sub_67890', 'starter', 'active', '2024-01-01 00:00:00', '2024-02-01 00:00:00', false),
('d50e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', 'sub_11111', 'enterprise', 'active', '2024-01-01 00:00:00', '2024-02-01 00:00:00', false);

-- Sample Billing
INSERT INTO billing (id, account_id, stripe_invoice_id, amount, currency, status, period_start, period_end) VALUES
('e50e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'in_12345', 4900, 'usd', 'paid', '2024-01-01 00:00:00', '2024-02-01 00:00:00'),
('e50e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440002', 'in_67890', 2900, 'usd', 'paid', '2024-01-01 00:00:00', '2024-02-01 00:00:00'),
('e50e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440003', 'in_11111', 9900, 'usd', 'paid', '2024-01-01 00:00:00', '2024-02-01 00:00:00');
