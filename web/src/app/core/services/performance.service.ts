import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface PerformanceMetric {
  id: string;
  account_id: string;
  metric_type: string;
  metric_name: string;
  metric_value: number;
  metric_unit?: string;
  tags: any;
  timestamp: string;
  created_at: string;
}

export interface CDNCacheStatus {
  id: string;
  resource_url: string;
  cache_key: string;
  cache_status: 'hit' | 'miss' | 'bypass' | 'error';
  response_time_ms?: number;
  cache_age_seconds?: number;
  edge_location?: string;
  timestamp: string;
}

export interface QueryPerformance {
  id: string;
  query_hash: string;
  query_text?: string;
  execution_time_ms: number;
  rows_returned?: number;
  rows_examined?: number;
  index_usage?: any;
  slow_query: boolean;
  timestamp: string;
}

export interface APIPerformance {
  id: string;
  endpoint: string;
  method: string;
  response_time_ms: number;
  status_code: number;
  request_size_bytes?: number;
  response_size_bytes?: number;
  user_id?: string;
  account_id?: string;
  timestamp: string;
}

export interface ErrorLog {
  id: string;
  error_type: string;
  error_message: string;
  stack_trace?: string;
  context: any;
  user_id?: string;
  account_id?: string;
  session_id?: string;
  ip_address?: string;
  user_agent?: string;
  timestamp: string;
  resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
}

export interface SystemHealth {
  id: string;
  service_name: string;
  status: 'healthy' | 'degraded' | 'unhealthy' | 'down';
  response_time_ms?: number;
  cpu_usage_percentage?: number;
  memory_usage_percentage?: number;
  disk_usage_percentage?: number;
  active_connections?: number;
  error_rate_percentage?: number;
  uptime_percentage?: number;
  last_check: string;
}

export interface CachePerformance {
  id: string;
  cache_type: 'redis' | 'memory' | 'cdn' | 'database';
  operation: 'get' | 'set' | 'delete' | 'clear';
  key_pattern?: string;
  hit: boolean;
  response_time_ms?: number;
  cache_size_bytes?: number;
  timestamp: string;
}

export interface PerformanceSummary {
  total_requests: number;
  average_response_time: number;
  error_rate: number;
  cache_hit_rate: number;
  slow_queries: number;
  system_health_score: number;
  uptime_percentage: number;
}

