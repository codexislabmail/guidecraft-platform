import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';
import { AIService, ABExperiment, ABParticipant } from './ai.service';

export interface ABTestVariant {
  id: string;
  name: string;
  configuration: any;
  traffic_split: number; // Percentage of traffic
  is_control: boolean;
}

export interface ABTestMetrics {
  primary_metric: {
    name: string;
    type: 'conversion' | 'engagement' | 'revenue' | 'custom';
    description: string;
  };
  secondary_metrics: Array<{
    name: string;
    type: 'conversion' | 'engagement' | 'revenue' | 'custom';
    description: string;
  }>;
}

export interface ABTestResult {
  variant: string;
  participants: number;
  conversions: number;
  conversion_rate: number;
  conversion_value: number;
  statistical_significance: boolean;
  confidence_interval: {
    lower: number;
    upper: number;
    level: number;
  };
  p_value: number;
  effect_size: number;
  power: number;
}

export interface ABTestInsight {
  winning_variant: string;
  confidence: number;
  improvement_percentage: number;
  business_impact: {
    additional_conversions: number;
    additional_revenue: number;
    roi_estimate: number;
  };
  recommendations: string[];
  next_steps: string[];
}

export interface ABTestAutomation {
  id: string;
  name: string;
  experiment_type: string;
  trigger_conditions: any;
  test_configuration: any;
  success_criteria: any;
  auto_launch: boolean;
  auto_stop: boolean;
  notification_settings: any;
  created_at: string;
  updated_at: string;
}

export interface ABTestSegment {
  id: string;
  name: string;
  description: string;
  conditions: any;
  sample_size: number;
  exclusion_criteria: any;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class ABTestService {
  private readonly apiUrl = '/api/ab-testing';
  private currentExperiments = new BehaviorSubject<ABExperiment[]>([]);
  private testResults = new BehaviorSubject<Map<string, ABTestResult[]>>(new Map());
  private userVariants = new BehaviorSubject<Map<string, string>>(new Map());

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService,
    private aiService: AIService
  ) {
    this.loadActiveExperiments();
  }

