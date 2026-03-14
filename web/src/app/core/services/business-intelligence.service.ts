import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';
import { AnalyticsService } from './analytics.service';

export interface ROIMetric {
  id: string;
  account_id: string;
  metric_name: string;
  investment_amount: number;
  return_amount: number;
  roi_percentage: number;
  period_start: string;
  period_end: string;
  investment_type: 'marketing' | 'technology' | 'personnel' | 'infrastructure';
  calculation_method: 'simple' | 'annualized' | 'adjusted';
  currency: string;
  confidence_level: number;
  factors: {
    direct_revenue: number;
    cost_savings: number;
    efficiency_gains: number;
    strategic_value: number;
  };
  created_at: string;
}

export interface RevenueAttributionModel {
  id: string;
  account_id: string;
  model_name: string;
  attribution_type: 'first_touch' | 'last_touch' | 'linear' | 'time_decay' | 'position_based' | 'data_driven';
  configuration: any;
  touchpoint_weights: Record<string, number>;
  lookback_days: number;
  currency: string;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AttributionTouchpoint {
  id: string;
  user_id: string;
  touchpoint_type: 'tour' | 'announcement' | 'email' | 'social' | 'web' | 'direct';
  touchpoint_id: string;
  timestamp: string;
  value: number;
  conversion_id?: string;
  attributed_revenue?: number;
  attribution_weight?: number;
  metadata: any;
}

export interface ConversionEvent {
  id: string;
  user_id: string;
  conversion_type: 'purchase' | 'signup' | 'upgrade' | 'renewal';
  conversion_value: number;
  currency: string;
  timestamp: string;
  touchpoints: AttributionTouchpoint[];
  attribution_results: {
    model_type: string;
    attributed_revenue: Record<string, number>;
    attribution_weights: Record<string, number>;
  };
}

export interface CustomerLifetimeValue {
  id: string;
  account_id: string;
  user_id: string;
  clv_amount: number;
  predicted_clv: number;
  currency: string;
  calculation_method: 'historical' | 'predictive' | 'blended';
  calculation_date: string;
  period_months: number;
  revenue_components: {
    direct_revenue: number;
    recurring_revenue: number;
    upsell_revenue: number;
    referral_revenue: number;
  };
  cost_components: {
    acquisition_cost: number;
    service_cost: number;
    support_cost: number;
    retention_cost: number;
  };
  metrics: {
    avg_monthly_revenue: number;
    avg_purchase_value: number;
    purchase_frequency: number;
    customer_lifespan_months: number;
    profit_margin: number;
  };
  predictions: {
    churn_probability: number;
    next_purchase_probability: number;
    upsell_probability: number;
    predicted_lifespan_months: number;
  };
  created_at: string;
  updated_at: string;
}

export interface ChurnAnalysis {
  id: string;
  account_id: string;
  analysis_type: 'prediction' | 'retrospective' | 'cohort';
  analysis_period_start: string;
  analysis_period_end: string;
  total_users: number;
  churned_users: number;
  churn_rate: number;
  revenue_at_risk: number;
  currency: string;
  churn_reasons: Array<{
    reason: string;
    count: number;
    percentage: number;
    impact_level: 'high' | 'medium' | 'low';
  }>;
  risk_factors: Array<{
    factor: string;
    correlation: number;
    description: string;
    actionable: boolean;
  }>;
  predictive_model: {
    model_version: string;
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
  };
  recommendations: Array<{
    priority: 'high' | 'medium' | 'low';
    action: string;
    expected_impact: string;
    implementation_effort: 'low' | 'medium' | 'high';
  }>;
  created_at: string;
}

export interface UserChurnPrediction {
  id: string;
  account_id: string;
  user_id: string;
  churn_probability: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  prediction_date: string;
  model_version: string;
  features: {
    engagement_score: number;
    last_activity_days: number;
    purchase_frequency: number;
    support_interactions: number;
    product_usage_depth: number;
    satisfaction_score?: number;
  };
  intervention_recommendations: Array<{
    action: string;
    priority: number;
    expected_effectiveness: number;
    cost_estimate: number;
    timeline: string;
  }>;
  actual_churn_date?: string;
  prediction_accuracy?: number;
  created_at: string;
}

export interface BusinessIntelligenceDashboard {
  id: string;
  account_id: string;
  name: string;
  dashboard_type: 'executive' | 'financial' | 'operational' | 'marketing';
  kpis: Array<{
    name: string;
    value: number;
    target: number;
    trend: 'up' | 'down' | 'stable';
    period: string;
    format: 'currency' | 'percentage' | 'number' | 'time';
  }>;
  insights: Array<{
    type: 'opportunity' | 'risk' | 'trend' | 'anomaly';
    title: string;
    description: string;
    impact: 'high' | 'medium' | 'low';
    actionable: boolean;
    data_points: any;
  }>;
  created_at: string;
  updated_at: string;
}

export interface FinancialMetrics {
  id: string;
  account_id: string;
  period_start: string;
  period_end: string;
  currency: string;
  revenue: {
    total_revenue: number;
    recurring_revenue: number;
    new_revenue: number;
    expansion_revenue: number;
    churned_revenue: number;
  };
  costs: {
    total_costs: number;
    acquisition_costs: number;
    service_costs: number;
    operational_costs: number;
    support_costs: number;
  };
  profitability: {
    gross_profit: number;
    gross_margin: number;
    net_profit: number;
    net_margin: number;
    ebitda: number;
  };
  metrics: {
    customer_acquisition_cost: number;
    customer_lifetime_value: number;
    ltv_cac_ratio: number;
    payback_period_months: number;
    revenue_per_employee: number;
  };
  created_at: string;
}

export interface MarketIntelligence {
  id: string;
  account_id: string;
  analysis_date: string;
  market_segment: string;
  competitive_landscape: {
    market_size: number;
    market_share: number;
    growth_rate: number;
    competitor_count: number;
  };
  customer_insights: {
    demographic_segments: Array<{
      segment: string;
      size: number;
      growth_rate: number;
      avg_clv: number;
    }>;
    behavioral_patterns: Array<{
      pattern: string;
      frequency: number;
      conversion_impact: number;
    }>;
  };
  opportunities: Array<{
    type: 'market_expansion' | 'product_development' | 'pricing_optimization' | 'customer_retention';
    description: string;
    potential_value: number;
    confidence: number;
    time_to_market: string;
  }>;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class BusinessIntelligenceService {
  private readonly apiUrl = '/api/business-intelligence';
  private biDashboards = new BehaviorSubject<BusinessIntelligenceDashboard[]>([]);
  private roiMetrics = new BehaviorSubject<ROIMetric[]>([]);
  private clvData = new BehaviorSubject<CustomerLifetimeValue[]>([]);
  private churnPredictions = new BehaviorSubject<UserChurnPrediction[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService,
    private analyticsService: AnalyticsService
  ) {}

  // ROI Analysis
  getROIMetrics(accountId: string, periodStart?: string, periodEnd?: string): Observable<ROIMetric[]> {
    const params: any = { account_id: accountId };
    if (periodStart) params.period_start = periodStart;
    if (periodEnd) params.period_end = periodEnd;
    
    return this.http.get<ROIMetric[]>(`${this.apiUrl}/roi-metrics`, { params }).pipe(
      tap(metrics => this.roiMetrics.next(metrics)),
      catchError(this.handleError)
    );
  }

  calculateROI(investmentData: {
    investment_amount: number;
    return_amount: number;
    investment_type: string;
    period_start: string;
    period_end: string;
    factors: any;
  }): Observable<ROIMetric> {
    return this.http.post<ROIMetric>(`${this.apiUrl}/roi/calculate`, investmentData).pipe(
      tap(metric => {
        const current = this.roiMetrics.getValue();
        this.roiMetrics.next([...current, metric]);
      }),
      catchError(this.handleError)
    );
  }

  // Revenue Attribution
  getAttributionModels(accountId: string): Observable<RevenueAttributionModel[]> {
    return this.http.get<RevenueAttributionModel[]>(`${this.apiUrl}/attribution-models`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  createAttributionModel(model: Partial<RevenueAttributionModel>): Observable<RevenueAttributionModel> {
    return this.http.post<RevenueAttributionModel>(`${this.apiUrl}/attribution-models`, model).pipe(
      catchError(this.handleError)
    );
  }

  getAttributionData(accountId: string, modelType?: string, dateRange?: { start: string; end: string }): Observable<{
    conversions: ConversionEvent[];
    total_revenue: number;
    attributed_revenue: Record<string, number>;
    attribution_summary: Array<{
      touchpoint_type: string;
      attributed_revenue: number;
      attribution_percentage: number;
      conversion_count: number;
    }>;
  }> {
    const params: any = { account_id: accountId };
    if (modelType) params.model_type = modelType;
    if (dateRange) {
      params.date_range_start = dateRange.start;
      params.date_range_end = dateRange.end;
    }
    
    return this.http.get<any>(`${this.apiUrl}/attribution-data`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Customer Lifetime Value
  getCustomerLifetimeValues(accountId: string, userId?: string, calculationMethod?: string): Observable<CustomerLifetimeValue[]> {
    const params: any = { account_id: accountId };
    if (userId) params.user_id = userId;
    if (calculationMethod) params.calculation_method = calculationMethod;
    
    return this.http.get<CustomerLifetimeValue[]>(`${this.apiUrl}/customer-lifetime-value`, { params }).pipe(
      tap(clvData => this.clvData.next(clvData)),
      catchError(this.handleError)
    );
  }

  calculateCustomerLifetimeValue(userId: string, method?: string): Observable<CustomerLifetimeValue> {
    return this.http.post<CustomerLifetimeValue>(`${this.apiUrl}/customer-lifetime-value/calculate`, {
      user_id: userId,
      method: method || 'blended'
    }).pipe(
      tap(clv => {
        const current = this.clvData.getValue();
        const existing = current.findIndex(c => c.user_id === userId);
        if (existing > -1) {
          current[existing] = clv;
        } else {
          current.push(clv);
        }
        this.clvData.next([...current]);
      }),
      catchError(this.handleError)
    );
  }

  updateCLVPrediction(userId: string): Observable<CustomerLifetimeValue> {
    return this.http.post<CustomerLifetimeValue>(`${this.apiUrl}/customer-lifetime-value/${userId}/predict`, {}).pipe(
      tap(updatedClv => {
        const current = this.clvData.getValue();
        const existing = current.findIndex(c => c.user_id === userId);
        if (existing > -1) {
          current[existing] = updatedClv;
          this.clvData.next([...current]);
        }
      }),
      catchError(this.handleError)
    );
  }

  // Churn Analysis
  getChurnAnalysis(accountId: string, analysisType?: string): Observable<ChurnAnalysis[]> {
    const params: any = { account_id: accountId };
    if (analysisType) params.analysis_type = analysisType;
    
    return this.http.get<ChurnAnalysis[]>(`${this.apiUrl}/churn-analysis`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  runChurnAnalysis(accountId: string, analysisConfig: {
    analysis_type: string;
    period_start: string;
    period_end: string;
    include_predictions?: boolean;
  }): Observable<ChurnAnalysis> {
    return this.http.post<ChurnAnalysis>(`${this.apiUrl}/churn-analysis/run`, {
      account_id: accountId,
      ...analysisConfig
    }).pipe(
      catchError(this.handleError)
    );
  }

  getChurnPredictions(accountId: string, riskLevel?: string): Observable<UserChurnPrediction[]> {
    const params: any = { account_id: accountId };
    if (riskLevel) params.risk_level = riskLevel;
    
    return this.http.get<UserChurnPrediction[]>(`${this.apiUrl}/churn-predictions`, { params }).pipe(
      tap(predictions => this.churnPredictions.next(predictions)),
      catchError(this.handleError)
    );
  }

  predictUserChurn(userId: string): Observable<UserChurnPrediction> {
    return this.http.post<UserChurnPrediction>(`${this.apiUrl}/churn-predictions/predict`, {
      user_id: userId
    }).pipe(
      tap(prediction => {
        const current = this.churnPredictions.getValue();
        const existing = current.findIndex(p => p.user_id === userId);
        if (existing > -1) {
          current[existing] = prediction;
        } else {
          current.push(prediction);
        }
        this.churnPredictions.next([...current]);
      }),
      catchError(this.handleError)
    );
  }

  // Business Intelligence Dashboards
  getBIDashboards(accountId: string, dashboardType?: string): Observable<BusinessIntelligenceDashboard[]> {
    const params: any = { account_id: accountId };
    if (dashboardType) params.dashboard_type = dashboardType;
    
    return this.http.get<BusinessIntelligenceDashboard[]>(`${this.apiUrl}/dashboards`, { params }).pipe(
      tap(dashboards => this.biDashboards.next(dashboards)),
      catchError(this.handleError)
    );
  }

  generateBIDashboard(accountId: string, dashboardType: string, period?: { start: string; end: string }): Observable<BusinessIntelligenceDashboard> {
    return this.http.post<BusinessIntelligenceDashboard>(`${this.apiUrl}/dashboards/generate`, {
      account_id: accountId,
      dashboard_type: dashboardType,
      period
    }).pipe(
      tap(dashboard => {
        const current = this.biDashboards.getValue();
        current.push(dashboard);
        this.biDashboards.next([...current]);
      }),
      catchError(this.handleError)
    );
  }

  // Financial Metrics
  getFinancialMetrics(accountId: string, periodStart: string, periodEnd: string): Observable<FinancialMetrics> {
    return this.http.get<FinancialMetrics>(`${this.apiUrl}/financial-metrics`, {
      params: {
        account_id: accountId,
        period_start: periodStart,
        period_end: periodEnd
      }
    }).pipe(
      catchError(this.handleError)
    );
  }

  calculateFinancialMetrics(accountId: string, periodStart: string, periodEnd: string): Observable<FinancialMetrics> {
    return this.http.post<FinancialMetrics>(`${this.apiUrl}/financial-metrics/calculate`, {
      account_id: accountId,
      period_start: periodStart,
      period_end: periodEnd
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Market Intelligence
  getMarketIntelligence(accountId: string, marketSegment?: string): Observable<MarketIntelligence> {
    const params: any = { account_id: accountId };
    if (marketSegment) params.market_segment = marketSegment;
    
    return this.http.get<MarketIntelligence>(`${this.apiUrl}/market-intelligence`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  runMarketAnalysis(accountId: string, analysisConfig: {
    market_segment: string;
    include_competitors?: boolean;
    include_demographics?: boolean;
    include_behavioral?: boolean;
  }): Observable<MarketIntelligence> {
    return this.http.post<MarketIntelligence>(`${this.apiUrl}/market-intelligence/analyze`, {
      account_id: accountId,
      ...analysisConfig
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Advanced Analytics
  getPredictiveInsights(accountId: string): Observable<{
    revenue_forecast: Array<{
      period: string;
      predicted_revenue: number;
      confidence_interval: {
        lower: number;
        upper: number;
      };
      factors: string[];
    }>;
    growth_opportunities: Array<{
      opportunity: string;
      potential_value: number;
      confidence: number;
      timeline: string;
      required_investment: number;
    }>;
    risk_indicators: Array<{
      risk: string;
      probability: number;
      impact: 'high' | 'medium' | 'low';
      mitigation_strategy: string;
    }>;
  }> {
    return this.http.get<any>(`${this.apiUrl}/predictive-insights`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  getPerformanceBenchmarking(accountId: string, industry?: string): Observable<{
    industry_benchmarks: Array<{
      metric: string;
      industry_average: number;
      top_quartile: number;
      your_performance: number;
      percentile_rank: number;
    }>;
    competitive_positioning: {
      market_share: number;
      relative_performance: number;
      strengths: string[];
      weaknesses: string[];
    };
    improvement_opportunities: Array<{
      area: string;
      potential_improvement: number;
      effort_required: 'low' | 'medium' | 'high';
      time_to_impact: string;
    }>;
  }> {
    const params: any = { account_id: accountId };
    if (industry) params.industry = industry;
    
    return this.http.get<any>(`${this.apiUrl}/benchmarking`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Executive Summary
  getExecutiveSummary(accountId: string, period?: { start: string; end: string }): Observable<{
    key_metrics: Array<{
      name: string;
      value: number;
      change: number;
      change_type: 'positive' | 'negative' | 'neutral';
      significance: 'high' | 'medium' | 'low';
    }>;
    strategic_insights: Array<{
      category: 'growth' | 'efficiency' | 'risk' | 'opportunity';
      title: string;
      description: string;
      impact: string;
      action_items: string[];
    }>;
    financial_highlights: {
      revenue_growth: number;
      profit_margin: number;
      customer_acquisition_cost: number;
      customer_lifetime_value: number;
      ltv_cac_ratio: number;
    };
    operational_kpis: {
      customer_satisfaction: number;
      net_promoter_score: number;
      churn_rate: number;
      employee_productivity: number;
    };
    recommendations: Array<{
      priority: 'high' | 'medium' | 'low';
      recommendation: string;
      expected_outcome: string;
      timeline: string;
      resources_required: string;
    }>;
  }> {
    const params: any = { account_id: accountId };
    if (period) {
      params.period_start = period.start;
      params.period_end = period.end;
    }
    
    return this.http.get<any>(`${this.apiUrl}/executive-summary`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Streams
  getBIDashboardsStream(): Observable<BusinessIntelligenceDashboard[]> {
    return this.biDashboards.asObservable();
  }

  getROIMetricsStream(): Observable<ROIMetric[]> {
    return this.roiMetrics.asObservable();
  }

  getCLVDataStream(): Observable<CustomerLifetimeValue[]> {
    return this.clvData.asObservable();
  }

  getChurnPredictionsStream(): Observable<UserChurnPrediction[]> {
    return this.churnPredictions.asObservable();
  }

  // Utility Methods
  formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  formatPercentage(value: number, decimals: number = 2): string {
    return `${value.toFixed(decimals)}%`;
  }

  calculateGrowthRate(current: number, previous: number): number {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  }

  getTrendIndicator(current: number, previous: number, threshold: number = 0.05): 'up' | 'down' | 'stable' {
    const change = this.calculateGrowthRate(current, previous);
    if (Math.abs(change) < threshold * 100) return 'stable';
    return change > 0 ? 'up' : 'down';
  }

  getRiskLevel(probability: number): 'low' | 'medium' | 'high' | 'critical' {
    if (probability < 0.3) return 'low';
    if (probability < 0.6) return 'medium';
    if (probability < 0.8) return 'high';
    return 'critical';
  }

  getPerformanceLevel(value: number, benchmarks: { average: number; top_quartile: number }): 'below_average' | 'average' | 'above_average' | 'excellent' {
    if (value < benchmarks.average) return 'below_average';
    if (value < benchmarks.top_quartile) return 'average';
    if (value < benchmarks.top_quartile * 1.2) return 'above_average';
    return 'excellent';
  }

  private handleError(error: any): Observable<never> {
    console.error('Business Intelligence Service Error:', error);
    return throwError(() => error);
  }
}
