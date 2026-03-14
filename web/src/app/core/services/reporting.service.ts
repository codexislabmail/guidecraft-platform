import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';
import { AnalyticsService } from './analytics.service';

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: 'executive' | 'operational' | 'financial' | 'marketing' | 'technical';
  template_type: 'dashboard' | 'report' | 'chart' | 'table';
  layout_config: any;
  data_sources: any;
  visualization_config: any;
  parameters: Array<{
    name: string;
    type: string;
    required: boolean;
    default_value?: any;
    description?: string;
  }>;
  is_public: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CustomReportBuilder {
  id: string;
  account_id: string;
  name: string;
  description?: string;
  report_type: 'dashboard' | 'report';
  template_id?: string;
  data_sources: Array<{
    name: string;
    type: 'database' | 'api' | 'file' | 'analytics';
    connection_config: any;
    query_config: any;
  }>;
  visualizations: Array<{
    id: string;
    type: 'chart' | 'metric' | 'table' | 'heatmap' | 'funnel';
    title: string;
    position: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    config: any;
    data_source_mapping: any;
  }>;
  filters: Array<{
    name: string;
    type: 'date_range' | 'dropdown' | 'text' | 'number';
    field: string;
    operator: string;
    default_value?: any;
    options?: any[];
  }>;
  schedule?: {
    enabled: boolean;
    frequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
    recipients: string[];
    export_formats: string[];
  };
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ScheduledReport {
  id: string;
  account_id: string;
  name: string;
  report_builder_id: string;
  schedule_config: {
    frequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
    timezone: string;
    time?: string;
    day_of_week?: number;
    day_of_month?: number;
  };
  recipients: Array<{
    email: string;
    format: 'pdf' | 'excel' | 'csv';
    delivery_method: 'email' | 's3' | 'api';
  }>;
  export_config: {
    format: 'pdf' | 'excel' | 'csv';
    include_charts: boolean;
    include_raw_data: boolean;
    compression: boolean;
  };
  is_active: boolean;
  last_run?: string;
  next_run?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ScheduledExecution {
  id: string;
  scheduled_report_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at: string;
  completed_at?: string;
  execution_time_ms?: number;
  file_path?: string;
  file_size_bytes?: number;
  delivery_status: 'pending' | 'delivered' | 'failed';
  delivery_attempts: number;
  error_message?: string;
  recipients_delivered: number;
  recipients_failed: number;
  created_at: string;
}

export interface ReportBuilder {
  id: string;
  name: string;
  description?: string;
  category: string;
  template_id?: string;
  data_sources: Array<{
    id: string;
    name: string;
    type: string;
    config: any;
    preview_data?: any;
  }>;
  visualizations: Array<{
    id: string;
    type: string;
    title: string;
    config: any;
    data_binding: any;
    position: any;
  }>;
  filters: Array<{
    id: string;
    name: string;
    type: string;
    config: any;
  }>;
  layout: any;
  parameters: any;
  created_at: string;
  updated_at: string;
}

export interface ReportExport {
  id: string;
  report_id: string;
  export_type: 'pdf' | 'excel' | 'csv' | 'json';
  format_config: any;
  data: any;
  file_name: string;
  file_size_bytes: number;
  created_at: string;
}

export interface ReportSharing {
  id: string;
  report_id: string;
  shared_with: string; // user_id or public
  share_type: 'user' | 'team' | 'public' | 'link';
  permissions: {
    can_view: boolean;
    can_export: boolean;
    can_share: boolean;
    can_edit: boolean;
  };
  expires_at?: string;
  created_by: string;
  created_at: string;
}

export interface ReportComment {
  id: string;
  report_id: string;
  user_id: string;
  comment: string;
  created_at: string;
  updated_at?: string;
}

export interface ReportVersion {
  id: string;
  report_id: string;
  version_number: number;
  changes: Array<{
    type: string;
    description: string;
    timestamp: string;
    user_id: string;
  }>;
  config_snapshot: any;
  created_by: string;
  created_at: string;
}

export interface ReportSubscription {
  id: string;
  user_id: string;
  report_id: string;
  subscription_type: 'email' | 'webhook' | 'api';
  frequency: 'real_time' | 'hourly' | 'daily' | 'weekly' | 'monthly';
  delivery_config: any;
  is_active: boolean;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReportingService {
  private readonly apiUrl = '/api/reporting';
  private reportBuilders = new BehaviorSubject<ReportBuilder[]>([]);
  private scheduledReports = new BehaviorSubject<ScheduledReport[]>([]);
  private scheduledExecutions = new BehaviorSubject<ScheduledExecution[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService,
    private analyticsService: AnalyticsService
  ) {}

  // Report Templates
  getReportTemplates(category?: string, templateType?: string): Observable<ReportTemplate[]> {
    const params: any = {};
    if (category) params.category = category;
    if (templateType) params.template_type = templateType;
    
    return this.http.get<ReportTemplate[]>(`${this.apiUrl}/templates`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getReportTemplate(templateId: string): Observable<ReportTemplate> {
    return this.http.get<ReportTemplate>(`${this.apiUrl}/templates/${templateId}`).pipe(
      catchError(this.handleError)
    );
  }

  createReportTemplate(template: Partial<ReportTemplate>): Observable<ReportTemplate> {
    return this.http.post<ReportTemplate>(`${this.apiUrl}/templates`, template).pipe(
      catchError(this.handleError)
    );
  }

  // Custom Report Builder
  getReportBuilders(accountId: string): Observable<ReportBuilder[]> {
    return this.http.get<ReportBuilder[]>(`${this.apiUrl}/builders`, {
      params: { account_id: accountId }
    }).pipe(
      tap(builders => this.reportBuilders.next(builders)),
      catchError(this.handleError)
    );
  }

  createReportBuilder(builder: Partial<ReportBuilder>): Observable<ReportBuilder> {
    return this.http.post<ReportBuilder>(`${this.apiUrl}/builders`, builder).pipe(
      tap(newBuilder => {
        const current = this.reportBuilders.getValue();
        this.reportBuilders.next([...current, newBuilder]);
      }),
      catchError(this.handleError)
    );
  }

  updateReportBuilder(builderId: string, updates: Partial<ReportBuilder>): Observable<ReportBuilder> {
    return this.http.put<ReportBuilder>(`${this.apiUrl}/builders/${builderId}`, updates).pipe(
      tap(updatedBuilder => {
        const current = this.reportBuilders.getValue();
        const index = current.findIndex(b => b.id === builderId);
        if (index > -1) {
          current[index] = updatedBuilder;
          this.reportBuilders.next([...current]);
        }
      }),
      catchError(this.handleError)
    );
  }

  deleteReportBuilder(builderId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/builders/${builderId}`).pipe(
      tap(() => {
        const current = this.reportBuilders.getValue();
        this.reportBuilders.next(current.filter(b => b.id !== builderId));
      }),
      catchError(this.handleError)
    );
  }

  // Report Builder Data Sources
  addDataSource(builderId: string, dataSource: {
    name: string;
    type: string;
    config: any;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/builders/${builderId}/data-sources`, dataSource).pipe(
      catchError(this.handleError)
    );
  }

  testDataSource(builderId: string, dataSourceId: string): Observable<{
    success: boolean;
    sample_data: any;
    error_message?: string;
    execution_time_ms: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/builders/${builderId}/data-sources/${dataSourceId}/test`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Report Builder Visualizations
  addVisualization(builderId: string, visualization: {
    type: string;
    title: string;
    config: any;
    data_binding: any;
    position: any;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/builders/${builderId}/visualizations`, visualization).pipe(
      catchError(this.handleError)
    );
  }

  updateVisualization(builderId: string, visualizationId: string, updates: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/builders/${builderId}/visualizations/${visualizationId}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  deleteVisualization(builderId: string, visualizationId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/builders/${builderId}/visualizations/${visualizationId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Report Generation
  generateReport(builderId: string, parameters?: any, format?: string): Observable<ReportExport> {
    return this.http.post<ReportExport>(`${this.apiUrl}/builders/${builderId}/generate`, {
      parameters,
      format: format || 'json'
    }).pipe(
      catchError(this.handleError)
    );
  }

  previewReport(builderId: string, parameters?: any): Observable<{
    data: any;
    visualizations: any;
    execution_time_ms: number;
    row_count: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/builders/${builderId}/preview`, {
      parameters
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Scheduled Reports
  getScheduledReports(accountId: string): Observable<ScheduledReport[]> {
    return this.http.get<ScheduledReport[]>(`${this.apiUrl}/scheduled-reports`, {
      params: { account_id: accountId }
    }).pipe(
      tap(reports => this.scheduledReports.next(reports)),
      catchError(this.handleError)
    );
  }

  createScheduledReport(report: Partial<ScheduledReport>): Observable<ScheduledReport> {
    return this.http.post<ScheduledReport>(`${this.apiUrl}/scheduled-reports`, report).pipe(
      tap(newReport => {
        const current = this.scheduledReports.getValue();
        this.scheduledReports.next([...current, newReport]);
      }),
      catchError(this.handleError)
    );
  }

  updateScheduledReport(reportId: string, updates: Partial<ScheduledReport>): Observable<ScheduledReport> {
    return this.http.put<ScheduledReport>(`${this.apiUrl}/scheduled-reports/${reportId}`, updates).pipe(
      tap(updatedReport => {
        const current = this.scheduledReports.getValue();
        const index = current.findIndex(r => r.id === reportId);
        if (index > -1) {
          current[index] = updatedReport;
          this.scheduledReports.next([...current]);
        }
      }),
      catchError(this.handleError)
    );
  }

  deleteScheduledReport(reportId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/scheduled-reports/${reportId}`).pipe(
      tap(() => {
        const current = this.scheduledReports.getValue();
        this.scheduledReports.next(current.filter(r => r.id !== reportId));
      }),
      catchError(this.handleError)
    );
  }

  // Scheduled Report Executions
  getScheduledExecutions(reportId?: string, status?: string): Observable<ScheduledExecution[]> {
    const params: any = {};
    if (reportId) params.scheduled_report_id = reportId;
    if (status) params.status = status;
    
    return this.http.get<ScheduledExecution[]>(`${this.apiUrl}/scheduled-executions`, { params }).pipe(
      tap(executions => this.scheduledExecutions.next(executions)),
      catchError(this.handleError)
    );
  }

  triggerScheduledExecution(reportId: string): Observable<ScheduledExecution> {
    return this.http.post<ScheduledExecution>(`${this.apiUrl}/scheduled-reports/${reportId}/trigger`, {}).pipe(
      tap(execution => {
        const current = this.scheduledExecutions.getValue();
        this.scheduledExecutions.next([...current, execution]);
      }),
      catchError(this.handleError)
    );
  }

  downloadScheduledExecution(executionId: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/scheduled-executions/${executionId}/download`, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Report Sharing
  shareReport(reportId: string, sharingConfig: {
    share_type: string;
    shared_with: string;
    permissions: any;
    expires_at?: string;
  }): Observable<ReportSharing> {
    return this.http.post<ReportSharing>(`${this.apiUrl}/reports/${reportId}/share`, sharingConfig).pipe(
      catchError(this.handleError)
    );
  }

  getSharedReports(accountId: string): Observable<ReportSharing[]> {
    return this.http.get<ReportSharing[]>(`${this.apiUrl}/shared-reports`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  revokeShare(shareId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/shared-reports/${shareId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Report Comments
  addComment(reportId: string, comment: string): Observable<ReportComment> {
    return this.http.post<ReportComment>(`${this.apiUrl}/reports/${reportId}/comments`, {
      comment
    }).pipe(
      catchError(this.handleError)
    );
  }

  getReportComments(reportId: string): Observable<ReportComment[]> {
    return this.http.get<ReportComment[]>(`${this.apiUrl}/reports/${reportId}/comments`).pipe(
      catchError(this.handleError)
    );
  }

  // Report Versions
  createReportVersion(reportId: string, changes: any): Observable<ReportVersion> {
    return this.http.post<ReportVersion>(`${this.apiUrl}/reports/${reportId}/versions`, {
      changes
    }).pipe(
      catchError(this.handleError)
    );
  }

  getReportVersions(reportId: string): Observable<ReportVersion[]> {
    return this.http.get<ReportVersion[]>(`${this.apiUrl}/reports/${reportId}/versions`).pipe(
      catchError(this.handleError)
    );
  }

  restoreReportVersion(reportId: string, versionId: string): Observable<ReportBuilder> {
    return this.http.post<ReportBuilder>(`${this.apiUrl}/reports/${reportId}/versions/${versionId}/restore`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Report Subscriptions
  subscribeToReport(reportId: string, subscription: {
    subscription_type: string;
    frequency: string;
    delivery_config: any;
  }): Observable<ReportSubscription> {
    return this.http.post<ReportSubscription>(`${this.apiUrl}/reports/${reportId}/subscribe`, subscription).pipe(
      catchError(this.handleError)
    );
  }

  getReportSubscriptions(userId: string): Observable<ReportSubscription[]> {
    return this.http.get<ReportSubscription[]>(`${this.apiUrl}/subscriptions`, {
      params: { user_id: userId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  unsubscribeFromReport(subscriptionId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/subscriptions/${subscriptionId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Report Builder Tools
  getAvailableDataSources(): Observable<Array<{
    type: string;
    name: string;
    description: string;
    config_schema: any;
    sample_data?: any;
  }>> {
    return this.http.get<any[]>(`${this.apiUrl}/data-sources`).pipe(
      catchError(this.handleError)
    );
  }

  getAvailableVisualizations(): Observable<Array<{
    type: string;
    name: string;
    description: string;
    config_schema: any;
    supported_data_types: string[];
  }>> {
    return this.http.get<any[]>(`${this.apiUrl}/visualizations`).pipe(
      catchError(this.handleError)
    );
  }

  validateReportConfiguration(config: any): Observable<{
    is_valid: boolean;
    errors: Array<{
      type: string;
      message: string;
      field?: string;
    }>;
    warnings: Array<{
      type: string;
      message: string;
      field?: string;
    }>;
  }> {
    return this.http.post<any>(`${this.apiUrl}/builders/validate`, { config }).pipe(
      catchError(this.handleError)
    );
  }

  // Report Analytics
  getReportUsageAnalytics(accountId: string, period?: string): Observable<{
    total_reports: number;
    total_executions: number;
    avg_execution_time: number;
    most_used_templates: Array<{
      template_name: string;
      usage_count: number;
    }>;
    user_engagement: Array<{
      user_id: string;
      reports_created: number;
      reports_viewed: number;
    }>;
    export_trends: Array<{
      date: string;
      pdf_exports: number;
      excel_exports: number;
      csv_exports: number;
    }>;
  }> {
    const params: any = { account_id: accountId };
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/analytics/usage`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getReportPerformanceAnalytics(accountId: string): Observable<{
    slow_reports: Array<{
      report_id: string;
      report_name: string;
      avg_execution_time: number;
      optimization_suggestions: string[];
    }>;
    failed_reports: Array<{
      report_id: string;
      report_name: string;
      failure_rate: number;
      common_errors: string[];
    }>;
    data_source_performance: Array<{
      data_source_type: string;
      avg_response_time: number;
      error_rate: number;
    }>;
  }> {
    return this.http.get<any>(`${this.apiUrl}/analytics/performance`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Streams
  getReportBuildersStream(): Observable<ReportBuilder[]> {
    return this.reportBuilders.asObservable();
  }

  getScheduledReportsStream(): Observable<ScheduledReport[]> {
    return this.scheduledReports.asObservable();
  }

  getScheduledExecutionsStream(): Observable<ScheduledExecution[]> {
    return this.scheduledExecutions.asObservable();
  }

  // Utility Methods
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatExecutionTime(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    } else if (ms < 60000) {
      return `${(ms / 1000).toFixed(2)}s`;
    } else {
      return `${(ms / 60000).toFixed(2)}m`;
    }
  }

  getScheduleDescription(schedule: any): string {
    const frequency = schedule.frequency;
    const time = schedule.time;
    const dayOfWeek = schedule.day_of_week;
    const dayOfMonth = schedule.day_of_month;
    
    let description = '';
    
    switch (frequency) {
      case 'hourly':
        description = 'Every hour';
        break;
      case 'daily':
        description = time ? `Daily at ${time}` : 'Daily';
        break;
      case 'weekly':
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        description = time ? `Weekly on ${days[dayOfWeek]} at ${time}` : `Weekly on ${days[dayOfWeek]}`;
        break;
      case 'monthly':
        description = time ? `Monthly on day ${dayOfMonth} at ${time}` : `Monthly on day ${dayOfMonth}`;
        break;
    }
    
    return description;
  }

  getExportFormatIcon(format: string): string {
    switch (format) {
      case 'pdf':
        return '📄';
      case 'excel':
        return '📊';
      case 'csv':
        return '📋';
      case 'json':
        return '🗂️';
      default:
        return '📄';
    }
  }

  getVisualizationIcon(type: string): string {
    switch (type) {
      case 'chart':
        return '📈';
      case 'metric':
        return '📊';
      case 'table':
        return '📋';
      case 'heatmap':
        return '🔥';
      case 'funnel':
        return '🔺';
      case 'cohort':
        return '👥';
      default:
        return '📊';
    }
  }

  private handleError(error: any): Observable<never> {
    console.error('Reporting Service Error:', error);
    return throwError(() => error);
  }
}
