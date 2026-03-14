import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface IPWhitelistRule {
  id: string;
  account_id: string;
  name: string;
  ip_ranges: string[];
  description?: string;
  enabled: boolean;
  applies_to: 'all' | 'api' | 'dashboard' | 'sso';
  created_at: string;
  updated_at: string;
}

export interface APIRateLimit {
  id: string;
  account_id: string;
  name: string;
  endpoint_pattern?: string;
  method?: string;
  requests_per_minute: number;
  requests_per_hour: number;
  requests_per_day: number;
  burst_limit: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  account_id: string;
  user_id?: string;
  action: string;
  resource_type?: string;
  resource_id?: string;
  details: any;
  ip_address?: string;
  user_agent?: string;
  session_id?: string;
  created_at: string;
}

export interface SecurityIncident {
  id: string;
  account_id: string;
  incident_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description?: string;
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  detected_at: string;
  resolved_at?: string;
  resolved_by?: string;
  impact_assessment?: any;
  remediation_actions?: any;
  created_at: string;
  updated_at: string;
}

export interface SecurityMetrics {
  total_incidents: number;
  incidents_by_severity: Record<string, number>;
  incidents_by_type: Record<string, number>;
  average_resolution_time: number;
  active_incidents: number;
  blocked_requests: number;
  failed_logins: number;
  unusual_activity_count: number;
}