  // A/B Test Management
  createExperiment(experiment: {
    name: string;
    description?: string;
    experiment_type: string;
    variants: ABTestVariant[];
    metrics: ABTestMetrics;
    sample_size?: number;
    confidence_level?: number;
    statistical_power?: number;
    start_date?: string;
    end_date?: string;
  }): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/experiments`, experiment).pipe(
      tap(newExperiment => {
        const current = this.currentExperiments.getValue();
        this.currentExperiments.next([...current, newExperiment]);
      }),
      catchError(this.handleError)
    );
  }

  getExperiments(accountId: string, status?: string): Observable<ABExperiment[]> {
    const params: any = { account_id: accountId };
    if (status) params.status = status;
    
    return this.http.get<ABExperiment[]>(`${this.apiUrl}/experiments`, { params }).pipe(
      tap(experiments => this.currentExperiments.next(experiments)),
      catchError(this.handleError)
    );
  }

  getExperiment(experimentId: string): Observable<ABExperiment> {
    return this.http.get<ABExperiment>(`${this.apiUrl}/experiments/${experimentId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateExperiment(experimentId: string, updates: Partial<ABExperiment>): Observable<ABExperiment> {
    return this.http.put<ABExperiment>(`${this.apiUrl}/experiments/${experimentId}`, updates).pipe(
      tap(updatedExperiment => {
        const current = this.currentExperiments.getValue();
        const index = current.findIndex(e => e.id === experimentId);
        if (index > -1) {
          current[index] = updatedExperiment;
          this.currentExperiments.next([...current]);
        }
      }),
      catchError(this.handleError)
    );
  }

  startExperiment(experimentId: string): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/experiments/${experimentId}/start`, {}).pipe(
      catchError(this.handleError)
    );
  }

  pauseExperiment(experimentId: string): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/experiments/${experimentId}/pause`, {}).pipe(
      catchError(this.handleError)
    );
  }

  stopExperiment(experimentId: string): Observable<ABExperiment> {
    return this.http.post<ABExperiment>(`${this.apiUrl}/experiments/${experimentId}/stop`, {}).pipe(
      catchError(this.handleError)
    );
  }

  deleteExperiment(experimentId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/experiments/${experimentId}`).pipe(
      tap(() => {
        const current = this.currentExperiments.getValue();
        this.currentExperiments.next(current.filter(e => e.id !== experimentId));
      }),
      catchError(this.handleError)
    );
  }

  // Participant Management
  assignUserToVariant(experimentId: string, userId: string): Observable<{
    variant: string;
    participant_id: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/experiments/${experimentId}/assign`, {
      user_id: userId
    }).pipe(
      tap(result => {
        const current = this.userVariants.getValue();
        current.set(experimentId, result.variant);
        this.userVariants.next(new Map(current));
      }),
      catchError(this.handleError)
    );
  }

  getUserVariant(experimentId: string, userId: string): Observable<string> {
    // Check cache first
    const cached = this.userVariants.getValue().get(experimentId);
    if (cached) {
      return of(cached);
    }

    return this.http.get<{ variant: string }>(`${this.apiUrl}/experiments/${experimentId}/variant/${userId}`).pipe(
      map(response => response.variant),
      tap(variant => {
        const current = this.userVariants.getValue();
        current.set(experimentId, variant);
        this.userVariants.next(new Map(current));
      }),
      catchError(this.handleError)
    );
  }

  trackConversion(experimentId: string, userId: string, conversionValue?: number): Observable<ABParticipant> {
    return this.http.post<ABParticipant>(`${this.apiUrl}/experiments/${experimentId}/convert`, {
      user_id: userId,
      conversion_value
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Results and Analysis
  getExperimentResults(experimentId: string): Observable<ABTestResult[]> {
    return this.http.get<ABTestResult[]>(`${this.apiUrl}/experiments/${experimentId}/results`).pipe(
      tap(results => {
        const current = this.testResults.getValue();
        current.set(experimentId, results);
        this.testResults.next(new Map(current));
      }),
      catchError(this.handleError)
    );
  }

  getExperimentInsights(experimentId: string): Observable<ABTestInsight> {
    return this.http.get<ABTestInsight>(`${this.apiUrl}/experiments/${experimentId}/insights`).pipe(
      catchError(this.handleError)
    );
  }

  calculateStatisticalSignificance(experimentId: string): Observable<{
    is_significant: boolean;
    p_value: number;
    confidence_level: number;
    power: number;
    effect_size: number;
    recommendation: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/experiments/${experimentId}/significance`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Automated A/B Testing
  createAutomatedTest(automation: {
    name: string;
    experiment_type: string;
    trigger_conditions: any;
    test_configuration: any;
    success_criteria: any;
    auto_launch?: boolean;
    auto_stop?: boolean;
    notification_settings?: any;
  }): Observable<ABTestAutomation> {
    return this.http.post<ABTestAutomation>(`${this.apiUrl}/automation`, automation).pipe(
      catchError(this.handleError)
    );
  }

  getAutomatedTests(accountId: string): Observable<ABTestAutomation[]> {
    return this.http.get<ABTestAutomation[]>(`${this.apiUrl}/automation`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Segmentation
  createTestSegment(segment: {
    name: string;
    description?: string;
    conditions: any;
    sample_size?: number;
    exclusion_criteria?: any;
  }): Observable<ABTestSegment> {
    return this.http.post<ABTestSegment>(`${this.apiUrl}/segments`, segment).pipe(
      catchError(this.handleError)
    );
  }

  getTestSegments(accountId: string): Observable<ABTestSegment[]> {
    return this.http.get<ABTestSegment[]>(`${this.apiUrl}/segments`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  evaluateSegment(segmentId: string): Observable<{
    eligible_users: number;
    estimated_duration: number;
    power_analysis: any;
    recommendations: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/segments/${segmentId}/evaluate`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // AI-Powered Features
  generateTestVariants(baseContent: any, experimentType: string, numVariants: number): Observable<ABTestVariant[]> {
    return this.http.post<ABTestVariant[]>(`${this.apiUrl}/ai/generate-variants`, {
      base_content: baseContent,
      experiment_type: experimentType,
      num_variants: numVariants
    }).pipe(
      catchError(this.handleError)
    );
  }

  optimizeTestConfiguration(experimentId: string): Observable<{
    recommended_variants: ABTestVariant[];
    recommended_sample_size: number;
    recommended_duration: number;
    success_probability: number;
    optimization_suggestions: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/ai/optimize/${experimentId}`, {}).pipe(
      catchError(this.handleError)
    );
  }

  predictTestOutcome(experimentId: string): Observable<{
    predicted_winner: string;
    confidence: number;
    expected_improvement: number;
    risk_factors: string[];
    recommendations: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/ai/predict/${experimentId}`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Real-time Monitoring
  getExperimentMetrics(experimentId: string): Observable<{
    participants: number;
    conversions: number;
    conversion_rate: number;
    daily_stats: Array<{
      date: string;
      participants: number;
      conversions: number;
    }>;
    variant_performance: Array<{
      variant: string;
      conversion_rate: number;
      participants: number;
    }>;
  }> {
    return this.http.get<any>(`${this.apiUrl}/experiments/${experimentId}/metrics`).pipe(
      catchError(this.handleError)
    );
  }

  getExperimentDashboard(accountId: string): Observable<{
    active_experiments: number;
    total_experiments: number;
    running_experiments: ABExperiment[];
    recent_results: Array<{
      experiment_name: string;
      status: string;
      winner?: string;
      improvement?: number;
      confidence?: number;
    }>;
    performance_summary: {
      avg_improvement: number;
      total_improvement: number;
      roi_estimate: number;
    };
  }> {
    return this.http.get<any>(`${this.apiUrl}/dashboard/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Advanced Analytics
  getCohortAnalysis(experimentId: string): Observable<{
    cohorts: Array<{
      cohort_name: string;
      variant: string;
      size: number;
      conversion_rate: number;
      retention_rate: number;
      lifetime_value: number;
    }>;
    insights: string[];
  }> {
    return this.http.get<any>(`${this.apiUrl}/experiments/${experimentId}/cohorts`).pipe(
      catchError(this.handleError)
    );
  }

  getFunnelAnalysis(experimentId: string): Observable<{
    funnel_steps: Array<{
      step_name: string;
      total_users: number;
      conversion_rate: number;
      dropoff_rate: number;
      variant_performance: Array<{
        variant: string;
        users: number;
        conversion_rate: number;
      }>;
    }>;
    bottleneck_identification: string[];
  }> {
    return this.http.get<any>(`${this.apiUrl}/experiments/${experimentId}/funnel`).pipe(
      catchError(this.handleError)
    );
  }

  // Reports and Export
  generateExperimentReport(experimentId: string, format: 'pdf' | 'excel' | 'json'): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/experiments/${experimentId}/report`, {
      params: { format },
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  exportExperimentData(experimentId: string, filters?: any): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/experiments/${experimentId}/export`, filters, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Helper Methods
  private loadActiveExperiments(): void {
    // This would typically load experiments for the current user/account
    // For now, we'll initialize with empty array
    this.currentExperiments.next([]);
  }

  // Streams
  getCurrentExperimentsStream(): Observable<ABExperiment[]> {
    return this.currentExperiments.asObservable();
  }

  getTestResultsStream(): Observable<Map<string, ABTestResult[]>> {
    return this.testResults.asObservable();
  }

  getUserVariantsStream(): Observable<Map<string, string>> {
    return this.userVariants.asObservable();
  }

  // Utility Methods
  calculateSampleSize(
    baselineConversionRate: number,
    minimumDetectableEffect: number,
    confidenceLevel: number = 95,
    power: number = 80
  ): number {
    // Simplified sample size calculation
    // In practice, this would use statistical formulas
    const zAlpha = this.getZScore(confidenceLevel);
    const zBeta = this.getZScore(power);
    
    const p1 = baselineConversionRate / 100;
    const p2 = p1 + (minimumDetectableEffect / 100);
    
    const sampleSize = Math.ceil(
      (2 * Math.pow(zAlpha + zBeta, 2) * p1 * (1 - p1)) /
      Math.pow(p2 - p1, 2)
    );
    
    return Math.max(sampleSize, 100); // Minimum 100 participants
  }

  calculateDuration(
    requiredSampleSize: number,
    dailyTraffic: number,
    trafficAllocation: number = 100
  ): number {
    const dailyParticipants = (dailyTraffic * trafficAllocation) / 100;
    return Math.ceil(requiredSampleSize / dailyParticipants);
  }

  private getZScore(confidenceLevel: number): number {
    const scores = {
      80: 1.28,
      85: 1.44,
      90: 1.645,
      95: 1.96,
      99: 2.576
    };
    return scores[confidenceLevel as keyof typeof scores] || 1.96;
  }

  formatConversionRate(rate: number): string {
    return `${rate.toFixed(2)}%`;
  }

  formatConfidenceInterval(interval: { lower: number; upper: number }): string {
    return `[${interval.lower.toFixed(2)}%, ${interval.upper.toFixed(2)}%]`;
  }

  getRecommendationLevel(confidence: number): 'high' | 'medium' | 'low' {
    if (confidence >= 95) return 'high';
    if (confidence >= 80) return 'medium';
    return 'low';
  }

  getSignificanceLevel(pValue: number): 'highly_significant' | 'significant' | 'not_significant' {
    if (pValue < 0.01) return 'highly_significant';
    if (pValue < 0.05) return 'significant';
    return 'not_significant';
  }

  // Real-time Event Tracking
  trackExperimentEvent(experimentId: string, userId: string, eventType: string, data?: any): void {
    // This would send real-time events to the analytics system
    // For now, we'll just log it
    console.log(`A/B Test Event: ${eventType} for experiment ${experimentId}`, { userId, data });
  }

  // Integration with AI Service
  generateOptimizedVariants(experimentId: string): Observable<ABTestVariant[]> {
    return this.aiService.getExperiment(experimentId).pipe(
      switchMap(experiment => {
        const baseContent = this.extractBaseContent(experiment);
        return this.generateTestVariants(baseContent, experiment.experiment_type, 3);
      })
    );
  }

  private extractBaseContent(experiment: ABExperiment): any {
    // Extract base content from experiment configuration
    // This would depend on the specific experiment type
    return {
      type: experiment.experiment_type,
      variants: experiment.variants,
      metrics: experiment.metrics
    };
  }

  private handleError(error: any): Observable<never> {
    console.error('A/B Testing Service Error:', error);
    return throwError(() => error);
  }
}
