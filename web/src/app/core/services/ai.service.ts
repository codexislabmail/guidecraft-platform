import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface AIModel {
  id: string;
  name: string;
  model_type: 'recommendation' | 'prediction' | 'classification' | 'generation' | 'sentiment' | 'nlp';
  provider: 'openai' | 'google' | 'aws' | 'custom';
  model_name: string;
  version?: string;
  configuration: any;
  api_endpoint?: string;
  enabled: boolean;
  performance_metrics: any;
  last_trained?: string;
  training_data_count?: number;
  accuracy_score?: number;
  created_at: string;
  updated_at: string;
}

export interface TourRecommendation {
  id: string;
  user_id: string;
  account_id: string;
  tour_id: string;
  recommendation_score: number;
  recommendation_reason: string;
  context: any;
  model_version: string;
  generated_at: string;
  accepted_at?: string;
  dismissed_at?: string;
  feedback_score?: number;
}

export interface ContentOptimization {
  id: string;
  content_type: 'tour_step' | 'announcement' | 'email';
  content_id: string;
  original_content: string;
  optimized_content: string;
  optimization_type: string;
  improvement_score: number;
  suggestions: any;
  applied: boolean;
  applied_at?: string;
  created_by: string;
  created_at: string;
}

export interface PredictiveAnalytics {
  id: string;
  account_id: string;
  prediction_type: string;
  target_user_id?: string;
  prediction_value: number;
  confidence_score: number;
  prediction_date: string;
  actual_outcome?: number;
  outcome_date?: string;
  model_version: string;
  features: any;
  created_at: string;
}