@Injectable({
  providedIn: 'root'
})
export class SecurityService {
  private readonly apiUrl = '/api/security';
  private securityMetrics = new BehaviorSubject<SecurityMetrics | null>(null);
  private activeIncidents = new BehaviorSubject<SecurityIncident[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // IP Whitelist Management
  getIPWhitelistRules(accountId: string): Observable<IPWhitelistRule[]> {
    return this.http.get<IPWhitelistRule[]>(`${this.apiUrl}/ip-whitelist`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  createIPWhitelistRule(rule: Partial<IPWhitelistRule>): Observable<IPWhitelistRule> {
    return this.http.post<IPWhitelistRule>(`${this.apiUrl}/ip-whitelist`, rule).pipe(
      catchError(this.handleError)
    );
  }

  updateIPWhitelistRule(id: string, rule: Partial<IPWhitelistRule>): Observable<IPWhitelistRule> {
    return this.http.put<IPWhitelistRule>(`${this.apiUrl}/ip-whitelist/${id}`, rule).pipe(
      catchError(this.handleError)
    );
  }

  deleteIPWhitelistRule(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/ip-whitelist/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  validateIPAddress(ip: string, accountId: string): Observable<{ allowed: boolean; rule?: IPWhitelistRule }> {
    return this.http.post<{ allowed: boolean; rule?: IPWhitelistRule }>(`${this.apiUrl}/ip-whitelist/validate`, {
      ip_address: ip,
      account_id: accountId
    }).pipe(
      catchError(this.handleError)
    );
  }

  // API Rate Limiting
  getAPIRateLimits(accountId: string): Observable<APIRateLimit[]> {
    return this.http.get<APIRateLimit[]>(`${this.apiUrl}/rate-limits`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  createAPIRateLimit(limit: Partial<APIRateLimit>): Observable<APIRateLimit> {
    return this.http.post<APIRateLimit>(`${this.apiUrl}/rate-limits`, limit).pipe(
      catchError(this.handleError)
    );
  }

  updateAPIRateLimit(id: string, limit: Partial<APIRateLimit>): Observable<APIRateLimit> {
    return this.http.put<APIRateLimit>(`${this.apiUrl}/rate-limits/${id}`, limit).pipe(
      catchError(this.handleError)
    );
  }

  deleteAPIRateLimit(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/rate-limits/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  checkRateLimit(endpoint: string, method: string, accountId: string): Observable<{ allowed: boolean; remaining?: number; reset_time?: string }> {
    return this.http.post<{ allowed: boolean; remaining?: number; reset_time?: string }>(`${this.apiUrl}/rate-limits/check`, {
      endpoint,
      method,
      account_id: accountId
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Audit Logs
  getAuditLogs(accountId: string, filters?: {
    user_id?: string;
    action?: string;
    resource_type?: string;
    date_from?: string;
    date_to?: string;
    limit?: number;
    offset?: number;
  }): Observable<{ logs: AuditLog[]; total: number }> {
    const params: any = { account_id: accountId };
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<{ logs: AuditLog[]; total: number }>(`${this.apiUrl}/audit-logs`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createAuditLog(log: Partial<AuditLog>): Observable<AuditLog> {
    return this.http.post<AuditLog>(`${this.apiUrl}/audit-logs`, log).pipe(
      catchError(this.handleError)
    );
  }

  exportAuditLogs(accountId: string, format: 'csv' | 'json' | 'pdf', filters?: any): Observable<Blob> {
    const params: any = { account_id: accountId, format };
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get(`${this.apiUrl}/audit-logs/export`, { 
      params, 
      responseType: 'blob' 
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Security Incidents
  getSecurityIncidents(accountId: string, status?: string): Observable<SecurityIncident[]> {
    const params: any = { account_id: accountId };
    if (status) {
      params.status = status;
    }
    
    return this.http.get<SecurityIncident[]>(`${this.apiUrl}/incidents`, { params }).pipe(
      tap(incidents => this.activeIncidents.next(incidents)),
      catchError(this.handleError)
    );
  }

  createSecurityIncident(incident: Partial<SecurityIncident>): Observable<SecurityIncident> {
    return this.http.post<SecurityIncident>(`${this.apiUrl}/incidents`, incident).pipe(
      catchError(this.handleError)
    );
  }

  updateSecurityIncident(id: string, incident: Partial<SecurityIncident>): Observable<SecurityIncident> {
    return this.http.put<SecurityIncident>(`${this.apiUrl}/incidents/${id}`, incident).pipe(
      catchError(this.handleError)
    );
  }

  resolveSecurityIncident(id: string, resolution: { notes?: string; actions?: any[] }): Observable<SecurityIncident> {
    return this.http.post<SecurityIncident>(`${this.apiUrl}/incidents/${id}/resolve`, resolution).pipe(
      catchError(this.handleError)
    );
  }

  // Security Metrics
  getSecurityMetrics(accountId: string, period?: 'day' | 'week' | 'month'): Observable<SecurityMetrics> {
    const params: any = { account_id: accountId };
    if (period) {
      params.period = period;
    }
    
    return this.http.get<SecurityMetrics>(`${this.apiUrl}/metrics`, { params }).pipe(
      tap(metrics => this.securityMetrics.next(metrics)),
      catchError(this.handleError)
    );
  }

  getSecurityMetricsStream(): Observable<SecurityMetrics | null> {
    return this.securityMetrics.asObservable();
  }

  getActiveIncidentsStream(): Observable<SecurityIncident[]> {
    return this.activeIncidents.asObservable();
  }

  // Security Monitoring
  detectSuspiciousActivity(accountId: string): Observable<{
    suspicious_ips: string[];
    unusual_patterns: any[];
    recommendations: string[];
  }> {
    return this.http.get<{
      suspicious_ips: string[];
      unusual_patterns: any[];
      recommendations: string[];
    }>(`${this.apiUrl}/monitoring/suspicious-activity`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Security Settings
  getSecuritySettings(accountId: string): Observable<{
    ip_whitelist_enabled: boolean;
    rate_limiting_enabled: boolean;
    audit_logging_enabled: boolean;
    session_timeout: number;
    password_policy: any;
    mfa_required: boolean;
  }> {
    return this.http.get<any>(`${this.apiUrl}/settings`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  updateSecuritySettings(accountId: string, settings: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/settings`, {
      account_id: accountId,
      ...settings
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Helper Methods
  validateIPRange(ipRange: string): boolean {
    // Basic CIDR validation
    const cidrRegex = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
    if (!cidrRegex.test(ipRange)) return false;
    
    const [ip, prefix] = ipRange.split('/');
    const prefixNum = parseInt(prefix);
    
    if (prefixNum < 0 || prefixNum > 32) return false;
    
    const octets = ip.split('.').map(Number);
    return octets.every(octet => octet >= 0 && octet <= 255);
  }

  validateEndpointPattern(pattern: string): boolean {
    try {
      new RegExp(pattern);
      return true;
    } catch {
      return false;
    }
  }

  calculateRiskScore(incident: SecurityIncident): number {
    const severityScores = { low: 1, medium: 2, high: 3, critical: 4 };
    const statusMultipliers = { open: 1.5, investigating: 1.2, resolved: 0.5, closed: 0.3 };
    
    const baseScore = severityScores[incident.severity] || 1;
    const statusMultiplier = statusMultipliers[incident.status] || 1;
    
    return Math.round(baseScore * statusMultiplier * 10);
  }

  generateSecurityReport(accountId: string, period: 'day' | 'week' | 'month'): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/reports/generate`, {
      params: { account_id: accountId, period },
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Real-time Security Monitoring
  startSecurityMonitoring(accountId: string): Observable<any> {
    // This would typically use WebSockets or Server-Sent Events
    // For now, return a mock implementation
    return new Observable(observer => {
      const interval = setInterval(() => {
        this.getSecurityMetrics(accountId).subscribe({
          next: metrics => observer.next(metrics),
          error: error => observer.error(error)
        });
      }, 30000); // Update every 30 seconds

      return () => clearInterval(interval);
    });
  }

  // Security Compliance Checks
  runComplianceCheck(accountId: string): Observable<{
    compliant: boolean;
    checks: Array<{
      name: string;
      passed: boolean;
      description: string;
      recommendation?: string;
    }>;
    overall_score: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/compliance/check`, { account_id: accountId }).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: any): Observable<never> {
    console.error('Security Service Error:', error);
    return throwError(() => error);
  }
}
