-- Milestone 17: AI-Powered Features
-- Smart recommendations, predictive analytics, content optimization, ML models

-- AI model configurations
CREATE TABLE ai_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  model_type VARCHAR(50) NOT NULL, -- recommendation, prediction, classification, generation, sentiment, nlp
  provider VARCHAR(50) NOT NULL, -- openai, google, aws, custom
  model_name VARCHAR(255) NOT NULL, -- gpt-4, gemini-pro, etc.
  version VARCHAR(50),
  configuration JSONB NOT NULL, -- Model-specific config
  api_endpoint TEXT,
  api_key_encrypted TEXT,
  enabled BOOLEAN DEFAULT true,
  performance_metrics JSONB DEFAULT '{}',
  last_trained TIMESTAMP WITH TIME ZONE,
  training_data_count INTEGER,
  accuracy_score NUMERIC(5,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tour recommendations
CREATE TABLE tour_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  tour_id UUID REFERENCES tours(id) ON DELETE CASCADE,
  recommendation_score NUMERIC(5,2) NOT NULL,
  recommendation_reason TEXT,
  context JSONB DEFAULT '{}',
  model_version VARCHAR(50),
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  dismissed_at TIMESTAMP WITH TIME ZONE,
  feedback_score INTEGER, -- 1-5 rating
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content optimization results
CREATE TABLE content_optimizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type VARCHAR(50) NOT NULL, -- tour_step, announcement, email
  content_id UUID NOT NULL,
  original_content TEXT NOT NULL,
  optimized_content TEXT NOT NULL,
  optimization_type VARCHAR(100) NOT NULL, -- clarity, engagement, sentiment, seo
  improvement_score NUMERIC(5,2),
  suggestions JSONB DEFAULT '{}',
  applied BOOLEAN DEFAULT false,
  applied_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Predictive analytics
CREATE TABLE predictive_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  prediction_type VARCHAR(100) NOT NULL, -- churn, engagement, conversion, tour_completion
  target_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  prediction_value NUMERIC(5,2) NOT NULL,
  confidence_score NUMERIC(5,2),
  prediction_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  actual_outcome NUMERIC(5,2),
  outcome_date TIMESTAMP WITH TIME ZONE,
  model_version VARCHAR(50),
  features JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- A/B test experiments
CREATE TABLE ab_experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  experiment_type VARCHAR(50) NOT NULL, -- tour_content, announcement_timing, ui_variant
  status VARCHAR(50) NOT NULL, -- draft, running, completed, paused
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE,
  sample_size INTEGER,
  confidence_level NUMERIC(5,2) DEFAULT 95.0,
  statistical_power NUMERIC(5,2) DEFAULT 80.0,
  variants JSONB NOT NULL, -- Array of variant configurations
  metrics JSONB NOT NULL, -- Primary and secondary metrics
  results JSONB,
  winner_variant VARCHAR(255),
  significance_test JSONB,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- A/B test participants
CREATE TABLE ab_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id UUID REFERENCES ab_experiments(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  variant VARCHAR(255) NOT NULL,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  converted BOOLEAN DEFAULT false,
  conversion_value NUMERIC(10,2),
  conversion_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chatbot conversations
CREATE TABLE chatbot_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  session_id VARCHAR(255),
  conversation_type VARCHAR(50) NOT NULL, -- support, onboarding, guidance, feedback
  status VARCHAR(50) NOT NULL, -- active, completed, transferred
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  satisfaction_score INTEGER,
  resolved BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chatbot messages
CREATE TABLE chatbot_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES chatbot_conversations(id) ON DELETE CASCADE,
  sender_type VARCHAR(20) NOT NULL, -- user, bot, agent
  message_text TEXT NOT NULL,
  message_type VARCHAR(50) NOT NULL, -- text, image, button, form
  intent VARCHAR(100),
  confidence_score NUMERIC(5,2),
  response_time_ms INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Natural language processing results
CREATE TABLE nlp_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type VARCHAR(50) NOT NULL, -- tour, announcement, feedback, chat
  content_id UUID NOT NULL,
  analysis_type VARCHAR(100) NOT NULL, -- sentiment, entities, keywords, classification, summary
  results JSONB NOT NULL,
  confidence_score NUMERIC(5,2),
  model_version VARCHAR(50),
  processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sentiment analysis
CREATE TABLE sentiment_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id UUID NOT NULL,
  content_type VARCHAR(50) NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  sentiment_score NUMERIC(5,2) NOT NULL, -- -1 to 1 scale
  sentiment_label VARCHAR(20) NOT NULL, -- positive, negative, neutral
  confidence NUMERIC(5,2),
  emotions JSONB DEFAULT '{}',
  keywords JSONB DEFAULT '{}',
  model_version VARCHAR(50),
  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content scoring
CREATE TABLE content_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type VARCHAR(50) NOT NULL,
  content_id UUID NOT NULL,
  score_type VARCHAR(50) NOT NULL, -- engagement, clarity, effectiveness, seo
  overall_score NUMERIC(5,2) NOT NULL,
  sub_scores JSONB DEFAULT '{}', -- Individual scoring components
  factors JSONB DEFAULT '{}', -- Factors affecting the score
  recommendations JSONB DEFAULT '{}',
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User behavior predictions
CREATE TABLE user_behavior_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  prediction_type VARCHAR(100) NOT NULL, -- next_action, tour_completion, churn, engagement
  prediction JSONB NOT NULL,
  confidence_score NUMERIC(5,2),
  timeframe VARCHAR(50), -- next_24h, next_week, next_month
  actual_outcome JSONB,
  prediction_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  outcome_date TIMESTAMP WITH TIME ZONE,
  model_version VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Engagement scoring
CREATE TABLE engagement_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  engagement_score NUMERIC(5,2) NOT NULL,
  engagement_level VARCHAR(20) NOT NULL, -- low, medium, high, very_high
  factors JSONB DEFAULT '{}',
  last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  trend VARCHAR(20), -- increasing, decreasing, stable
  predictions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tour performance predictions
CREATE TABLE tour_performance_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id UUID REFERENCES tours(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  prediction_type VARCHAR(100) NOT NULL, -- completion_rate, engagement, optimal_timing
  prediction_value NUMERIC(5,2) NOT NULL,
  confidence_score NUMERIC(5,2),
  target_audience JSONB DEFAULT '{}',
  recommendations JSONB DEFAULT '{}',
  model_version VARCHAR(50),
  prediction_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  actual_performance NUMERIC(5,2),
  actual_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Content generation requests
CREATE TABLE content_generation_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  content_type VARCHAR(50) NOT NULL, -- tour_step, announcement, email, social
  generation_type VARCHAR(100) NOT NULL, -- create, optimize, translate, summarize
  input_data JSONB NOT NULL,
  generated_content TEXT,
  prompt_used TEXT,
  model_version VARCHAR(50),
  tokens_used INTEGER,
  processing_time_ms INTEGER,
  quality_score NUMERIC(5,2),
  accepted BOOLEAN DEFAULT false,
  feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE ai_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_optimizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictive_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE ab_experiments ENABLE ROW LEVEL SECURITY;
ALTER TABLE ab_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE nlp_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE sentiment_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_behavior_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE engagement_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_performance_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_generation_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- AI models (admin only)
CREATE POLICY "Only admins can manage AI models" ON ai_models
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE id = auth.uid() 
      AND role = 'admin'
    )
  );

-- Tour recommendations
CREATE POLICY "Users can view their own tour recommendations" ON tour_recommendations
  FOR SELECT USING (
    user_id = auth.uid()
  );

CREATE POLICY "Users can manage their own tour recommendations" ON tour_recommendations
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
  );