export interface ABExperiment {
  id: string;
  name: string;
  description?: string;
  account_id: string;
  experiment_type: 'tour_content' | 'announcement_timing' | 'ui_variant';
  status: 'draft' | 'running' | 'completed' | 'paused';
  start_date: string;
  end_date?: string;
  sample_size: number;
  confidence_level: number;
  statistical_power: number;
  variants: any[];
  metrics: any;
  results?: any;
  winner_variant?: string;
  significance_test?: any;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ABParticipant {
  id: string;
  experiment_id: string;
  user_id: string;
  variant: string;
  assigned_at: string;
  converted: boolean;
  conversion_value?: number;
  conversion_at?: string;
}

export interface ChatbotConversation {
  id: string;
  user_id: string;
  account_id: string;
  session_id: string;
  conversation_type: 'support' | 'onboarding' | 'guidance' | 'feedback';
  status: 'active' | 'completed' | 'transferred';
  started_at: string;
  ended_at?: string;
  satisfaction_score?: number;
  resolved: boolean;
  metadata: any;
}

export interface ChatbotMessage {
  id: string;
  conversation_id: string;
  sender_type: 'user' | 'bot' | 'agent';
  message_text: string;
  message_type: 'text' | 'image' | 'button' | 'form';
  intent?: string;
  confidence_score?: number;
  response_time_ms?: number;
  metadata: any;
  created_at: string;
}

export interface SentimentAnalysis {
  id: string;
  content_id: string;
  content_type: string;
  user_id?: string;
  sentiment_score: number; // -1 to 1
  sentiment_label: 'positive' | 'negative' | 'neutral';
  confidence: number;
  emotions: any;
  keywords: any;
  model_version: string;
  analyzed_at: string;
}

export interface ContentScore {
  id: string;
  content_type: string;
  content_id: string;
  score_type: 'engagement' | 'clarity' | 'effectiveness' | 'seo';
  overall_score: number;
  sub_scores: any;
  factors: any;
  recommendations: any;
  last_updated: string;
}

export interface EngagementScore {
  id: string;
  user_id: string;
  account_id: string;
  engagement_score: number;
  engagement_level: 'low' | 'medium' | 'high' | 'very_high';
  factors: any;
  last_activity: string;
  trend: 'increasing' | 'decreasing' | 'stable';
  predictions: any;
}

export interface TourPerformancePrediction {
  id: string;
  tour_id: string;
  account_id: string;
  prediction_type: string;
  prediction_value: number;
  confidence_score: number;
  target_audience: any;
  recommendations: any;
  model_version: string;
  prediction_date: string;
  actual_performance?: number;
  actual_date?: string;
}

export interface ContentGenerationRequest {
  id: string;
  user_id: string;
  account_id: string;
  content_type: string;
  generation_type: string;
  input_data: any;
  generated_content?: string;
  prompt_used?: string;
  model_version?: string;
  tokens_used?: number;
  processing_time_ms?: number;
  quality_score?: number;
  accepted: boolean;
  feedback?: string;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class AIService {
  private readonly apiUrl = '/api/ai';
  private recommendations = new BehaviorSubject<TourRecommendation[]>([]);
  private currentConversation = new BehaviorSubject<ChatbotConversation | null>(null);
  private conversationMessages = new BehaviorSubject<ChatbotMessage[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // AI Model Management
  getAIModels(modelType?: string): Observable<AIModel[]> {
    const params: any = {};
    if (modelType) params.model_type = modelType;
    
    return this.http.get<AIModel[]>(`${this.apiUrl}/models`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getAIModel(id: string): Observable<AIModel> {
    return this.http.get<AIModel>(`${this.apiUrl}/models/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  createAIModel(model: Partial<AIModel>): Observable<AIModel> {
    return this.http.post<AIModel>(`${this.apiUrl}/models`, model).pipe(
      catchError(this.handleError)
    );
  }

  updateAIModel(id: string, model: Partial<AIModel>): Observable<AIModel> {
    return this.http.put<AIModel>(`${this.apiUrl}/models/${id}`, model).pipe(
      catchError(this.handleError)
    );
  }

  // Tour Recommendations
  getTourRecommendations(userId: string, limit?: number): Observable<TourRecommendation[]> {
    const params: any = { user_id: userId };
    if (limit) params.limit = limit;
    
    return this.http.get<TourRecommendation[]>(`${this.apiUrl}/recommendations/tours`, { params }).pipe(
      tap(recommendations => this.recommendations.next(recommendations)),
      catchError(this.handleError)
    );
  }

  generateTourRecommendations(userId: string, context?: any): Observable<TourRecommendation[]> {
    return this.http.post<TourRecommendation[]>(`${this.apiUrl}/recommendations/tours/generate`, {
      user_id: userId,
      context
    }).pipe(
      tap(recommendations => this.recommendations.next(recommendations)),
      catchError(this.handleError)
    );
  }

  acceptRecommendation(recommendationId: string, feedbackScore?: number): Observable<TourRecommendation> {
    return this.http.post<TourRecommendation>(`${this.apiUrl}/recommendations/${recommendationId}/accept`, {
      feedback_score
    }).pipe(
      catchError(this.handleError)
    );
  }

  dismissRecommendation(recommendationId: string): Observable<TourRecommendation> {
    return this.http.post<TourRecommendation>(`${this.apiUrl}/recommendations/${recommendationId}/dismiss`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Content Optimization
  optimizeContent(contentId: string, contentType: string, optimizationType: string): Observable<ContentOptimization[]> {
    return this.http.post<ContentOptimization[]>(`${this.apiUrl}/content/optimize`, {
      content_id: contentId,
      content_type: contentType,
      optimization_type: optimizationType
    }).pipe(
      catchError(this.handleError)
    );
  }

  applyOptimization(optimizationId: string): Observable<ContentOptimization> {
    return this.http.post<ContentOptimization>(`${this.apiUrl}/content/optimizations/${optimizationId}/apply`, {}).pipe(
      catchError(this.handleError)
    );
  }

  getContentOptimizations(contentId: string, contentType: string): Observable<ContentOptimization[]> {
    return this.http.get<ContentOptimization[]>(`${this.apiUrl}/content/optimizations`, {
      params: { content_id: contentId, content_type: contentType }
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Predictive Analytics
  getPredictiveAnalytics(accountId: string, predictionType?: string): Observable<PredictiveAnalytics[]> {
    const params: any = { account_id: accountId };
    if (predictionType) params.prediction_type = predictionType;
    
    return this.http.get<PredictiveAnalytics[]>(`${this.apiUrl}/analytics/predictive`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  generatePrediction(accountId: string, predictionType: string, targetUserId?: string): Observable<PredictiveAnalytics> {
    return this.http.post<PredictiveAnalytics>(`${this.apiUrl}/analytics/predict`, {
      account_id: accountId,
      prediction_type: predictionType,
      target_user_id: targetUserId
    }).pipe(
      catchError(this.handleError)
    );
  }

  // A/B Testing
  getABExperiments(accountId: string, status?: string): Observable<ABExperiment[]> {
    const params: any = { account_id: accountId };
    if (status) params.status = status;
    
    return this.http.get<ABExperiment[]>(`${this.apiUrl}/ab/experiments`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createABExperiment(experiment: Partial<ABExperiment>): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/ab/experiments`, experiment).pipe(
      catchError(this.handleError)
    );
  }

  startExperiment(experimentId: string): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/ab/experiments/${experimentId}/start`, {}).pipe(
      catchError(this.handleError)
    );
  }

  pauseExperiment(experimentId: string): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/ab/experiments/${experimentId}/pause`, {}).pipe(
      catchError(this.handleError)
    );
  }

  completeExperiment(experimentId: string): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/ab/experiments/${experimentId}/complete`, {}).pipe(
      catchError(this.handleError)
    );
  }

  getExperimentResults(experimentId: string): Observable<{
    variant: string;
    participants: number;
    conversions: number;
    conversion_rate: number;
    statistical_significance: boolean;
    confidence_interval: any;
  }[]> {
    return this.http.get<any[]>(`${this.apiUrl}/ab/experiments/${experimentId}/results`).pipe(
      catchError(this.handleError)
    );
  }

  // Chatbot Integration
  createChatbotConversation(userId: string, accountId: string, conversationType: string): Observable<ChatbotConversation> {
    return this.http.post<ChatbotConversation>(`${this.apiUrl}/chatbot/conversations`, {
      user_id: userId,
      account_id: accountId,
      conversation_type: conversationType
    }).pipe(
      tap(conversation => this.currentConversation.next(conversation)),
      catchError(this.handleError)
    );
  }

  sendMessage(conversationId: string, message: string, messageType: string = 'text'): Observable<ChatbotMessage> {
    return this.http.post<ChatbotMessage>(`${this.apiUrl}/chatbot/conversations/${conversationId}/messages`, {
      message_text: message,
      message_type: messageType,
      sender_type: 'user'
    }).pipe(
      tap(newMessage => {
        const current = this.conversationMessages.getValue();
        this.conversationMessages.next([...current, newMessage]);
      }),
      catchError(this.handleError)
    );
  }

  getChatbotConversation(conversationId: string): Observable<ChatbotConversation> {
    return this.http.get<ChatbotConversation>(`${this.apiUrl}/chatbot/conversations/${conversationId}`).pipe(
      tap(conversation => this.currentConversation.next(conversation)),
      catchError(this.handleError)
    );
  }

  getChatbotMessages(conversationId: string): Observable<ChatbotMessage[]> {
    return this.http.get<ChatbotMessage[]>(`${this.apiUrl}/chatbot/conversations/${conversationId}/messages`).pipe(
      tap(messages => this.conversationMessages.next(messages)),
      catchError(this.handleError)
    );
  }

  rateConversation(conversationId: string, satisfactionScore: number): Observable<ChatbotConversation> {
    return this.http.post<ChatbotConversation>(`${this.apiUrl}/chatbot/conversations/${conversationId}/rate`, {
      satisfaction_score
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Natural Language Processing
  analyzeText(text: string, analysisType: string, contentType: string): Observable<{
    sentiment_score: number;
    sentiment_label: string;
    confidence: number;
    keywords: string[];
    entities: any[];
    summary?: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/nlp/analyze`, {
      text,
      analysis_type,
      content_type
    }).pipe(
      catchError(this.handleError)
    );
  }

