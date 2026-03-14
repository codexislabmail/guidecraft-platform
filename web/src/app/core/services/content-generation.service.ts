import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface ContentGenerationRequest {
  id: string;
  user_id: string;
  account_id: string;
  content_type: 'tour_step' | 'announcement' | 'email' | 'social' | 'blog' | 'documentation';
  generation_type: 'create' | 'optimize' | 'translate' | 'summarize' | 'expand';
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

export interface ContentTemplate {
  id: string;
  name: string;
  description: string;
  content_type: string;
  template_content: string;
  variables: Array<{
    name: string;
    type: string;
    description: string;
    required: boolean;
    default_value?: string;
  }>;
  style_guide: any;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ContentOptimization {
  id: string;
  content_type: string;
  content_id: string;
  original_content: string;
  optimized_content: string;
  optimization_goals: Array<{
    goal: string;
    score: number;
    improvement: number;
  }>;
  suggestions: Array<{
    type: string;
    description: string;
    impact: 'high' | 'medium' | 'low';
    applied: boolean;
  }>;
  quality_metrics: {
    readability: number;
    clarity: number;
    engagement: number;
    seo_score: number;
  };
  model_version: string;
  created_at: string;
}

export interface ContentAnalytics {
  content_id: string;
  content_type: string;
  performance_metrics: {
    views: number;
    engagement_rate: number;
    conversion_rate: number;
    time_to_engagement: number;
    bounce_rate: number;
  };
  user_feedback: {
    ratings: number[];
    average_rating: number;
    comments: string[];
    sentiment_score: number;
  };
  ai_insights: {
    quality_score: number;
    predicted_performance: number;
    improvement_opportunities: string[];
  };
  generated_at: string;
}

export interface ContentPersonalization {
  id: string;
  user_id: string;
  content_id: string;
  personalization_factors: any;
  personalized_content: string;
  personalization_score: number;
  effectiveness_metrics: any;
  created_at: string;
}

export interface ContentTranslation {
  id: string;
  source_content_id: string;
  source_language: string;
  target_language: string;
  translated_content: string;
  translation_quality: number;
  confidence_score: number;
  reviewed: boolean;
  reviewer_notes?: string;
  model_version: string;
  created_at: string;
}

export interface ContentSummary {
  id: string;
  source_content_id: string;
  original_length: number;
  summary_length: number;
  compression_ratio: number;
  summary_content: string;
  key_points: string[];
  quality_score: number;
  model_version: string;
  created_at: string;
}

export interface ContentVariation {
  id: string;
  original_content_id: string;
  variation_type: 'tone' | 'length' | 'complexity' | 'audience';
  variation_parameters: any;
  generated_variation: string;
  similarity_score: number;
  quality_score: number;
  created_at: string;
}

export interface ContentRecommendation {
  id: string;
  user_id: string;
  content_type: string;
  recommendation_type: 'improvement' | 'expansion' | 'personalization' | 'translation';
  recommended_content: string;
  confidence_score: number;
  reasoning: string;
  applied: boolean;
  created_at: string;
}

export interface ContentGenerationConfig {
  model_preferences: {
    primary_model: string;
    fallback_models: string[];
    temperature: number;
    max_tokens: number;
  };
  style_preferences: {
    tone: 'formal' | 'casual' | 'professional' | 'friendly';
    complexity: 'simple' | 'moderate' | 'complex';
    length: 'short' | 'medium' | 'long';
  };
  quality_thresholds: {
    minimum_quality_score: number;
    minimum_readability: number;
    minimum_engagement_prediction: number;
  };
  integration_settings: {
    auto_translate: boolean;
    auto_optimize: boolean;
    auto_personalize: boolean;
    auto_a_b_test: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ContentGenerationService {
  private readonly apiUrl = '/api/content-generation';
  private generationRequests = new BehaviorSubject<ContentGenerationRequest[]>([]);
  private currentConfig = new BehaviorSubject<ContentGenerationConfig | null>(null);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {
    this.loadConfiguration();
  }

  // Content Generation
  generateContent(request: {
    content_type: string;
    generation_type: string;
    input_data: any;
    prompt?: string;
    style_preferences?: any;
    quality_requirements?: any;
  }): Observable<ContentGenerationRequest> {
    return this.http.post<ContentGenerationRequest>(`${this.apiUrl}/generate`, request).pipe(
      tap(newRequest => {
        const current = this.generationRequests.getValue();
        this.generationRequests.next([...current, newRequest]);
      }),
      catchError(this.handleError)
    );
  }

  optimizeContent(content: string, contentType: string, optimizationGoals: string[]): Observable<ContentOptimization> {
    return this.http.post<ContentOptimization>(`${this.apiUrl}/optimize`, {
      content,
      content_type: contentType,
      optimization_goals
    }).pipe(
      catchError(this.handleError)
    );
  }

  expandContent(content: string, expansionType: string, targetLength?: number): Observable<ContentGenerationRequest> {
    return this.http.post<ContentGenerationRequest>(`${this.apiUrl}/expand`, {
      content,
      expansion_type: expansionType,
      target_length: targetLength
    }).pipe(
      catchError(this.handleError)
    );
  }

  summarizeContent(content: string, summaryLength?: number, keyPointsCount?: number): Observable<ContentSummary> {
    return this.http.post<ContentSummary>(`${this.apiUrl}/summarize`, {
      content,
      summary_length: summaryLength,
      key_points_count: keyPointsCount
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Content Variations
  generateVariations(contentId: string, variationType: string, parameters: any): Observable<ContentVariation[]> {
    return this.http.post<ContentVariation[]>(`${this.apiUrl}/variations`, {
      content_id: contentId,
      variation_type: variationType,
      parameters
    }).pipe(
      catchError(this.handleError)
    );
  }

  compareVariations(variationIds: string[]): Observable<{
    comparison_id: string;
    variations: Array<{
      id: string;
      content: string;
      quality_score: number;
      predicted_performance: number;
      strengths: string[];
      weaknesses: string[];
    }>;
    recommendation: string;
    confidence: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/variations/compare`, { variation_ids: variationIds }).pipe(
      catchError(this.handleError)
    );
  }

  // Translation
  translateContent(content: string, targetLanguage: string, sourceLanguage?: string): Observable<ContentTranslation> {
    return this.http.post<ContentTranslation>(`${this.apiUrl}/translate`, {
      content,
      target_language: targetLanguage,
      source_language: sourceLanguage
    }).pipe(
      catchError(this.handleError)
    );
  }

  batchTranslate(contents: Array<{
    content: string;
    content_id: string;
  }>, targetLanguage: string): Observable<ContentTranslation[]> {
    return this.http.post<ContentTranslation[]>(`${this.apiUrl}/translate/batch`, {
      contents,
      target_language: targetLanguage
    }).pipe(
      catchError(this.handleError)
    );
  }

  getSupportedLanguages(): Observable<Array<{
    code: string;
    name: string;
    native_name: string;
    supported: boolean;
    quality_score: number;
  }>> {
    return this.http.get<any[]>(`${this.apiUrl}/languages/supported`).pipe(
      catchError(this.handleError)
    );
  }

  // Personalization
  personalizeContent(content: string, userId: string, personalizationFactors: any): Observable<ContentPersonalization> {
    return this.http.post<ContentPersonalization>(`${this.apiUrl}/personalize`, {
      content,
      user_id: userId,
      personalization_factors: personalizationFactors
    }).pipe(
      catchError(this.handleError)
    );
  }

  generatePersonalizedVariations(contentId: string, userSegments: string[]): Observable<ContentPersonalization[]> {
    return this.http.post<ContentPersonalization[]>(`${this.apiUrl}/personalize/variations`, {
      content_id: contentId,
      user_segments: userSegments
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Templates
  getTemplates(contentType?: string): Observable<ContentTemplate[]> {
    const params: any = {};
    if (contentType) params.content_type = contentType;
    
    return this.http.get<ContentTemplate[]>(`${this.apiUrl}/templates`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createTemplate(template: Partial<ContentTemplate>): Observable<ContentTemplate> {
    return this.http.post<ContentTemplate>(`${this.apiUrl}/templates`, template).pipe(
      catchError(this.handleError)
    );
  }

  generateFromTemplate(templateId: string, variables: Record<string, any>): Observable<ContentGenerationRequest> {
    return this.http.post<ContentGenerationRequest>(`${this.apiUrl}/templates/${templateId}/generate`, {
      variables
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Content Quality Analysis
  analyzeContentQuality(content: string, contentType: string): Observable<{
    overall_score: number;
    readability_score: number;
    clarity_score: number;
    engagement_prediction: number;
    seo_score: number;
    tone_analysis: {
      primary_tone: string;
      confidence: number;
      secondary_tones: Array<{
        tone: string;
        confidence: number;
      }>;
    };
    suggestions: Array<{
      type: string;
      description: string;
      impact: 'high' | 'medium' | 'low';
      example?: string;
    }>;
  }> {
    return this.http.post<any>(`${this.apiUrl}/analyze/quality`, {
      content,
      content_type: contentType
    }).pipe(
      catchError(this.handleError)
    );
  }

  benchmarkContent(content: string, contentType: string, industry?: string): Observable<{
    content_score: number;
    industry_average: number;
    percentile_rank: number;
    top_performers: Array<{
      content_id: string;
      score: number;
      characteristics: string[];
    }>;
    improvement_opportunities: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/analyze/benchmark`, {
      content,
      content_type: contentType,
      industry
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Content Recommendations
  getRecommendations(userId: string, contentType?: string): Observable<ContentRecommendation[]> {
    const params: any = { user_id: userId };
    if (contentType) params.content_type = contentType;
    
    return this.http.get<ContentRecommendation[]>(`${this.apiUrl}/recommendations`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  generateContentRecommendations(contentId: string, recommendationTypes: string[]): Observable<ContentRecommendation[]> {
    return this.http.post<ContentRecommendation[]>(`${this.apiUrl}/recommendations/generate`, {
      content_id: contentId,
      recommendation_types: recommendationTypes
    }).pipe(
      catchError(this.handleError)
    );
  }

  applyRecommendation(recommendationId: string): Observable<ContentRecommendation> {
    return this.http.post<ContentRecommendation>(`${this.apiUrl}/recommendations/${recommendationId}/apply`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Analytics and Performance
  getContentAnalytics(contentId: string, period?: 'day' | 'week' | 'month'): Observable<ContentAnalytics> {
    const params: any = {};
    if (period) params.period = period;
    
    return this.http.get<ContentAnalytics>(`${this.apiUrl}/analytics/${contentId}`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getGenerationAnalytics(accountId: string, period?: 'week' | 'month' | 'quarter'): Observable<{
    total_generations: number;
    average_quality_score: number;
    most_used_content_types: Array<{
      type: string;
      count: number;
      percentage: number;
    }>;
    generation_trends: Array<{
      date: string;
      generations: number;
      avg_quality: number;
    }>;
    top_performing_content: Array<{
      content_id: string;
      performance_score: number;
      engagement_rate: number;
    }>;
    cost_analysis: {
      total_tokens_used: number;
      total_cost: number;
      cost_per_generation: number;
    };
  }> {
    const params: any = { account_id: accountId };
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/analytics/generations`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Configuration Management
  getConfiguration(accountId: string): Observable<ContentGenerationConfig> {
    return this.http.get<ContentGenerationConfig>(`${this.apiUrl}/configuration/${accountId}`).pipe(
      tap(config => this.currentConfig.next(config)),
      catchError(this.handleError)
    );
  }

  updateConfiguration(accountId: string, config: Partial<ContentGenerationConfig>): Observable<ContentGenerationConfig> {
    return this.http.put<ContentGenerationConfig>(`${this.apiUrl}/configuration/${accountId}`, config).pipe(
      tap(updatedConfig => this.currentConfig.next(updatedConfig)),
      catchError(this.handleError)
    );
  }

  // Workflow Automation
  createWorkflow(workflow: {
    name: string;
    description: string;
    triggers: any;
    steps: Array<{
      type: string;
      parameters: any;
      conditions?: any;
    }>;
    enabled: boolean;
  }): Observable<{
    workflow_id: string;
    status: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/workflows`, workflow).pipe(
      catchError(this.handleError)
    );
  }

  executeWorkflow(workflowId: string, context: any): Observable<{
    execution_id: string;
    status: string;
    results: any;
  }> {
    return this.http.post<any>(`${this.apiUrl}/workflows/${workflowId}/execute`, { context }).pipe(
      catchError(this.handleError)
    );
  }

  // Content Management Integration
  syncWithContentManagement(contentId: string, generatedContent: string): Observable<{
    sync_id: string;
    status: string;
    content_url?: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/sync/content-management`, {
      content_id,
      generated_content
    }).pipe(
      catchError(this.handleError)
    );
  }

  // A/B Testing Integration
  createABTestVariants(contentId: string, numVariants: number, variationGoals: string[]): Observable<{
    test_id: string;
    variants: Array<{
      id: string;
      content: string;
      type: string;
    }>;
  }> {
    return this.http.post<any>(`${this.apiUrl}/ab-test/create`, {
      content_id: contentId,
      num_variants: numVariants,
      variation_goals: variationGoals
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Utility Methods
  estimateTokens(content: string): Observable<{
    token_count: number;
    estimated_cost: number;
    processing_time_estimate: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/estimate/tokens`, { content }).pipe(
      catchError(this.handleError)
    );
  }

  validateContent(content: string, contentType: string): Observable<{
    is_valid: boolean;
    validation_errors: Array<{
      type: string;
      message: string;
      severity: 'error' | 'warning' | 'info';
    }>;
    suggestions: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/validate/content`, {
      content,
      content_type: contentType
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Helper Methods
  private loadConfiguration(): void {
    // Load configuration for current account
    this.getConfiguration('default').subscribe({
      next: (config) => this.currentConfig.next(config),
      error: () => {
        // Use default configuration if none exists
        this.currentConfig.next(this.getDefaultConfiguration());
      }
    });
  }

  private getDefaultConfiguration(): ContentGenerationConfig {
    return {
      model_preferences: {
        primary_model: 'gpt-4',
        fallback_models: ['gpt-3.5-turbo'],
        temperature: 0.7,
        max_tokens: 1000
      },
      style_preferences: {
        tone: 'professional',
        complexity: 'moderate',
        length: 'medium'
      },
      quality_thresholds: {
        minimum_quality_score: 70,
        minimum_readability: 60,
        minimum_engagement_prediction: 65
      },
      integration_settings: {
        auto_translate: false,
        auto_optimize: true,
        auto_personalize: false,
        auto_a_b_test: false
      }
    };
  }

  // Streams
  getGenerationRequestsStream(): Observable<ContentGenerationRequest[]> {
    return this.generationRequests.asObservable();
  }

  getConfigurationStream(): Observable<ContentGenerationConfig | null> {
    return this.currentConfig.asObservable();
  }

  // Utility Functions
  formatQualityScore(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 90) return 'excellent';
    if (score >= 75) return 'good';
    if (score >= 60) return 'fair';
    return 'poor';
  }

  calculateReadabilityScore(content: string): number {
    // Simplified readability calculation
    const words = content.split(/\s+/).length;
    const sentences = content.split(/[.!?]+/).length;
    const avgWordsPerSentence = words / sentences;
    
    // Flesch Reading Ease (simplified)
    const score = Math.max(0, Math.min(100, 206.835 - (1.015 * avgWordsPerSentence)));
    return Math.round(score);
  }

  estimateReadingTime(content: string): string {
    const wordsPerMinute = 200; // Average reading speed
    const words = content.split(/\s+/).length;
    const minutes = Math.ceil(words / wordsPerMinute);
    
    if (minutes < 1) return 'Less than 1 minute';
    if (minutes === 1) return '1 minute';
    return `${minutes} minutes`;
  }

  private handleError(error: any): Observable<never> {
    console.error('Content Generation Service Error:', error);
    return throwError(() => error);
  }
}