-- Content optimizations
CREATE POLICY "Users can view their own content optimizations" ON content_optimizations
  FOR SELECT USING (
    created_by = auth.uid()
  );

-- Predictive analytics (account-level access)
CREATE POLICY "Users can view predictive analytics for their account" ON predictive_analytics
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- A/B experiments (account-level access)
CREATE POLICY "Users can view A/B experiments for their account" ON ab_experiments
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Chatbot conversations
CREATE POLICY "Users can view their own chatbot conversations" ON chatbot_conversations
  FOR SELECT USING (
    user_id = auth.uid()
  );

-- NLP analysis (account-level access)
CREATE POLICY "Users can view NLP analysis for their account" ON nlp_analysis
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tours t
      JOIN projects p ON t.project_id = p.id
      WHERE t.id = nlp_analysis.content_id
      AND p.account_id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Sentiment analysis (account-level access)
CREATE POLICY "Users can view sentiment analysis for their account" ON sentiment_analysis
  FOR SELECT USING (
    user_id = auth.uid() OR
    user_id IS NULL
  );

-- Content scores (account-level access)
CREATE POLICY "Users can view content scores for their account" ON content_scores
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tours t
      JOIN projects p ON t.project_id = p.id
      WHERE t.id = content_scores.content_id
      AND p.account_id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- User behavior predictions