  extractEntities(text: string): Observable<{
    entities: Array<{
      text: string;
      type: string;
      confidence: number;
      start: number;
      end: number;
    }>;
  }> {
    return this.http.post<any>(`${this.apiUrl}/nlp/entities`, { text }).pipe(
      catchError(this.handleError)
    );
  }

  summarizeText(text: string, maxLength?: number): Observable<{
    summary: string;
    compression_ratio: number;
    key_points: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/nlp/summarize`, {
      text,
      max_length: maxLength
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Sentiment Analysis
  analyzeSentiment(contentId: string, contentType: string): Observable<SentimentAnalysis> {
    return this.http.post<SentimentAnalysis>(`${this.apiUrl}/sentiment/analyze`, {
      content_id: contentId,
      content_type: contentType
    }).pipe(
      catchError(this.handleError)
    );
  }

  batchSentimentAnalysis(contentIds: string[], contentType: string): Observable<SentimentAnalysis[]> {
    return this.http.post<SentimentAnalysis[]>(`${this.apiUrl}/sentiment/batch`, {
      content_ids: contentIds,
      content_type: contentType
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Content Scoring
  scoreContent(contentId: string, contentType: string, scoreType: string): Observable<ContentScore> {
    return this.http.post<ContentScore>(`${this.apiUrl}/content/score`, {
      content_id: contentId,
      content_type: contentType,
      score_type: scoreType
    }).pipe(
      catchError(this.handleError)
    );
  }

  getContentScores(contentId: string): Observable<ContentScore[]> {
    return this.http.get<ContentScore[]>(`${this.apiUrl}/content/scores`, {
      params: { content_id }
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Engagement Scoring
  calculateEngagementScore(userId: string): Observable<EngagementScore> {
    return this.http.post<EngagementScore>(`${this.apiUrl}/engagement/calculate`, {
      user_id: userId
    }).pipe(
      catchError(this.handleError)
    );
  }

  getEngagementScore(userId: string): Observable<EngagementScore> {
    return this.http.get<EngagementScore>(`${this.apiUrl}/engagement/${userId}`).pipe(
      catchError(this.handleError)
    );
  }

  getEngagementTrends(accountId: string, period?: 'week' | 'month' | 'quarter'): Observable<{
    date: string;
    avg_score: number;
    user_count: number;
  }[]> {
    const params: any = { account_id: accountId };
    if (period) params.period = period;
    
    return this.http.get<any[]>(`${this.apiUrl}/engagement/trends`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Tour Performance Prediction
  predictTourPerformance(tourId: string, accountId: string, predictionType: string): Observable<TourPerformancePrediction> {
    return this.http.post<TourPerformancePrediction>(`${this.apiUrl}/tours/predict-performance`, {
      tour_id: tourId,
      account_id: accountId,
      prediction_type: predictionType
    }).pipe(
      catchError(this.handleError)
    );
  }

  getTourPerformancePredictions(tourId: string): Observable<TourPerformancePrediction[]> {
    return this.http.get<TourPerformancePrediction[]>(`${this.apiUrl}/tours/${tourId}/predictions`).pipe(
      catchError(this.handleError)
    );
  }

  // Content Generation
  generateContent(request: {
    content_type: string;
    generation_type: string;
    input_data: any;
    prompt?: string;
    model_version?: string;
  }): Observable<ContentGenerationRequest> {
    return this.http.post<ContentGenerationRequest>(`${this.apiUrl}/content/generate`, request).pipe(
      catchError(this.handleError)
    );
  }

  optimizeExistingContent(contentId: string, contentType: string, goal: string): Observable<ContentGenerationRequest> {
    return this.http.post<ContentGenerationRequest>(`${this.apiUrl}/content/optimize-existing`, {
      content_id: contentId,
      content_type: contentType,
      goal
    }).pipe(
      catchError(this.handleError)
    );
  }

  translateContent(content: string, targetLanguage: string): Observable<{
    translated_content: string;
    confidence: number;
    detected_language: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/content/translate`, {
      content,
      target_language: targetLanguage
    }).pipe(
      catchError(this.handleError)
    );
  }

