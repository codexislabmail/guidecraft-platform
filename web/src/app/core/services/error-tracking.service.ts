import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface ErrorEvent {
  id: string;
  error_type: string;
  error_message: string;
  stack_trace?: string;
  context: Record<string, any>;
  user_id?: string;
  account_id?: string;
  session_id?: string;
  ip_address?: string;
  user_agent?: string;
  url?: string;
  line_number?: number;
  column_number?: number;
  timestamp: string;
  resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
  assigned_to?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  frequency: number;
  first_seen: string;
  last_seen: string;
  affected_users: number;
  tags: Record<string, any>;
}

export interface UptimeCheck {
  id: string;
  name: string;
  url: string;
  check_type: 'http' | 'https' | 'tcp' | 'ping';
  check_interval: number; // in seconds
  timeout: number; // in seconds
  expected_status_code?: number;
  expected_response_time?: number; // in ms
  enabled: boolean;
  locations: string[];
  status: 'up' | 'down' | 'degraded';
  last_check: string;
  response_time_ms: number;
  status_code?: number;
  error_message?: string;
  uptime_percentage: number;
  downtime_duration: number; // in minutes
  consecutive_failures: number;
  created_at: string;
  updated_at: string;
}

export interface UptimeEvent {
  id: string;
  check_id: string;
  event_type: 'down' | 'up' | 'degraded' | 'recovery';
  started_at: string;
  ended_at?: string;
  duration_minutes?: number;
  response_time_ms?: number;
  status_code?: number;
  error_message?: string;
  location: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  notifications_sent: boolean;
  resolved: boolean;
}

export interface ErrorGroup {
  id: string;
  error_signature: string;
  error_type: string;
  error_message: string;
  stack_trace_snippet?: string;
  first_seen: string;
  last_seen: string;
  total_occurrences: number;
  unique_users_affected: number;
  affected_accounts: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'resolved' | 'ignored';
  resolved_at?: string;
  resolved_by?: string;
  assigned_to?: string;
  tags: Record<string, any>;
  similar_errors: string[];
}

export interface ErrorTrend {
  date: string;
  total_errors: number;
  unique_errors: number;
  errors_by_type: Record<string, number>;
  errors_by_severity: Record<string, number>;
  top_errors: Array<{
    error_signature: string;
    count: number;
    users_affected: number;
  }>;
}

export interface UptimeReport {
  period: string;
  overall_uptime: number;
  total_downtime: number;
  availability_by_check: Record<string, {
    uptime_percentage: number;
    downtime_minutes: number;
    incidents: number;
    average_response_time: number;
  }>;
  response_time_trends: Array<{
    date: string;
    average_response_time: number;
    p95_response_time: number;
  }>;
  incident_summary: {
    total_incidents: number;
    average_duration: number;
    incidents_by_severity: Record<string, number>;
  };
}