CREATE POLICY "Users can view their own behavior predictions" ON user_behavior_predictions
  FOR SELECT USING (
    user_id = auth.uid()
  );

-- Engagement scores
CREATE POLICY "Users can view their own engagement scores" ON engagement_scores
  FOR SELECT USING (
    user_id = auth.uid()
  );

-- Tour performance predictions (account-level access)
CREATE POLICY "Users can view tour performance predictions for their account" ON tour_performance_predictions
  FOR SELECT USING (
    account_id IN (
      SELECT id FROM accounts 
      WHERE id IN (
        SELECT account_id FROM users 
        WHERE id = auth.uid()
      )
    )
  );

-- Content generation requests
CREATE POLICY "Users can view their own content generation requests" ON content_generation_requests
  FOR SELECT USING (
    user_id = auth.uid()
  );

CREATE POLICY "Users can create their own content generation requests" ON content_generation_requests
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
  );

-- Performance indexes
CREATE INDEX idx_ai_models_type_enabled ON ai_models(model_type, enabled);
CREATE INDEX idx_tour_recommendations_user_score ON tour_recommendations(user_id, recommendation_score DESC);
CREATE INDEX idx_tour_recommendations_generated_at ON tour_recommendations(generated_at DESC);
CREATE INDEX idx_content_optimizations_type_applied ON content_optimizations(optimization_type, applied);
CREATE INDEX idx_predictive_analytics_type_date ON predictive_analytics(prediction_type, prediction_date DESC);
CREATE INDEX idx_ab_experiments_status_dates ON ab_experiments(status, start_date, end_date);
CREATE INDEX idx_ab_participants_experiment_user ON ab_participants(experiment_id, user_id);
CREATE INDEX idx_chatbot_conversations_user_status ON chatbot_conversations(user_id, status);
CREATE INDEX idx_chatbot_messages_conversation_created ON chatbot_messages(conversation_id, created_at);
CREATE INDEX idx_nlp_analysis_type_content ON nlp_analysis(analysis_type, content_type);
CREATE INDEX idx_sentiment_analysis_content_score ON sentiment_analysis(content_type, sentiment_score);
CREATE INDEX idx_content_scores_type_score ON content_scores(score_type, overall_score DESC);
CREATE INDEX idx_user_behavior_predictions_type_date ON user_behavior_predictions(prediction_type, prediction_date DESC);
CREATE INDEX idx_engagement_scores_user_level ON engagement_scores(user_id, engagement_level);
CREATE INDEX idx_tour_performance_predictions_type_date ON tour_performance_predictions(prediction_type, prediction_date DESC);
CREATE INDEX idx_content_generation_requests_user_type ON content_generation_requests(user_id, content_type);