export interface PerformanceAlert {
  id: string;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  threshold: number;
  current_value: number;
  service: string;
  triggered_at: string;
  resolved: boolean;
  resolved_at?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PerformanceService {
  private readonly apiUrl = '/api/performance';
  private performanceMetrics = new BehaviorSubject<PerformanceMetric[]>([]);
  private systemHealth = new BehaviorSubject<SystemHealth[]>([]);
  private performanceAlerts = new BehaviorSubject<PerformanceAlert[]>([]);
  private performanceSummary = new BehaviorSubject<PerformanceSummary | null>(null);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // Performance Metrics Management
  recordPerformanceMetric(metric: {
    account_id: string;
    metric_type: string;
    metric_name: string;
    metric_value: number;
    metric_unit?: string;
    tags?: any;
  }): Observable<PerformanceMetric> {
    return this.http.post<PerformanceMetric>(`${this.apiUrl}/metrics`, metric).pipe(
      catchError(this.handleError)
    );
  }

  getPerformanceMetrics(accountId: string, filters?: {
    metric_type?: string;
    date_from?: string;
    date_to?: string;
    limit?: number;
  }): Observable<PerformanceMetric[]> {
    const params: any = { account_id: accountId };
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<PerformanceMetric[]>(`${this.apiUrl}/metrics`, { params }).pipe(
      tap(metrics => this.performanceMetrics.next(metrics)),
      catchError(this.handleError)
    );
  }

  getPerformanceSummary(accountId: string, period?: 'hour' | 'day' | 'week' | 'month'): Observable<PerformanceSummary> {
    const params: any = { account_id: accountId };
    if (period) params.period = period;
    
    return this.http.get<PerformanceSummary>(`${this.apiUrl}/summary`, { params }).pipe(
      tap(summary => this.performanceSummary.next(summary)),
      catchError(this.handleError)
    );
  }

  // CDN Performance
  recordCDNCacheStatus(status: {
    resource_url: string;
    cache_key: string;
    cache_status: 'hit' | 'miss' | 'bypass' | 'error';
    response_time_ms?: number;
    cache_age_seconds?: number;
    edge_location?: string;
  }): Observable<CDNCacheStatus> {
    return this.http.post<CDNCacheStatus>(`${this.apiUrl}/cdn/cache-status`, status).pipe(
      catchError(this.handleError)
    );
  }

  getCDNPerformance(filters?: {
    date_from?: string;
    date_to?: string;
    cache_status?: string;
  }): Observable<CDNCacheStatus[]> {
    const params: any = {};
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<CDNCacheStatus[]>(`${this.apiUrl}/cdn/performance`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getCDNCacheHitRate(period?: 'hour' | 'day' | 'week'): Observable<{
    hit_rate: number;
    total_requests: number;
    cache_hits: number;
    period: string;
  }> {
    const params: any = {};
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/cdn/hit-rate`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Query Performance
  recordQueryPerformance(query: {
    query_hash: string;
    query_text?: string;
    execution_time_ms: number;
    rows_returned?: number;
    rows_examined?: number;
    index_usage?: any;
  }): Observable<QueryPerformance> {
    return this.http.post<QueryPerformance>(`${this.apiUrl}/queries/performance`, query).pipe(
      catchError(this.handleError)
    );
  }

  getSlowQueries(thresholdMs?: number, limit?: number): Observable<QueryPerformance[]> {
    const params: any = {};
    if (thresholdMs) params.threshold_ms = thresholdMs;
    if (limit) params.limit = limit;
    
    return this.http.get<QueryPerformance[]>(`${this.apiUrl}/queries/slow`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getQueryPerformanceStats(period?: 'hour' | 'day' | 'week'): Observable<{
    avg_execution_time: number;
    max_execution_time: number;
    total_queries: number;
    slow_queries: number;
    most_common_queries: Array<{
      query_hash: string;
      count: number;
      avg_time: number;
    }>;
  }> {
    const params: any = {};
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/queries/stats`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // API Performance
  recordAPIPerformance(performance: {
    endpoint: string;
    method: string;
    response_time_ms: number;
    status_code: number;
    request_size_bytes?: number;
    response_size_bytes?: number;
    user_id?: string;
    account_id?: string;
  }): Observable<APIPerformance> {
    return this.http.post<APIPerformance>(`${this.apiUrl}/api/performance`, performance).pipe(
      catchError(this.handleError)
    );
  }

  getAPIPerformance(filters?: {
    endpoint?: string;
    method?: string;
    status_code?: number;
    account_id?: string;
    date_from?: string;
    date_to?: string;
  }): Observable<APIPerformance[]> {
    const params: any = {};
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<APIPerformance[]>(`${this.apiUrl}/api/performance`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getAPIPerformanceStats(period?: 'hour' | 'day' | 'week'): Observable<{
    total_requests: number;
    average_response_time: number;
    p95_response_time: number;
    p99_response_time: number;
    error_rate: number;
    status_code_distribution: Record<string, number>;
    top_endpoints: Array<{
      endpoint: string;
      count: number;
      avg_time: number;
    }>;
  }> {
    const params: any = {};
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/api/stats`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Error Tracking
  recordError(error: {
    error_type: string;
    error_message: string;
    stack_trace?: string;
    context?: any;
    user_id?: string;
    account_id?: string;
    session_id?: string;
    ip_address?: string;
    user_agent?: string;
  }): Observable<ErrorLog> {
    return this.http.post<ErrorLog>(`${this.apiUrl}/errors`, error).pipe(
      catchError(this.handleError)
    );
  }

  getErrorLogs(filters?: {
    error_type?: string;
    resolved?: boolean;
    account_id?: string;
    date_from?: string;
    date_to?: string;
  }): Observable<ErrorLog[]> {
    const params: any = {};
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<ErrorLog[]>(`${this.apiUrl}/errors`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  resolveError(errorId: string, resolution?: {
    notes?: string;
    resolved_by?: string;
  }): Observable<ErrorLog> {
    return this.http.post<ErrorLog>(`${this.apiUrl}/errors/${errorId}/resolve`, resolution).pipe(
      catchError(this.handleError)
    );
  }

  getErrorStats(period?: 'hour' | 'day' | 'week'): Observable<{
    total_errors: number;
    error_rate: number;
    errors_by_type: Record<string, number>;
    errors_by_hour: Array<{
      hour: string;
      count: number;
    }>;
    top_errors: Array<{
      error_type: string;
      count: number;
      last_occurrence: string;
    }>;
  }> {
    const params: any = {};
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/errors/stats`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // System Health
  getSystemHealth(): Observable<SystemHealth[]> {
    return this.http.get<SystemHealth[]>(`${this.apiUrl}/health`).pipe(
      tap(health => this.systemHealth.next(health)),
      catchError(this.handleError)
    );
  }

  getSystemHealthScore(): Observable<{
    overall_score: number;
    service_scores: Record<string, number>;
    uptime_percentage: number;
    last_updated: string;
  }> {
    return this.http.get<any>(`${this.apiUrl}/health/score`).pipe(
      catchError(this.handleError)
    );
  }

  // Cache Performance
  recordCachePerformance(performance: {
    cache_type: 'redis' | 'memory' | 'cdn' | 'database';
    operation: 'get' | 'set' | 'delete' | 'clear';
    key_pattern?: string;
    hit: boolean;
    response_time_ms?: number;
    cache_size_bytes?: number;
  }): Observable<CachePerformance> {
    return this.http.post<CachePerformance>(`${this.apiUrl}/cache/performance`, performance).pipe(
      catchError(this.handleError)
    );
  }

  getCachePerformance(cacheType?: string, period?: 'hour' | 'day' | 'week'): Observable<CachePerformance[]> {
    const params: any = {};
    if (cacheType) params.cache_type = cacheType;
    if (period) params.period = period;
    
    return this.http.get<CachePerformance[]>(`${this.apiUrl}/cache/performance`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getCacheStats(cacheType?: string): Observable<{
    hit_rate: number;
    miss_rate: number;
    average_response_time: number;
    total_operations: number;
    cache_size: number;
    eviction_rate: number;
  }> {
    const params: any = {};
    if (cacheType) params.cache_type = cacheType;
    
    return this.http.get<any>(`${this.apiUrl}/cache/stats`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Performance Alerts
  getPerformanceAlerts(resolved?: boolean): Observable<PerformanceAlert[]> {
    const params: any = {};
    if (resolved !== undefined) params.resolved = resolved;
    
    return this.http.get<PerformanceAlert[]>(`${this.apiUrl}/alerts`, { params }).pipe(
      tap(alerts => this.performanceAlerts.next(alerts)),
      catchError(this.handleError)
    );
  }

  createPerformanceAlert(alert: {
    alert_type: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    threshold: number;
    service: string;
    message: string;
  }): Observable<PerformanceAlert> {
    return this.http.post<PerformanceAlert>(`${this.apiUrl}/alerts`, alert).pipe(
      catchError(this.handleError)
    );
  }

  resolveAlert(alertId: string): Observable<PerformanceAlert> {
    return this.http.post<PerformanceAlert>(`${this.apiUrl}/alerts/${alertId}/resolve`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Performance Optimization
  optimizeDatabaseQueries(): Observable<{
    recommendations: Array<{
      query_hash: string;
      issue: string;
      recommendation: string;
      estimated_improvement: number;
    }>;
    executed_optimizations: Array<{
      optimization_type: string;
      query_hash: string;
      improvement: number;
    }>;
  }> {
    return this.http.post<any>(`${this.apiUrl}/optimize/database`, {}).pipe(
      catchError(this.handleError)
    );
  }

  optimizeCacheStrategy(): Observable<{
    recommendations: Array<{
      cache_type: string;
      key_pattern: string;
      issue: string;
      recommendation: string;
    }>;
    cache_hit_rate_improvement: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/optimize/cache`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // CDN Optimization
  purgeCDNCache(patterns?: string[]): Observable<{
    purge_id: string;
    status: string;
    estimated_completion: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/cdn/purge`, { patterns }).pipe(
      catchError(this.handleError)
    );
  }

  getCDNConfiguration(): Observable<{
    provider: string;
    cache_ttl_settings: Record<string, number>;
    compression_enabled: boolean;
    image_optimization: boolean;
    edge_locations: string[];
  }> {
    return this.http.get<any>(`${this.apiUrl}/cdn/configuration`).pipe(
      catchError(this.handleError)
    );
  }

  updateCDNConfiguration(config: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/cdn/configuration`, config).pipe(
      catchError(this.handleError)
    );
  }

  // Lazy Loading and Image Optimization
  getImageOptimizationSettings(): Observable<{
    lazy_loading_enabled: boolean;
    image_compression_quality: number;
    webp_conversion: boolean;
    responsive_images: boolean;
    cdn_integration: boolean;
  }> {
    return this.http.get<any>(`${this.apiUrl}/image-optimization/settings`).pipe(
      catchError(this.handleError)
    );
  }

  updateImageOptimizationSettings(settings: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/image-optimization/settings`, settings).pipe(
      catchError(this.handleError)
    );
  }

  // Streams
  getPerformanceMetricsStream(): Observable<PerformanceMetric[]> {
    return this.performanceMetrics.asObservable();
  }

  getSystemHealthStream(): Observable<SystemHealth[]> {
    return this.systemHealth.asObservable();
  }

  getPerformanceAlertsStream(): Observable<PerformanceAlert[]> {
    return this.performanceAlerts.asObservable();
  }

  getPerformanceSummaryStream(): Observable<PerformanceSummary | null> {
    return this.performanceSummary.asObservable();
  }

  // Real-time Monitoring
  startRealTimeMonitoring(accountId: string): Observable<any> {
    // This would typically use WebSockets or Server-Sent Events
    // For now, return a mock implementation
    return new Observable(observer => {
      const interval = setInterval(() => {
        this.getPerformanceSummary(accountId).subscribe({
          next: summary => observer.next({ type: 'summary', data: summary }),
          error: error => observer.error(error)
        });
        
        this.getSystemHealth().subscribe({
          next: health => observer.next({ type: 'health', data: health }),
          error: error => observer.error(error)
        });
      }, 10000); // Update every 10 seconds

      return () => clearInterval(interval);
    });
  }

  // Helper Methods
  calculatePerformanceScore(metrics: PerformanceMetric[]): number {
    if (!metrics.length) return 0;
    
    const weights = {
      'page_load': 0.3,
      'api_response': 0.4,
      'database_query': 0.2,
      'cache_hit': 0.1
    };
    
    let totalScore = 0;
    let totalWeight = 0;
    
    const groupedMetrics = metrics.reduce((acc, metric) => {
      if (!acc[metric.metric_type]) {
        acc[metric.metric_type] = [];
      }
      acc[metric.metric_type].push(metric);
      return acc;
    }, {} as Record<string, PerformanceMetric[]>);
    
    Object.entries(groupedMetrics).forEach(([type, typeMetrics]) => {
      const weight = weights[type as keyof typeof weights] || 0.1;
      const avgValue = typeMetrics.reduce((sum, m) => sum + m.metric_value, 0) / typeMetrics.length;
      
      // Normalize to 0-100 scale (lower is better for response times, higher for hit rates)
      let normalizedValue = 0;
      if (type === 'cache_hit') {
        normalizedValue = Math.min(100, avgValue);
      } else {
        normalizedValue = Math.max(0, 100 - (avgValue / 10)); // Assuming ms, penalize higher values
      }
      
      totalScore += normalizedValue * weight;
      totalWeight += weight;
    });
    
    return totalWeight > 0 ? Math.round(totalScore / totalWeight) : 0;
  }

  getPerformanceTrend(metrics: PerformanceMetric[], period: 'hour' | 'day' | 'week'): Array<{
    period: string;
    value: number;
    trend: 'up' | 'down' | 'stable';
  }> {
    // Group metrics by time period
    const grouped = metrics.reduce((acc, metric) => {
      const key = this.getTimeBucket(metric.timestamp, period);
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(metric);
      return acc;
    }, {} as Record<string, PerformanceMetric[]>);
    
    return Object.entries(grouped).map(([period, periodMetrics]) => {
      const avgValue = periodMetrics.reduce((sum, m) => sum + m.metric_value, 0) / periodMetrics.length;
      
      // Calculate trend (simplified)
      const periods = Object.keys(grouped).sort();
      const currentIndex = periods.indexOf(period);
      let trend: 'up' | 'down' | 'stable' = 'stable';
      
      if (currentIndex > 0) {
        const prevPeriod = periods[currentIndex - 1];
        const prevValue = grouped[prevPeriod].reduce((sum, m) => sum + m.metric_value, 0) / grouped[prevPeriod].length;
        const diff = ((avgValue - prevValue) / prevValue) * 100;
        
        if (diff > 5) trend = 'up';
        else if (diff < -5) trend = 'down';
      }
      
      return { period, value: avgValue, trend };
    });
  }

  private getTimeBucket(timestamp: string, period: 'hour' | 'day' | 'week'): string {
    const date = new Date(timestamp);
    
    switch (period) {
      case 'hour':
        return date.toISOString().slice(0, 13) + ':00:00';
      case 'day':
        return date.toISOString().slice(0, 10);
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        return weekStart.toISOString().slice(0, 10);
      default:
        return date.toISOString().slice(0, 10);
    }
  }

  private handleError(error: any): Observable<never> {
    console.error('Performance Service Error:', error);
    return throwError(() => error);
  }
}
