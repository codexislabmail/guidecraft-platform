import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface Alert {
  id: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  description?: string;
  threshold: number;
  current_value: number;
  service: string;
  metric_name?: string;
  triggered_at: string;
  resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
  acknowledged: boolean;
  acknowledged_at?: string;
  acknowledged_by?: string;
  escalation_level: number;
  auto_resolve: boolean;
  tags: Record<string, any>;
}

export interface AlertRule {
  id: string;
  name: string;
  description?: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  service: string;
  metric_name: string;
  threshold: number;
  comparison: 'greater_than' | 'less_than' | 'equals' | 'not_equals';
  evaluation_window: number; // in minutes
  consecutive_violations: number;
  enabled: boolean;
  auto_resolve: boolean;
  auto_resolve_after: number; // in minutes
  escalation_rules: Array<{
    level: number;
    wait_time: number; // in minutes
    severity: string;
    notify_channels: string[];
  }>;
  notification_channels: string[];
  tags: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface NotificationChannel {
  id: string;
  name: string;
  type: 'email' | 'slack' | 'webhook' | 'sms' | 'pagerduty';
  configuration: Record<string, any>;
  enabled: boolean;
  rate_limit_per_hour: number;
  last_sent?: string;
  created_at: string;
  updated_at: string;
}

export interface MonitoringDashboard {
  id: string;
  name: string;
  description?: string;
  widgets: Array<{
    id: string;
    type: 'metric' | 'chart' | 'table' | 'alert' | 'status';
    title: string;
    query: string;
    visualization: {
      chart_type?: string;
      time_range?: string;
      aggregation?: string;
      group_by?: string;
    };
    position: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    refresh_interval?: number; // in seconds
  }>;
  layout: {
    columns: number;
    row_height: number;
  };
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface SystemMetrics {
  timestamp: string;
  services: Array<{
    name: string;
    status: 'healthy' | 'degraded' | 'unhealthy' | 'down';
    response_time_ms: number;
    cpu_usage_percentage: number;
    memory_usage_percentage: number;
    disk_usage_percentage: number;
    active_connections: number;
    error_rate_percentage: number;
    uptime_percentage: number;
  }>;
  infrastructure: {
    load_balancer: {
      active_nodes: number;
      total_nodes: number;
      requests_per_second: number;
      average_response_time: number;
    };
    database: {
      connections: number;
      query_time_ms: number;
      cache_hit_rate: number;
      disk_usage: number;
    };
    cache: {
      hit_rate: number;
      memory_usage: number;
      eviction_rate: number;
    };
  };
  application: {
    active_users: number;
    requests_per_minute: number;
    error_rate: number;
    average_response_time: number;
    conversion_rate: number;
  };
}

export interface Incident {
  id: string;
  title: string;
  description?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved' | 'closed';
  impact: 'none' | 'minor' | 'major' | 'critical';
  service: string;
  started_at: string;
  resolved_at?: string;
  duration_minutes?: number;
  cause?: string;
  resolution?: string;
  post_mortem?: string;
  assignee?: string;
  reporter: string;
  tags: Record<string, any>;
  timeline: Array<{
    timestamp: string;
    event: string;
    description: string;
    user?: string;
  }>;
  affected_services: string[];
  related_alerts: string[];
}

@Injectable({
  providedIn: 'root'
})
export class MonitoringService {
  private readonly apiUrl = '/api/monitoring';
  private alerts = new BehaviorSubject<Alert[]>([]);
  private activeIncidents = new BehaviorSubject<Incident[]>([]);
  private systemMetrics = new BehaviorSubject<SystemMetrics | null>(null);
  private alertRules = new BehaviorSubject<AlertRule[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {
    this.initializeMonitoring();
  }

  // Alert Management
  getAlerts(filters?: {
    severity?: string;
    service?: string;
    resolved?: boolean;
    acknowledged?: boolean;
    date_from?: string;
    date_to?: string;
  }): Observable<Alert[]> {
    const params: any = {};
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<Alert[]>(`${this.apiUrl}/alerts`, { params }).pipe(
      tap(alerts => this.alerts.next(alerts)),
      catchError(this.handleError)
    );
  }

  createAlert(alert: Partial<Alert>): Observable<Alert> {
    return this.http.post<Alert>(`${this.apiUrl}/alerts`, alert).pipe(
      catchError(this.handleError)
    );
  }

  updateAlert(id: string, updates: Partial<Alert>): Observable<Alert> {
    return this.http.put<Alert>(`${this.apiUrl}/alerts/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  acknowledgeAlert(id: string, acknowledgedBy: string, notes?: string): Observable<Alert> {
    return this.http.post<Alert>(`${this.apiUrl}/alerts/${id}/acknowledge`, {
      acknowledged_by: acknowledgedBy,
      notes
    }).pipe(
      catchError(this.handleError)
    );
  }

  resolveAlert(id: string, resolvedBy: string, resolution?: string): Observable<Alert> {
    return this.http.post<Alert>(`${this.apiUrl}/alerts/${id}/resolve`, {
      resolved_by: resolvedBy,
      resolution
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Alert Rules Management
  getAlertRules(enabledOnly?: boolean): Observable<AlertRule[]> {
    const params: any = {};
    if (enabledOnly) params.enabled_only = true;
    
    return this.http.get<AlertRule[]>(`${this.apiUrl}/alert-rules`, { params }).pipe(
      tap(rules => this.alertRules.next(rules)),
      catchError(this.handleError)
    );
  }

  createAlertRule(rule: Partial<AlertRule>): Observable<AlertRule> {
    return this.http.post<AlertRule>(`${this.apiUrl}/alert-rules`, rule).pipe(
      catchError(this.handleError)
    );
  }

  updateAlertRule(id: string, updates: Partial<AlertRule>): Observable<AlertRule> {
    return this.http.put<AlertRule>(`${this.apiUrl}/alert-rules/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  deleteAlertRule(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/alert-rules/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  testAlertRule(ruleId: string): Observable<{
    triggered: boolean;
    current_value: number;
    threshold: number;
    message: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/alert-rules/${ruleId}/test`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Notification Channels
  getNotificationChannels(): Observable<NotificationChannel[]> {
    return this.http.get<NotificationChannel[]>(`${this.apiUrl}/notification-channels`).pipe(
      catchError(this.handleError)
    );
  }

  createNotificationChannel(channel: Partial<NotificationChannel>): Observable<NotificationChannel> {
    return this.http.post<NotificationChannel>(`${this.apiUrl}/notification-channels`, channel).pipe(
      catchError(this.handleError)
    );
  }

  updateNotificationChannel(id: string, updates: Partial<NotificationChannel>): Observable<NotificationChannel> {
    return this.http.put<NotificationChannel>(`${this.apiUrl}/notification-channels/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  testNotificationChannel(channelId: string): Observable<{
    success: boolean;
    message: string;
    delivered_at?: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/notification-channels/${channelId}/test`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // System Metrics
  getSystemMetrics(timeRange?: '5m' | '15m' | '1h' | '6h' | '24h' | '7d'): Observable<SystemMetrics> {
    const params: any = {};
    if (timeRange) params.time_range = timeRange;
    
    return this.http.get<SystemMetrics>(`${this.apiUrl}/metrics`, { params }).pipe(
      tap(metrics => this.systemMetrics.next(metrics)),
      catchError(this.handleError)
    );
  }

  getServiceMetrics(service: string, timeRange?: string): Observable<{
    timestamp: string;
    metrics: Array<{
      name: string;
      value: number;
      unit: string;
    }>;
  }[]> {
    const params: any = { service };
    if (timeRange) params.time_range = timeRange;
    
    return this.http.get<any[]>(`${this.apiUrl}/metrics/${service}`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getMetricHistory(metricName: string, timeRange?: string, aggregation?: string): Observable<Array<{
    timestamp: string;
    value: number;
  }>> {
    const params: any = { metric: metricName };
    if (timeRange) params.time_range = timeRange;
    if (aggregation) params.aggregation = aggregation;
    
    return this.http.get<any[]>(`${this.apiUrl}/metrics/history`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Incident Management
  getIncidents(status?: string, severity?: string): Observable<Incident[]> {
    const params: any = {};
    if (status) params.status = status;
    if (severity) params.severity = severity;
    
    return this.http.get<Incident[]>(`${this.apiUrl}/incidents`, { params }).pipe(
      tap(incidents => this.activeIncidents.next(incidents)),
      catchError(this.handleError)
    );
  }

  createIncident(incident: Partial<Incident>): Observable<Incident> {
    return this.http.post<Incident>(`${this.apiUrl}/incidents`, incident).pipe(
      catchError(this.handleError)
    );
  }

  updateIncident(id: string, updates: Partial<Incident>): Observable<Incident> {
    return this.http.put<Incident>(`${this.apiUrl}/incidents/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  addIncidentTimelineEntry(incidentId: string, entry: {
    event: string;
    description: string;
    user?: string;
  }): Observable<Incident> {
    return this.http.post<Incident>(`${this.apiUrl}/incidents/${incidentId}/timeline`, entry).pipe(
      catchError(this.handleError)
    );
  }

  // Monitoring Dashboards
  getMonitoringDashboards(): Observable<MonitoringDashboard[]> {
    return this.http.get<MonitoringDashboard[]>(`${this.apiUrl}/dashboards`).pipe(
      catchError(this.handleError)
    );
  }

  getMonitoringDashboard(id: string): Observable<MonitoringDashboard> {
    return this.http.get<MonitoringDashboard>(`${this.apiUrl}/dashboards/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  createMonitoringDashboard(dashboard: Partial<MonitoringDashboard>): Observable<MonitoringDashboard> {
    return this.http.post<MonitoringDashboard>(`${this.apiUrl}/dashboards`, dashboard).pipe(
      catchError(this.handleError)
    );
  }

  updateMonitoringDashboard(id: string, updates: Partial<MonitoringDashboard>): Observable<MonitoringDashboard> {
    return this.http.put<MonitoringDashboard>(`${this.apiUrl}/dashboards/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  getDashboardData(dashboardId: string, timeRange?: string): Observable<Record<string, any>> {
    const params: any = {};
    if (timeRange) params.time_range = timeRange;
    
    return this.http.get<Record<string, any>>(`${this.apiUrl}/dashboards/${dashboardId}/data`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Health Checks
  getSystemHealth(): Observable<{
    overall_status: 'healthy' | 'degraded' | 'unhealthy';
    services: Array<{
      name: string;
      status: string;
      response_time_ms: number;
      last_check: string;
    }>;
    dependencies: Array<{
      name: string;
      type: string;
      status: string;
      response_time_ms: number;
    }>;
  }> {
    return this.http.get<any>(`${this.apiUrl}/health`).pipe(
      catchError(this.handleError)
    );
  }

  getServiceHealth(serviceName: string): Observable<{
    status: string;
    response_time_ms: number;
    cpu_usage: number;
    memory_usage: number;
    disk_usage: number;
    active_connections: number;
    error_rate: number;
    uptime: number;
    last_check: string;
  }> {
    return this.http.get<any>(`${this.apiUrl}/health/${serviceName}`).pipe(
      catchError(this.handleError)
    );
  }

  // Performance Monitoring
  getPerformanceMetrics(timeRange?: string): Observable<{
    response_time_percentiles: Array<{
      percentile: number;
      value: number;
    }>;
    throughput: Array<{
      timestamp: string;
      requests_per_second: number;
    }>;
    error_rate: Array<{
      timestamp: string;
      rate: number;
    }>;
    top_slow_endpoints: Array<{
      endpoint: string;
      average_response_time: number;
      request_count: number;
    }>;
  }> {
    const params: any = {};
    if (timeRange) params.time_range = timeRange;
    
    return this.http.get<any>(`${this.apiUrl}/performance`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Anomaly Detection
  getAnomalies(timeRange?: string): Observable<Array<{
    id: string;
    metric_name: string;
    anomaly_type: 'spike' | 'drop' | 'pattern_change';
    severity: 'low' | 'medium' | 'high';
    detected_at: string;
    description: string;
    expected_value: number;
    actual_value: number;
    confidence_score: number;
  }>> {
    const params: any = {};
    if (timeRange) params.time_range = timeRange;
    
    return this.http.get<any[]>(`${this.apiUrl}/anomalies`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Monitoring Configuration
  getMonitoringConfiguration(): Observable<{
    data_retention_days: number;
    alert_evaluation_interval: number; // in seconds
    max_incidents_per_day: number;
    auto_escalation_enabled: boolean;
    maintenance_windows: Array<{
      start_time: string;
      end_time: string;
      services: string[];
      suppress_alerts: boolean;
    }>;
  }> {
    return this.http.get<any>(`${this.apiUrl}/configuration`).pipe(
      catchError(this.handleError)
    );
  }

  updateMonitoringConfiguration(config: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/configuration`, config).pipe(
      catchError(this.handleError)
    );
  }

  // Real-time Monitoring
  startRealTimeMonitoring(): Observable<any> {
    // This would typically use WebSockets or Server-Sent Events
    return new Observable(observer => {
      const eventSource = new EventSource(`${this.apiUrl}/realtime`);
      
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          observer.next(data);
        } catch (error) {
          console.error('Error parsing real-time data:', error);
        }
      };
      
      eventSource.onerror = (error) => {
        console.error('Real-time monitoring error:', error);
        observer.error(error);
      };
      
      return () => {
        eventSource.close();
      };
    });
  }

  // Streams
  getAlertsStream(): Observable<Alert[]> {
    return this.alerts.asObservable();
  }

  getActiveIncidentsStream(): Observable<Incident[]> {
    return this.activeIncidents.asObservable();
  }

  getSystemMetricsStream(): Observable<SystemMetrics | null> {
    return this.systemMetrics.asObservable();
  }

  getAlertRulesStream(): Observable<AlertRule[]> {
    return this.alertRules.asObservable();
  }

  // Helper Methods
  private initializeMonitoring(): void {
    // Load initial data
    this.getAlerts().subscribe();
    this.getAlertRules(true).subscribe();
    this.getSystemMetrics().subscribe();
    this.getIncidents('investigating', 'high').subscribe();
  }

  calculateAlertScore(alert: Alert): number {
    const severityScores = { low: 1, medium: 2, high: 3, critical: 4 };
    const baseScore = severityScores[alert.severity] || 1;
    
    // Factor in age and escalation level
    const ageHours = (Date.now() - new Date(alert.triggered_at).getTime()) / (1000 * 60 * 60);
    const ageMultiplier = Math.min(2, 1 + (ageHours / 24)); // Max 2x for age
    
    const escalationMultiplier = 1 + (alert.escalation_level * 0.5);
    
    return Math.round(baseScore * ageMultiplier * escalationMultiplier * 10);
  }

  getIncidentImpactLevel(incident: Incident): number {
    const impactScores = { none: 0, minor: 1, major: 2, critical: 3 };
    const severityScores = { low: 1, medium: 2, high: 3, critical: 4 };
    
    const impactScore = impactScores[incident.impact] || 0;
    const severityScore = severityScores[incident.severity] || 1;
    
    return impactScore * severityScore;
  }

  formatUptime(uptime: number): string {
    return `${uptime.toFixed(2)}%`;
  }

  formatResponseTime(ms: number): string {
    if (ms < 1000) {
      return `${ms}ms`;
    } else {
      return `${(ms / 1000).toFixed(2)}s`;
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
      healthy: '#10b981',
      degraded: '#f59e0b',
      unhealthy: '#ef4444',
      down: '#7c3aed',
      investigating: '#3b82f6',
      identified: '#f59e0b',
      monitoring: '#10b981',
      resolved: '#6b7280',
      closed: '#6b7280'
    };
    return colors[status as keyof typeof colors] || '#6b7280';
  }

  private handleError(error: any): Observable<never> {
    console.error('Monitoring Service Error:', error);
    return throwError(() => error);
  }
}