-- AI-powered functions
CREATE OR REPLACE FUNCTION generate_tour_recommendations(user_id UUID, limit_count INTEGER DEFAULT 5)
RETURNS TABLE (
  tour_id UUID,
  tour_name VARCHAR,
  recommendation_score NUMERIC,
  recommendation_reason TEXT,
  context JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      t.id as tour_id,
      t.name as tour_name,
      tr.recommendation_score,
      tr.recommendation_reason,
      tr.context
    FROM tour_recommendations tr
    JOIN tours t ON tr.tour_id = t.id
    WHERE tr.user_id = generate_tour_recommendations.user_id
      AND tr.accepted_at IS NULL
      AND tr.dismissed_at IS NULL
    ORDER BY tr.recommendation_score DESC
    LIMIT generate_tour_recommendations.limit_count;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION optimize_content(content_id UUID, content_type VARCHAR, optimization_type VARCHAR)
RETURNS TABLE (
  optimization_id UUID,
  original_content TEXT,
  optimized_content TEXT,
  improvement_score NUMERIC,
  suggestions JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      co.id as optimization_id,
      co.original_content,
      co.optimized_content,
      co.improvement_score,
      co.suggestions
    FROM content_optimizations co
    WHERE co.content_id = optimize_content.content_id
      AND co.content_type = optimize_content.content_type
      AND co.optimization_type = optimize_content.optimization_type
      AND co.applied = false
    ORDER BY co.improvement_score DESC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION predict_user_behavior(user_id UUID, prediction_type VARCHAR, timeframe VARCHAR DEFAULT 'next_week')
RETURNS TABLE (
  prediction JSON,
  confidence_score NUMERIC,
  recommendations JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      ubp.prediction,
      ubp.confidence_score,
      jsonb_build_object('actions', jsonb_array_elements(ubp.prediction->'recommended_actions')) as recommendations
    FROM user_behavior_predictions ubp
    WHERE ubp.user_id = predict_user_behavior.user_id
      AND ubp.prediction_type = predict_user_behavior.prediction_type
      AND ubp.timeframe = predict_user_behavior.timeframe
      AND ubp.prediction_date >= NOW() - INTERVAL '7 days'
    ORDER BY ubp.confidence_score DESC
    LIMIT 1;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION calculate_engagement_score(user_id UUID)
RETURNS NUMERIC AS $$
DECLARE
    engagement_score NUMERIC := 0;
    tour_completions INTEGER := 0;
    announcement_interactions INTEGER := 0;
    session_duration NUMERIC := 0;
    last_activity TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Get tour completions
    SELECT COUNT(*) INTO tour_completions
    FROM tour_events te
    WHERE te.user_id = calculate_engagement_score.user_id
      AND te.event_type = 'tour_completed'
      AND te.timestamp >= NOW() - INTERVAL '30 days';
    
    -- Get announcement interactions
    SELECT COUNT(*) INTO announcement_interactions
    FROM announcement_events ae
    WHERE ae.user_id = calculate_engagement_score.user_id
      AND ae.event_type IN ('announcement_shown', 'announcement_clicked')
      AND ae.timestamp >= NOW() - INTERVAL '30 days';
    
    -- Get average session duration
    SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (session_end - session_start))/60), 0) INTO session_duration
    FROM user_sessions us
    WHERE us.user_id = calculate_engagement_score.user_id
      AND us.session_start >= NOW() - INTERVAL '30 days';
    
    -- Get last activity
    SELECT MAX(timestamp) INTO last_activity
    FROM user_activity ua
    WHERE ua.user_id = calculate_engagement_score.user_id;
    
    -- Calculate engagement score (0-100)
    engagement_score := 
      LEAST(100, 
        (tour_completions * 10) +           -- Max 50 points for tours
        (announcement_interactions * 5) +   -- Max 25 points for announcements
        LEAST(25, session_duration) +       -- Max 25 points for session duration
        CASE 
          WHEN last_activity >= NOW() - INTERVAL '7 days' THEN 0
          WHEN last_activity >= NOW() - INTERVAL '14 days' THEN -5
          WHEN last_activity >= NOW() - INTERVAL '30 days' THEN -10
          ELSE -20
        END
      );
    
    -- Update engagement score
    INSERT INTO engagement_scores (user_id, account_id, engagement_score, engagement_level, last_activity, trend)
    VALUES (
      calculate_engagement_score.user_id,
      (SELECT account_id FROM users WHERE id = calculate_engagement_score.user_id),
      engagement_score,
      CASE 
        WHEN engagement_score >= 80 THEN 'very_high'
        WHEN engagement_score >= 60 THEN 'high'
        WHEN engagement_score >= 40 THEN 'medium'
        ELSE 'low'
      END,
      COALESCE(last_activity, NOW()),
      'stable'
    )
    ON CONFLICT (user_id) DO UPDATE SET
      engagement_score = EXCLUDED.engagement_score,
      engagement_level = EXCLUDED.engagement_level,
      last_activity = EXCLUDED.last_activity,
      updated_at = NOW();
    
    RETURN engagement_score;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION analyze_sentiment_batch(content_ids UUID[], content_type VARCHAR)