  // AI Insights and Analytics
  getAIInsights(accountId: string): Observable<{
    model_performance: Array<{
      model_name: string;
      accuracy: number;
      usage_count: number;
      avg_response_time: number;
    }>;
    recommendation_effectiveness: {
      acceptance_rate: number;
      avg_feedback_score: number;
      top_performing_tours: Array<{
        tour_id: string;
        tour_name: string;
        acceptance_rate: number;
      }>;
    };
    content_optimization_impact: {
      total_optimizations: number;
      applied_optimizations: number;
      avg_improvement_score: number;
    };
    predictive_accuracy: {
      churn_prediction_accuracy: number;
      engagement_prediction_accuracy: number;
      conversion_prediction_accuracy: number;
    };
  }> {
    return this.http.get<any>(`${this.apiUrl}/insights/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  // AI Health Monitoring
  getAIHealthStatus(): Observable<{
    overall_status: 'healthy' | 'degraded' | 'unhealthy';
    models_status: Array<{
      model_name: string;
      status: string;
      last_check: string;
      response_time: number;
      error_rate: number;
    }>;
    api_limits: {
      requests_per_minute: number;
      requests_used: number;
      tokens_used: number;
      tokens_limit: number;
    };
  }> {
    return this.http.get<any>(`${this.apiUrl}/health`).pipe(
      catchError(this.handleError)
    );
  }

  // Streams
  getRecommendationsStream(): Observable<TourRecommendation[]> {
    return this.recommendations.asObservable();
  }

  getCurrentConversationStream(): Observable<ChatbotConversation | null> {
    return this.currentConversation.asObservable();
  }

  getConversationMessagesStream(): Observable<ChatbotMessage[]> {
    return this.conversationMessages.asObservable();
  }

  // Helper Methods
  private handleError(error: any): Observable<never> {
    console.error('AI Service Error:', error);
    return throwError(() => error);
  }
}