export interface ErrorNotificationRule {
  id: string;
  name: string;
  description?: string;
  trigger_conditions: {
    error_type?: string;
    severity?: string;
    frequency_threshold?: number;
    time_window?: number; // in minutes
    user_impact_threshold?: number;
  };
  notification_channels: string[];
  enabled: boolean;
  cooldown_period: number; // in minutes
  last_triggered?: string;
  created_at: string;
  updated_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorTrackingService {
  private readonly apiUrl = '/api/error-tracking';
  private errors = new BehaviorSubject<ErrorEvent[]>([]);
  private errorGroups = new BehaviorSubject<ErrorGroup[]>([]);
  private uptimeChecks = new BehaviorSubject<UptimeCheck[]>([]);
  private uptimeEvents = new BehaviorSubject<UptimeEvent[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {
    this.initializeErrorTracking();
  }

  // Error Tracking
  captureError(error: {
    error_type: string;
    error_message: string;
    stack_trace?: string;
    context?: Record<string, any>;
    user_id?: string;
    account_id?: string;
    session_id?: string;
    url?: string;
    line_number?: number;
    column_number?: number;
    severity?: 'low' | 'medium' | 'high' | 'critical';
    tags?: Record<string, any>;
  }): Observable<ErrorEvent> {
    const errorData = {
      ...error,
      user_agent: navigator.userAgent,
      ip_address: this.getClientIP(),
      timestamp: new Date().toISOString()
    };

    return this.http.post<ErrorEvent>(`${this.apiUrl}/errors`, errorData).pipe(
      catchError(this.handleError)
    );
  }

  getErrors(filters?: {
    error_type?: string;
    severity?: string;
    resolved?: boolean;
    user_id?: string;
    account_id?: string;
    date_from?: string;
    date_to?: string;
    limit?: number;
  }): Observable<ErrorEvent[]> {
    const params: any = {};
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<ErrorEvent[]>(`${this.apiUrl}/errors`, { params }).pipe(
      tap(errors => this.errors.next(errors)),
      catchError(this.handleError)
    );
  }

  updateError(id: string, updates: Partial<ErrorEvent>): Observable<ErrorEvent> {
    return this.http.put<ErrorEvent>(`${this.apiUrl}/errors/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  resolveError(id: string, resolution?: {
    notes?: string;
    resolved_by?: string;
  }): Observable<ErrorEvent> {
    return this.http.post<ErrorEvent>(`${this.apiUrl}/errors/${id}/resolve`, resolution).pipe(
      catchError(this.handleError)
    );
  }

  assignError(id: string, assignedTo: string): Observable<ErrorEvent> {
    return this.http.post<ErrorEvent>(`${this.apiUrl}/errors/${id}/assign`, { assigned_to: assignedTo }).pipe(
      catchError(this.handleError)
    );
  }

  // Error Groups
  getErrorGroups(status?: string): Observable<ErrorGroup[]> {
    const params: any = {};
    if (status) params.status = status;
    
    return this.http.get<ErrorGroup[]>(`${this.apiUrl}/error-groups`, { params }).pipe(
      tap(groups => this.errorGroups.next(groups)),
      catchError(this.handleError)
    );
  }

  getErrorGroup(id: string): Observable<ErrorGroup> {
    return this.http.get<ErrorGroup>(`${this.apiUrl}/error-groups/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  updateErrorGroup(id: string, updates: Partial<ErrorGroup>): Observable<ErrorGroup> {
    return this.http.put<ErrorGroup>(`${this.apiUrl}/error-groups/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  resolveErrorGroup(id: string, resolution?: {
    notes?: string;
    resolved_by?: string;
  }): Observable<ErrorGroup> {
    return this.http.post<ErrorGroup>(`${this.apiUrl}/error-groups/${id}/resolve`, resolution).pipe(
      catchError(this.handleError)
    );
  }

  ignoreErrorGroup(id: string): Observable<ErrorGroup> {
    return this.http.post<ErrorGroup>(`${this.apiUrl}/error-groups/${id}/ignore`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Error Analytics
  getErrorTrends(period?: 'hour' | 'day' | 'week' | 'month'): Observable<ErrorTrend[]> {
    const params: any = {};
    if (period) params.period = period;
    
    return this.http.get<ErrorTrend[]>(`${this.apiUrl}/trends`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getErrorAnalytics(timeRange?: string): Observable<{
    total_errors: number;
    unique_errors: number;
    error_rate: number;
    errors_by_type: Record<string, number>;
    errors_by_severity: Record<string, number>;
    errors_by_browser: Record<string, number>;
    errors_by_platform: Record<string, number>;
    top_error_locations: Array<{
      url: string;
      count: number;
    }>;
    user_impact_summary: {
      total_users_affected: number;
      percentage_of_total_users: number;
      most_affected_user_segments: Array<{
        segment: string;
        count: number;
      }>;
    };
  }> {
    const params: any = {};
    if (timeRange) params.time_range = timeRange;
    
    return this.http.get<any>(`${this.apiUrl}/analytics`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Uptime Monitoring
  getUptimeChecks(): Observable<UptimeCheck[]> {
    return this.http.get<UptimeCheck[]>(`${this.apiUrl}/uptime/checks`).pipe(
      tap(checks => this.uptimeChecks.next(checks)),
      catchError(this.handleError)
    );
  }

  createUptimeCheck(check: Partial<UptimeCheck>): Observable<UptimeCheck> {
    return this.http.post<UptimeCheck>(`${this.apiUrl}/uptime/checks`, check).pipe(
      catchError(this.handleError)
    );
  }

  updateUptimeCheck(id: string, updates: Partial<UptimeCheck>): Observable<UptimeCheck> {
    return this.http.put<UptimeCheck>(`${this.apiUrl}/uptime/checks/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  deleteUptimeCheck(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/uptime/checks/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  testUptimeCheck(id: string): Observable<{
    success: boolean;
    response_time_ms: number;
    status_code?: number;
    error_message?: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/uptime/checks/${id}/test`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Uptime Events
  getUptimeEvents(checkId?: string, status?: string): Observable<UptimeEvent[]> {
    const params: any = {};
    if (checkId) params.check_id = checkId;
    if (status) params.status = status;
    
    return this.http.get<UptimeEvent[]>(`${this.apiUrl}/uptime/events`, { params }).pipe(
      tap(events => this.uptimeEvents.next(events)),
      catchError(this.handleError)
    );
  }

  getUptimeReport(checkId?: string, period?: 'day' | 'week' | 'month'): Observable<UptimeReport> {
    const params: any = {};
    if (checkId) params.check_id = checkId;
    if (period) params.period = period;
    
    return this.http.get<UptimeReport>(`${this.apiUrl}/uptime/report`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Error Notification Rules
  getErrorNotificationRules(): Observable<ErrorNotificationRule[]> {
    return this.http.get<ErrorNotificationRule[]>(`${this.apiUrl}/notification-rules`).pipe(
      catchError(this.handleError)
    );
  }

  createErrorNotificationRule(rule: Partial<ErrorNotificationRule>): Observable<ErrorNotificationRule> {
    return this.http.post<ErrorNotificationRule>(`${this.apiUrl}/notification-rules`, rule).pipe(
      catchError(this.handleError)
    );
  }

  updateErrorNotificationRule(id: string, updates: Partial<ErrorNotificationRule>): Observable<ErrorNotificationRule> {
    return this.http.put<ErrorNotificationRule>(`${this.apiUrl}/notification-rules/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  deleteErrorNotificationRule(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/notification-rules/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  // Error Search and Filtering
  searchErrors(query: string, filters?: {
    error_type?: string;
    severity?: string;
    date_from?: string;
    date_to?: string;
  }): Observable<ErrorEvent[]> {
    const params: any = { q: query };
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<ErrorEvent[]>(`${this.apiUrl}/errors/search`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Error Context Management
  addErrorContext(errorId: string, context: Record<string, any>): Observable<ErrorEvent> {
    return this.http.post<ErrorEvent>(`${this.apiUrl}/errors/${errorId}/context`, { context }).pipe(
      catchError(this.handleError)
    );
  }

  // Error Batching
  captureBatchErrors(errors: Array<{
    error_type: string;
    error_message: string;
    stack_trace?: string;
    context?: Record<string, any>;
    timestamp?: string;
  }>): Observable<{ captured: number; errors: string[] }> {
    return this.http.post<any>(`${this.apiUrl}/errors/batch`, { errors }).pipe(
      catchError(this.handleError)
    );
  }

  // Real-time Error Monitoring
  startRealTimeErrorMonitoring(): Observable<ErrorEvent> {
    // This would typically use WebSockets or Server-Sent Events
    return new Observable(observer => {
      const eventSource = new EventSource(`${this.apiUrl}/realtime/errors`);
      
      eventSource.onmessage = (event) => {
        try {
          const errorData = JSON.parse(event.data);
          observer.next(errorData);
        } catch (error) {
          console.error('Error parsing real-time error data:', error);
        }
      };
      
      eventSource.onerror = (error) => {
        console.error('Real-time error monitoring error:', error);
        observer.error(error);
      };
      
      return () => {
        eventSource.close();
      };
    });
  }

  // Client-side Error Tracking
  setupGlobalErrorHandling(): void {
    // Capture unhandled JavaScript errors
    window.addEventListener('error', (event) => {
      this.captureError({
        error_type: 'javascript_error',
        error_message: event.message,
        stack_trace: event.error?.stack,
        url: event.filename,
        line_number: event.lineno,
        column_number: event.colno,
        context: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        },
        severity: 'high'
      }).subscribe();
    });

    // Capture unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.captureError({
        error_type: 'promise_rejection',
        error_message: event.reason?.message || 'Unhandled promise rejection',
        stack_trace: event.reason?.stack,
        context: {
          reason: event.reason
        },
        severity: 'medium'
      }).subscribe();
    });
  }

  // Performance Error Tracking
  trackPerformanceError(metric: string, value: number, threshold: number): void {
    if (value > threshold) {
      this.captureError({
        error_type: 'performance_issue',
        error_message: `${metric} exceeded threshold: ${value} > ${threshold}`,
        context: {
          metric,
          value,
          threshold
        },
        severity: value > threshold * 2 ? 'high' : 'medium'
      }).subscribe();
    }
  }

  // Streams
  getErrorsStream(): Observable<ErrorEvent[]> {
    return this.errors.asObservable();
  }

  getErrorGroupsStream(): Observable<ErrorGroup[]> {
    return this.errorGroups.asObservable();
  }

  getUptimeChecksStream(): Observable<UptimeCheck[]> {
    return this.uptimeChecks.asObservable();
  }

  getUptimeEventsStream(): Observable<UptimeEvent[]> {
    return this.uptimeEvents.asObservable();
  }

  // Helper Methods
  private initializeErrorTracking(): void {
    // Load initial data
    this.getErrors({ resolved: false, limit: 100 }).subscribe();
    this.getErrorGroups('active').subscribe();
    this.getUptimeChecks().subscribe();
    this.getUptimeEvents({ resolved: false }).subscribe();
    
    // Set up global error handling
    this.setupGlobalErrorHandling();
  }

  private getClientIP(): string {
    // In a real implementation, this would come from a server-side service
    return 'unknown';
  }

  generateErrorSignature(error: {
    error_type: string;
    error_message: string;
    stack_trace?: string;
  }): string {
    const signature = `${error.error_type}:${error.error_message}`;
    const hash = this.simpleHash(signature);
    return hash;
  }

  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(16);
  }

  calculateErrorSeverity(error: {
    error_type: string;
    error_message: string;
    user_impact?: number;
  }): 'low' | 'medium' | 'high' | 'critical' {
    // Auto-calculate severity based on error type and impact
    const criticalTypes = ['javascript_error', 'security_error', 'database_error'];
    const highTypes = ['api_error', 'network_error', 'performance_issue'];
    
    if (criticalTypes.includes(error.error_type)) {
      return 'critical';
    } else if (highTypes.includes(error.error_type)) {
      return 'high';
    } else if (error.user_impact && error.user_impact > 10) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  formatUptime(uptime: number): string {
    return `${uptime.toFixed(2)}%`;
  }

  formatDuration(minutes: number): string {
    if (minutes < 60) {
      return `${minutes}m`;
    } else if (minutes < 1440) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      return `${hours}h ${mins}m`;
    } else {
      const days = Math.floor(minutes / 1440);
      const hours = Math.floor((minutes % 1440) / 60);
      return `${days}d ${hours}h`;
    }
  }

  getSeverityColor(severity: string): string {
    const colors = {
      low: '#10b981',
      medium: '#f59e0b',
      high: '#ef4444',
      critical: '#7c3aed'
    };
    return colors[severity as keyof typeof colors] || '#6b7280';
  }

  getStatusColor(status: string): string {
    const colors = {
      up: '#10b981',
      down: '#ef4444',
      degraded: '#f59e0b',
      active: '#3b82f6',
      resolved: '#6b7280',
      ignored: '#6b7280'
    };
    return colors[status as keyof typeof colors] || '#6b7280';
  }

  private handleError(error: any): Observable<never> {
    console.error('Error Tracking Service Error:', error);
    return throwError(() => error);
  }
}