RETURNS TABLE (
  content_id UUID,
  sentiment_score NUMERIC,
  sentiment_label VARCHAR,
  confidence NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      sa.content_id,
      sa.sentiment_score,
      sa.sentiment_label,
      sa.confidence
    FROM sentiment_analysis sa
    WHERE sa.content_id = ANY(content_ids)
      AND sa.content_type = analyze_sentiment_batch.content_type
      AND sa.analyzed_at >= NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_ab_test_results(experiment_id UUID)
RETURNS TABLE (
  variant VARCHAR,
  participants INTEGER,
  conversions INTEGER,
  conversion_rate NUMERIC,
  statistical_significance BOOLEAN,
  confidence_interval JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
      ap.variant,
      COUNT(*) as participants,
      COUNT(*) FILTER (WHERE ap.converted = true) as conversions,
      (COUNT(*) FILTER (WHERE ap.converted = true)::NUMERIC / COUNT(*)) * 100 as conversion_rate,
      false as statistical_significance, -- Simplified - would calculate actual significance
      jsonb_build_object('lower', 0, 'upper', 0) as confidence_interval
    FROM ab_participants ap
    WHERE ap.experiment_id = get_ab_test_results.experiment_id
    GROUP BY ap.variant;
END;
$$ LANGUAGE plpgsql;

-- Insert sample AI models
INSERT INTO ai_models (name, model_type, provider, model_name, configuration, enabled, accuracy_score) VALUES
(
  'Tour Recommendation Engine',
  'recommendation',
  'custom',
  'collaborative_filtering_v1',
  '{"algorithm": "collaborative_filtering", "features": ["user_behavior", "tour_completion", "time_spent"], "weights": {"completion": 0.4, "time": 0.3, "engagement": 0.3}}',
  true,
  87.5
),
(
  'Content Optimizer',
  'generation',
  'openai',
  'gpt-4',
  '{"temperature": 0.7, "max_tokens": 1000, "model": "gpt-4", "prompt_template": "Optimize this content for {goal}: {content}"}',
  true,
  92.1
),
(
  'Sentiment Analyzer',
  'sentiment',
  'google',
  'gemini-pro',
  '{"language": "en", "granularity": "document", "return_confidence": true}',
  true,
  89.3
),
(
  'Churn Predictor',
  'prediction',
  'custom',
  'random_forest_v2',
  '{"features": ["engagement_score", "last_activity", "session_frequency", "tour_completion_rate"], "threshold": 0.7}',
  true,
  85.7
);

-- Insert sample tour recommendations
INSERT INTO tour_recommendations (user_id, account_id, tour_id, recommendation_score, recommendation_reason, context)
SELECT 
  u.id,
  u.account_id,
  t.id,
  (random() * 40 + 60)::NUMERIC, -- Random score between 60-100
  CASE 
    WHEN random() < 0.3 THEN 'Based on your completed tours'
    WHEN random() < 0.6 THEN 'Popular with similar users'
    WHEN random() < 0.8 THEN 'Matches your interests'
    ELSE 'Recommended for your skill level'
  END,
  jsonb_build_object(
    'similar_users_completed', floor(random() * 100 + 50),
    'difficulty_match', random() > 0.5,
    'topic_relevance', (random() * 0.4 + 0.6)::NUMERIC
  )
FROM users u
CROSS JOIN tours t
JOIN projects p ON t.project_id = p.id
WHERE u.id IN (SELECT id FROM users LIMIT 10)
  AND t.id IN (SELECT id FROM tours LIMIT 5)
  AND p.account_id = u.account_id
LIMIT 20;

-- Create AI monitoring views
CREATE VIEW ai_model_performance AS
SELECT 
  am.name,
  am.model_type,
  am.provider,
  am.accuracy_score,
  am.last_trained,
  am.training_data_count,
  am.enabled,
  jsonb_extract_path_text(am.performance_metrics, '{avg_response_time}') as avg_response_time,
  jsonb_extract_path_text(am.performance_metrics, '{error_rate}') as error_rate
FROM ai_models am;

CREATE VIEW recommendation_effectiveness AS
SELECT 
  tr.tour_id,
  t.name as tour_name,
  COUNT(*) as total_recommendations,
  COUNT(*) FILTER (WHERE tr.accepted_at IS NOT NULL) as accepted_recommendations,
  (COUNT(*) FILTER (WHERE tr.accepted_at IS NOT NULL)::NUMERIC / COUNT(*)) * 100 as acceptance_rate,
  AVG(tr.feedback_score) as avg_feedback_score
FROM tour_recommendations tr
JOIN tours t ON tr.tour_id = t.id
GROUP BY tr.tour_id, t.name;

CREATE VIEW content_optimization_impact AS
SELECT 
  co.content_type,
  co.optimization_type,
  COUNT(*) as total_optimizations,
  COUNT(*) FILTER (WHERE co.applied = true) as applied_optimizations,
  AVG(co.improvement_score) as avg_improvement_score,
  jsonb_agg(DISTINCT co.content_id) as optimized_content_ids
FROM content_optimizations co
GROUP BY co.content_type, co.optimization_type;
