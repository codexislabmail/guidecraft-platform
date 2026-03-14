import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface AnalyticsDashboard {
  id: string;
  account_id: string;
  name: string;
  description?: string;
  dashboard_type: 'real_time' | 'executive' | 'team' | 'custom';
  layout: any;
  widgets: any[];
  filters: any;
  refresh_interval: number;
  is_public: boolean;
  is_template: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface DashboardWidget {
  id: string;
  dashboard_id: string;
  widget_type: 'chart' | 'metric' | 'table' | 'heatmap' | 'funnel' | 'cohort';
  title: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  configuration: any;
  data_source: any;
  refresh_interval?: number;
  is_visible: boolean;
  created_at: string;
}

export interface CustomReport {
  id: string;
  account_id: string;
  name: string;
  description?: string;
  report_type: 'scheduled' | 'on_demand' | 'executive';
  query_config: any;
  visualization_config: any;
  schedule_config?: any;
  export_formats: string[];
  recipients: string[];
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ReportExecution {
  id: string;
  report_id: string;
  execution_type: 'scheduled' | 'manual';
  status: 'running' | 'completed' | 'failed';
  started_at: string;
  completed_at?: string;
  execution_time_ms?: number;
  row_count?: number;
  file_path?: string;
  file_size_bytes?: number;
  error_message?: string;
  created_at: string;
}

export interface TeamPerformanceMetric {
  id: string;
  account_id: string;
  team_id?: string;
  team_name: string;
  metric_type: string;
  metric_value: number;
  metric_unit: string;
  period_start: string;
  period_end: string;
  comparison_period_value?: number;
  comparison_period_percentage_change?: number;
  target_value?: number;
  target_achievement_percentage?: number;
  metadata: any;
  created_at: string;
}

export interface HeatmapData {
  id: string;
  account_id: string;
  heatmap_type: 'click_heatmap' | 'scroll_heatmap' | 'attention_heatmap';
  page_url: string;
  viewport_width: number;
  viewport_height: number;
  data_points: Array<{
    x: number;
    y: number;
    intensity: number;
  }>;
  total_interactions: number;
  session_count: number;
  date_range_start: string;
  date_range_end: string;
  created_at: string;
}

export interface UserJourneyData {
  id: string;
  account_id: string;
  user_id: string;
  session_id: string;
  journey_steps: Array<{
    timestamp: string;
    action: string;
    page: string;
    duration?: number;
    step_type: string;
  }>;
  journey_length: number;
  total_duration_seconds: number;
  conversion_achieved: boolean;
  conversion_step_index?: number;
  exit_point?: number;
  entry_point: string;
  exit_page?: string;
  created_at: string;
}

export interface ConversionFunnel {
  id: string;
  account_id: string;
  name: string;
  description?: string;
  funnel_steps: Array<{
    step_name: string;
    step_type: string;
    event_name?: string;
    step_index?: number;
  }>;
  conversion_goal: string;
  date_range_start: string;
  date_range_end: string;
  total_users: number;
  conversion_rate: number;
  created_at: string;
}

export interface FunnelStepData {
  id: string;
  funnel_id: string;
  step_order: number;
  step_name: string;
  users_entered: number;
  users_completed: number;
  conversion_rate: number;
  dropoff_rate: number;
  average_time_to_complete: number;
  created_at: string;
}

export interface CohortAnalysis {
  id: string;
  account_id: string;
  cohort_type: 'weekly' | 'monthly' | 'quarterly';
  cohort_date: string;
  cohort_size: number;
  retention_data: Record<string, number>;
  metrics: any;
  created_at: string;
}

export interface ExportConfiguration {
  id: string;
  account_id: string;
  name: string;
  export_type: 'pdf' | 'csv' | 'excel' | 'json';
  data_source: any;
  format_config: any;
  schedule_config?: any;
  delivery_config: any;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ExportExecution {
  id: string;
  export_config_id: string;
  execution_type: 'scheduled' | 'manual';
  status: 'running' | 'completed' | 'failed';
  started_at: string;
  completed_at?: string;
  execution_time_ms?: number;
  file_path?: string;
  file_size_bytes?: number;
  record_count?: number;
  error_message?: string;
  delivered: boolean;
  delivery_attempts: number;
  created_at: string;
}

export interface BIMetric {
  id: string;
  account_id: string;
  metric_category: 'revenue' | 'costs' | 'roi' | 'clv' | 'churn';
  metric_name: string;
  metric_value: number;
  metric_unit: string;
  period_start: string;
  period_end: string;
  comparison_value?: number;
  comparison_percentage_change?: number;
  target_value?: number;
  target_achievement_percentage?: number;
  calculation_method: string;
  data_sources: any;
  confidence_level?: number;
  created_at: string;
}

export interface RevenueAttribution {
  id: string;
  account_id: string;
  user_id: string;
  revenue_amount: number;
  currency: string;
  attribution_model: 'first_touch' | 'last_touch' | 'linear' | 'time_decay';
  touchpoints: Array<{
    touchpoint_type: string;
    timestamp: string;
    value: number;
    tour_id?: string;
    announcement_id?: string;
  }>;
  attributed_tour_id?: string;
  attributed_announcement_id?: string;
  conversion_date: string;
  created_at: string;
}

export interface CustomerLifetimeValue {
  id: string;
  account_id: string;
  user_id: string;
  clv_amount: number;
  currency: string;
  calculation_method: 'historical' | 'predictive' | 'blended';
  calculation_date: string;
  period_months: number;
  revenue_components: any;
  cost_components: any;
  profit_margin?: number;
  churn_probability?: number;
  next_purchase_probability?: number;
  predicted_clv?: number;
  created_at: string;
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
  churn_reasons: any;
  risk_factors: any;
  predictive_model_version?: string;
  model_accuracy?: number;
  recommendations: any;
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
  features: any;
  intervention_recommendations: any;
  actual_churn_date?: string;
  prediction_accuracy?: number;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private readonly apiUrl = '/api/analytics';
  private dashboards = new BehaviorSubject<AnalyticsDashboard[]>([]);
  private currentDashboard = new BehaviorSubject<AnalyticsDashboard | null>(null);
  private reportExecutions = new BehaviorSubject<ReportExecution[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // Dashboard Management
  getDashboards(accountId: string, dashboardType?: string): Observable<AnalyticsDashboard[]> {
    const params: any = { account_id: accountId };
    if (dashboardType) params.dashboard_type = dashboardType;
    
    return this.http.get<AnalyticsDashboard[]>(`${this.apiUrl}/dashboards`, { params }).pipe(
      tap(dashboards => this.dashboards.next(dashboards)),
      catchError(this.handleError)
    );
  }

  getDashboard(dashboardId: string): Observable<AnalyticsDashboard> {
    return this.http.get<AnalyticsDashboard>(`${this.apiUrl}/dashboards/${dashboardId}`).pipe(
      tap(dashboard => this.currentDashboard.next(dashboard)),
      catchError(this.handleError)
    );
  }

  createDashboard(dashboard: Partial<AnalyticsDashboard>): Observable<AnalyticsDashboard> {
    return this.http.post<AnalyticsDashboard>(`${this.apiUrl}/dashboards`, dashboard).pipe(
      tap(newDashboard => {
        const current = this.dashboards.getValue();
        this.dashboards.next([...current, newDashboard]);
      }),
      catchError(this.handleError)
    );
  }

  updateDashboard(dashboardId: string, updates: Partial<AnalyticsDashboard>): Observable<AnalyticsDashboard> {
    return this.http.put<AnalyticsDashboard>(`${this.apiUrl}/dashboards/${dashboardId}`, updates).pipe(
      tap(updatedDashboard => {
        const current = this.dashboards.getValue();
        const index = current.findIndex(d => d.id === dashboardId);
        if (index > -1) {
          current[index] = updatedDashboard;
          this.dashboards.next([...current]);
        }
        if (this.currentDashboard.getValue()?.id === dashboardId) {
          this.currentDashboard.next(updatedDashboard);
        }
      }),
      catchError(this.handleError)
    );
  }

  deleteDashboard(dashboardId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/dashboards/${dashboardId}`).pipe(
      tap(() => {
        const current = this.dashboards.getValue();
        this.dashboards.next(current.filter(d => d.id !== dashboardId));
        if (this.currentDashboard.getValue()?.id === dashboardId) {
          this.currentDashboard.next(null);
        }
      }),
      catchError(this.handleError)
    );
  }

  // Dashboard Widgets
  getDashboardWidgets(dashboardId: string): Observable<DashboardWidget[]> {
    return this.http.get<DashboardWidget[]>(`${this.apiUrl}/dashboards/${dashboardId}/widgets`).pipe(
      catchError(this.handleError)
    );
  }

  addWidget(dashboardId: string, widget: Partial<DashboardWidget>): Observable<DashboardWidget> {
    return this.http.post<DashboardWidget>(`${this.apiUrl}/dashboards/${dashboardId}/widgets`, widget).pipe(
      catchError(this.handleError)
    );
  }

  updateWidget(widgetId: string, updates: Partial<DashboardWidget>): Observable<DashboardWidget> {
    return this.http.put<DashboardWidget>(`${this.apiUrl}/widgets/${widgetId}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  deleteWidget(widgetId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/widgets/${widgetId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Dashboard Data
  getDashboardData(dashboardId: string, filters?: any): Observable<{
    widget_id: string;
    widget_type: string;
    title: string;
    data: any;
    last_updated: string;
  }[]> {
    const params: any = {};
    if (filters) params.filters = JSON.stringify(filters);
    
    return this.http.get<any[]>(`${this.apiUrl}/dashboards/${dashboardId}/data`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  refreshDashboard(dashboardId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/dashboards/${dashboardId}/refresh`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Custom Reports
  getCustomReports(accountId: string, reportType?: string): Observable<CustomReport[]> {
    const params: any = { account_id: accountId };
    if (reportType) params.report_type = reportType;
    
    return this.http.get<CustomReport[]>(`${this.apiUrl}/reports`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createCustomReport(report: Partial<CustomReport>): Observable<CustomReport> {
    return this.http.post<CustomReport>(`${this.apiUrl}/reports`, report).pipe(
      catchError(this.handleError)
    );
  }

  updateCustomReport(reportId: string, updates: Partial<CustomReport>): Observable<CustomReport> {
    return this.http.put<CustomReport>(`${this.apiUrl}/reports/${reportId}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  deleteCustomReport(reportId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/reports/${reportId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Report Execution
  executeReport(reportId: string, parameters?: any): Observable<ReportExecution> {
    return this.http.post<ReportExecution>(`${this.apiUrl}/reports/${reportId}/execute`, {
      parameters
    }).pipe(
      tap(execution => {
        const current = this.reportExecutions.getValue();
        this.reportExecutions.next([...current, execution]);
      }),
      catchError(this.handleError)
    );
  }

  getReportExecutions(reportId?: string, status?: string): Observable<ReportExecution[]> {
    const params: any = {};
    if (reportId) params.report_id = reportId;
    if (status) params.status = status;
    
    return this.http.get<ReportExecution[]>(`${this.apiUrl}/report-executions`, { params }).pipe(
      tap(executions => this.reportExecutions.next(executions)),
      catchError(this.handleError)
    );
  }

  downloadReport(executionId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/report-executions/${executionId}/download`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Team Performance
  getTeamPerformanceMetrics(accountId: string, periodStart: string, periodEnd: string, teamId?: string): Observable<TeamPerformanceMetric[]> {
    const params: any = { 
      account_id: accountId,
      period_start: periodStart,
      period_end: periodEnd
    };
    if (teamId) params.team_id = teamId;
    
    return this.http.get<TeamPerformanceMetric[]>(`${this.apiUrl}/team-performance`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  calculateTeamPerformance(accountId: string, periodStart: string, periodEnd: string): Observable<{
    team_name: string;
    metric_type: string;
    current_value: number;
    previous_value: number;
    percentage_change: number;
    target_achievement: number;
  }[]> {
    return this.http.post<any[]>(`${this.apiUrl}/team-performance/calculate`, {
      account_id: accountId,
      period_start: periodStart,
      period_end: periodEnd
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Data Visualization
  getHeatmapData(accountId: string, heatmapType: string, pageUrl?: string, dateRange?: { start: string; end: string }): Observable<HeatmapData[]> {
    const params: any = { 
      account_id: accountId,
      heatmap_type: heatmapType
    };
    if (pageUrl) params.page_url = pageUrl;
    if (dateRange) {
      params.date_range_start = dateRange.start;
      params.date_range_end = dateRange.end;
    }
    
    return this.http.get<HeatmapData[]>(`${this.apiUrl}/heatmaps`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getUserJourneyData(accountId: string, userId?: string, sessionId?: string, dateRange?: { start: string; end: string }): Observable<UserJourneyData[]> {
    const params: any = { account_id: accountId };
    if (userId) params.user_id = userId;
    if (sessionId) params.session_id = sessionId;
    if (dateRange) {
      params.date_range_start = dateRange.start;
      params.date_range_end = dateRange.end;
    }
    
    return this.http.get<UserJourneyData[]>(`${this.apiUrl}/user-journeys`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Conversion Funnels
  getConversionFunnels(accountId: string): Observable<ConversionFunnel[]> {
    return this.http.get<ConversionFunnel[]>(`${this.apiUrl}/conversion-funnels`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  createConversionFunnel(funnel: Partial<ConversionFunnel>): Observable<ConversionFunnel> {
    return this.http.post<ConversionFunnel>(`${this.apiUrl}/conversion-funnels`, funnel).pipe(
      catchError(this.handleError)
    );
  }

  getFunnelData(funnelId: string): Observable<{
    step_name: string;
    step_order: number;
    users_entered: number;
    users_completed: number;
    conversion_rate: number;
    dropoff_rate: number;
    avg_time_seconds: number;
  }[]> {
    return this.http.get<any[]>(`${this.apiUrl}/conversion-funnels/${funnelId}/data`).pipe(
      catchError(this.handleError)
    );
  }

  // Cohort Analysis
  getCohortAnalysis(accountId: string, cohortType: string, startDate: string, endDate: string): Observable<CohortAnalysis[]> {
    const params: any = {
      account_id: accountId,
      cohort_type: cohortType,
      start_date: startDate,
      end_date: endDate
    };
    
    return this.http.get<CohortAnalysis[]>(`${this.apiUrl}/cohort-analysis`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  calculateCohortRetention(accountId: string, cohortType: string, startDate: string, endDate: string): Observable<{
    cohort_date: string;
    cohort_size: number;
    period_1_retention: number;
    period_2_retention: number;
    period_3_retention: number;
    period_4_retention: number;
    period_5_retention: number;
    period_6_retention: number;
    period_7_retention: number;
    period_8_retention: number;
    period_9_retention: number;
    period_10_retention: number;
    period_11_retention: number;
    period_12_retention: number;
  }[]> {
    return this.http.post<any[]>(`${this.apiUrl}/cohort-analysis/calculate`, {
      account_id: accountId,
      cohort_type: cohortType,
      start_date: startDate,
      end_date: endDate
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Export Capabilities
  getExportConfigurations(accountId: string): Observable<ExportConfiguration[]> {
    return this.http.get<ExportConfiguration[]>(`${this.apiUrl}/export-configurations`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  createExportConfiguration(config: Partial<ExportConfiguration>): Observable<ExportConfiguration> {
    return this.http.post<ExportConfiguration>(`${this.apiUrl}/export-configurations`, config).pipe(
      catchError(this.handleError)
    );
  }

  executeExport(configId: string, parameters?: any): Observable<ExportExecution> {
    return this.http.post<ExportExecution>(`${this.apiUrl}/export-configurations/${configId}/execute`, {
      parameters
    }).pipe(
      catchError(this.handleError)
    );
  }

  downloadExport(executionId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/export-executions/${executionId}/download`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Business Intelligence
  getBIMetrics(accountId: string, category?: string, periodStart?: string, periodEnd?: string): Observable<BIMetric[]> {
    const params: any = { account_id: accountId };
    if (category) params.category = category;
    if (periodStart) params.period_start = periodStart;
    if (periodEnd) params.period_end = periodEnd;
    
    return this.http.get<BIMetric[]>(`${this.apiUrl}/bi-metrics`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Revenue Attribution
  getRevenueAttribution(accountId: string, attributionModel?: string, dateRange?: { start: string; end: string }): Observable<RevenueAttribution[]> {
    const params: any = { account_id: accountId };
    if (attributionModel) params.attribution_model = attributionModel;
    if (dateRange) {
      params.date_range_start = dateRange.start;
      params.date_range_end = dateRange.end;
    }
    
    return this.http.get<RevenueAttribution[]>(`${this.apiUrl}/revenue-attribution`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Customer Lifetime Value
  getCustomerLifetimeValue(accountId: string, userId?: string, calculationMethod?: string): Observable<CustomerLifetimeValue[]> {
    const params: any = { account_id: accountId };
    if (userId) params.user_id = userId;
    if (calculationMethod) params.calculation_method = calculationMethod;
    
    return this.http.get<CustomerLifetimeValue[]>(`${this.apiUrl}/customer-lifetime-value`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  calculateCustomerLifetimeValue(accountId: string, userId: string, method?: string): Observable<number> {
    return this.http.post<number>(`${this.apiUrl}/customer-lifetime-value/calculate`, {
      account_id: accountId,
      user_id: userId,
      method: method || 'blended'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Churn Analysis
  getChurnAnalysis(accountId: string, analysisType?: string, dateRange?: { start: string; end: string }): Observable<ChurnAnalysis[]> {
    const params: any = { account_id: accountId };
    if (analysisType) params.analysis_type = analysisType;
    if (dateRange) {
      params.date_range_start = dateRange.start;
      params.date_range_end = dateRange.end;
    }
    
    return this.http.get<ChurnAnalysis[]>(`${this.apiUrl}/churn-analysis`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getChurnPredictions(accountId: string, riskThreshold?: number): Observable<{
    user_id: string;
    churn_probability: number;
    risk_level: string;
    intervention_priority: number;
    recommended_actions: any;
  }[]> {
    const params: any = { account_id: accountId };
    if (riskThreshold) params.risk_threshold = riskThreshold;
    
    return this.http.post<any[]>(`${this.apiUrl}/churn-analysis/predictions`, params).pipe(
      catchError(this.handleError)
    );
  }

  // Real-time Analytics
  getRealTimeMetrics(accountId: string): Observable<{
    active_users: number;
    current_sessions: number;
    page_views: number;
    conversion_rate: number;
    avg_session_duration: number;
    bounce_rate: number;
    timestamp: string;
  }> {
    return this.http.get<any>(`${this.apiUrl}/real-time/metrics`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  startRealTimeUpdates(accountId: string): Observable<any> {
    // This would typically use WebSockets or Server-Sent Events
    return new Observable(observer => {
      const eventSource = new EventSource(`${this.apiUrl}/real-time/updates?account_id=${accountId}`);
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          observer.next(data);
        } catch (error) {
          console.error('Error parsing real-time data:', error);
        }
      };
      
      eventSource.onerror = (error) => {
        console.error('Real-time updates error:', error);
        observer.error(error);
      };
      
      return () => {
        eventSource.close();
      };
    });
  }

  // Streams
  getDashboardsStream(): Observable<AnalyticsDashboard[]> {
    return this.dashboards.asObservable();
  }

  getCurrentDashboardStream(): Observable<AnalyticsDashboard | null> {
    return this.currentDashboard.asObservable();
  }

  getReportExecutionsStream(): Observable<ReportExecution[]> {
    return this.reportExecutions.asObservable();
  }

  // Utility Methods
  formatMetricValue(value: number, unit: string): string {
    switch (unit) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD'
        }).format(value);
      case 'percentage':
        return `${value.toFixed(2)}%`;
      case 'time':
        return this.formatDuration(value);
      case 'count':
        return value.toLocaleString();
      default:
        return value.toString();
    }
  }

  formatDuration(seconds: number): string {
    if (seconds < 60) {
      return `${seconds}s`;
    } else if (seconds < 3600) {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return `${minutes}m ${remainingSeconds}s`;
    } else {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return `${hours}h ${minutes}m`;
    }
  }

  getTrendDirection(current: number, previous: number): 'up' | 'down' | 'stable' {
    const threshold = 0.05; // 5% threshold
    const change = (current - previous) / previous;
    
    if (Math.abs(change) < threshold) {
      return 'stable';
    } else if (change > 0) {
      return 'up';
    } else {
      return 'down';
    }
  }

  getTrendColor(direction: 'up' | 'down' | 'stable'): string {
    switch (direction) {
      case 'up':
        return '#10b981'; // green
      case 'down':
        return '#ef4444'; // red
      default:
        return '#6b7280'; // gray
    }
  }

  private handleError(error: any): Observable<never> {
    console.error('Analytics Service Error:', error);
    return throwError(() => error);
  }
}
