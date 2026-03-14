import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface GDPRRequest {
  id: string;
  account_id: string;
  user_id: string;
  request_type: 'data_export' | 'data_deletion' | 'consent_withdrawal';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  requested_at: string;
  processed_at?: string;
  processed_by?: string;
  notes?: string;
  export_data_url?: string;
  created_at: string;
  updated_at: string;
}

export interface UserConsent {
  id: string;
  user_id: string;
  consent_type: 'marketing' | 'analytics' | 'cookies' | 'third_party';
  granted: boolean;
  granted_at: string;
  withdrawn_at?: string;
  version: string;
  metadata: any;
}

export interface CookieConsentPreferences {
  id: string;
  user_id: string;
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
  preferences_set_at: string;
  updated_at: string;
}

export interface DataExportRequest {
  include_personal_data: boolean;
  include_activity_data: boolean;
  include_analytics_data: boolean;
  include_communications: boolean;
  format: 'json' | 'csv' | 'pdf';
  date_range?: {
    from: string;
    to: string;
  };
}

export interface UserDataExport {
  personal_data: {
    user: any;
    profile: any;
    preferences: any;
  };
  activity_data: {
    tour_events: any[];
    announcement_events: any[];
    api_usage: any[];
  };
  analytics_data: {
    engagement_metrics: any;
    performance_data: any;
  };
  communications: {
    emails: any[];
    notifications: any[];
  };
  export_metadata: {
    requested_at: string;
    generated_at: string;
    data_count: number;
    format: string;
  };
}

export interface ConsentManagementSettings {
  cookie_consent_required: boolean;
  consent_version: string;
  consent_expiration_days: number;
  auto_withdraw_inactive_days: number;
  privacy_policy_url: string;
  data_retention_days: number;
  anonymization_enabled: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class GDPRService {
  private readonly apiUrl = '/api/gdpr';
  private currentConsents = new BehaviorSubject<UserConsent[]>([]);
  private cookiePreferences = new BehaviorSubject<CookieConsentPreferences | null>(null);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // GDPR Requests Management
  getGDPRRequests(accountId: string, userId?: string): Observable<GDPRRequest[]> {
    const params: any = { account_id: accountId };
    if (userId) {
      params.user_id = userId;
    }
    
    return this.http.get<GDPRRequest[]>(`${this.apiUrl}/requests`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createGDPRRequest(request: {
    account_id: string;
    user_id: string;
    request_type: 'data_export' | 'data_deletion' | 'consent_withdrawal';
    export_details?: DataExportRequest;
    notes?: string;
  }): Observable<GDPRRequest> {
    return this.http.post<GDPRRequest>(`${this.apiUrl}/requests`, request).pipe(
      catchError(this.handleError)
    );
  }

  updateGDPRRequest(id: string, updates: Partial<GDPRRequest>): Observable<GDPRRequest> {
    return this.http.put<GDPRRequest>(`${this.apiUrl}/requests/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  processGDPRRequest(id: string, processorId: string): Observable<GDPRRequest> {
    return this.http.post<GDPRRequest>(`${this.apiUrl}/requests/${id}/process`, {
      processed_by: processorId
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Data Export
  exportUserData(userId: string, request: DataExportRequest): Observable<{ export_url: string; expires_at: string }> {
    return this.http.post<{ export_url: string; expires_at: string }>(`${this.apiUrl}/data-export`, {
      user_id: userId,
      ...request
    }).pipe(
      catchError(this.handleError)
    );
  }

  downloadUserDataExport(exportUrl: string): Observable<Blob> {
    return this.http.get(exportUrl, { responseType: 'blob' }).pipe(
      catchError(this.handleError)
    );
  }

  generateDataReport(userId: string): Observable<UserDataExport> {
    return this.http.get<UserDataExport>(`${this.apiUrl}/data-report/${userId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Data Deletion
  requestUserDataDeletion(userId: string, reason?: string): Observable<GDPRRequest> {
    return this.http.post<GDPRRequest>(`${this.apiUrl}/data-deletion`, {
      user_id: userId,
      reason
    }).pipe(
      catchError(this.handleError)
    );
  }

  anonymizeUserData(userId: string): Observable<{ success: boolean; anonymized_fields: string[] }> {
    return this.http.post<{ success: boolean; anonymized_fields: string[] }>(`${this.apiUrl}/data-anonymization`, {
      user_id: userId
    }).pipe(
      catchError(this.handleError)
    );
  }

  deleteUserData(userId: string, confirmation: string): Observable<{ success: boolean; deleted_at: string }> {
    return this.http.delete<{ success: boolean; deleted_at: string }>(`${this.apiUrl}/data-deletion/${userId}`, {
      body: { confirmation }
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Consent Management
  getUserConsents(userId: string): Observable<UserConsent[]> {
    return this.http.get<UserConsent[]>(`${this.apiUrl}/consents/${userId}`).pipe(
      tap(consents => this.currentConsents.next(consents)),
      catchError(this.handleError)
    );
  }

  updateUserConsent(userId: string, consentType: string, granted: boolean, version: string = '1.0'): Observable<UserConsent> {
    return this.http.post<UserConsent>(`${this.apiUrl}/consents`, {
      user_id: userId,
      consent_type: consentType,
      granted,
      version
    }).pipe(
      tap(() => {
        // Refresh consents after update
        this.getUserConsents(userId).subscribe();
      }),
      catchError(this.handleError)
    );
  }

  withdrawAllConsents(userId: string, reason?: string): Observable<{ success: boolean; withdrawn_at: string }> {
    return this.http.post<{ success: boolean; withdrawn_at: string }>(`${this.apiUrl}/consents/withdraw-all`, {
      user_id: userId,
      reason
    }).pipe(
      catchError(this.handleError)
    );
  }

  getCurrentConsentsStream(): Observable<UserConsent[]> {
    return this.currentConsents.asObservable();
  }

  // Cookie Consent Management
  getCookieConsentPreferences(userId: string): Observable<CookieConsentPreferences> {
    return this.http.get<CookieConsentPreferences>(`${this.apiUrl}/cookie-consent/${userId}`).pipe(
      tap(preferences => this.cookiePreferences.next(preferences)),
      catchError(this.handleError)
    );
  }

  updateCookieConsentPreferences(userId: string, preferences: Partial<CookieConsentPreferences>): Observable<CookieConsentPreferences> {
    return this.http.put<CookieConsentPreferences>(`${this.apiUrl}/cookie-consent/${userId}`, preferences).pipe(
      tap(updatedPreferences => this.cookiePreferences.next(updatedPreferences)),
      catchError(this.handleError)
    );
  }

  getCookieConsentStream(): Observable<CookieConsentPreferences | null> {
    return this.cookiePreferences.asObservable();
  }

  // Cookie Banner Management
  shouldShowCookieBanner(): Observable<{ show: boolean; version: string }> {
    return this.http.get<{ show: boolean; version: string }>(`${this.apiUrl}/cookie-banner/check`).pipe(
      catchError(this.handleError)
    );
  }

  acceptCookieConsent(preferences: CookieConsentPreferences): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/cookie-banner/accept`, preferences).pipe(
      catchError(this.handleError)
    );
  }

  // Data Retention Management
  getDataRetentionSettings(accountId: string): Observable<{
    personal_data_retention_days: number;
    activity_data_retention_days: number;
    analytics_data_retention_days: number;
    anonymize_after_days: number;
    auto_delete_after_days: number;
  }> {
    return this.http.get<any>(`${this.apiUrl}/data-retention/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateDataRetentionSettings(accountId: string, settings: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/data-retention/${accountId}`, settings).pipe(
      catchError(this.handleError)
    );
  }

  // Privacy Policy Management
  getPrivacyPolicy(version?: string): Observable<{
    version: string;
    content: string;
    effective_date: string;
    updated_at: string;
  }> {
    const params: any = {};
    if (version) {
      params.version = version;
    }
    
    return this.http.get<any>(`${this.apiUrl}/privacy-policy`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  recordPrivacyPolicyAcceptance(userId: string, policyVersion: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/privacy-policy/accept`, {
      user_id: userId,
      policy_version: policyVersion
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Compliance Reporting
  generateComplianceReport(accountId: string, period: 'month' | 'quarter' | 'year'): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/compliance-report`, {
      params: { account_id: accountId, period },
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  getComplianceMetrics(accountId: string): Observable<{
    total_requests: number;
    requests_by_type: Record<string, number>;
    requests_by_status: Record<string, number>;
    average_processing_time: number;
    consent_withdrawal_rate: number;
    data_deletion_requests: number;
    compliance_score: number;
  }> {
    return this.http.get<any>(`${this.apiUrl}/compliance-metrics/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Data Subject Rights Portal
  getDataSubjectRightsSummary(userId: string): Observable<{
    can_export_data: boolean;
    can_delete_data: boolean;
    can_withdraw_consent: boolean;
    can_modify_data: boolean;
    can_restrict_processing: boolean;
    can_data_portability: boolean;
    last_request_date?: string;
    pending_requests: number;
  }> {
    return this.http.get<any>(`${this.apiUrl}/rights-summary/${userId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Helper Methods
  hasValidConsent(consentType: string, userId: string): Observable<boolean> {
    return this.getUserConsents(userId).pipe(
      map(consents => {
        const consent = consents.find(c => c.consent_type === consentType && c.granted);
        return consent ? !consent.withdrawn_at : false;
      })
    );
  }

  isCookieConsentValid(): boolean {
    const preferences = this.cookiePreferences.getValue();
    if (!preferences) return false;
    
    const consentAge = Date.now() - new Date(preferences.preferences_set_at).getTime();
    const maxAge = 365 * 24 * 60 * 60 * 1000; // 1 year in milliseconds
    
    return consentAge < maxAge;
  }

  generateConsentReport(userId: string): Observable<{
    marketing_consent: boolean;
    analytics_consent: boolean;
    cookies_consent: boolean;
    third_party_consent: boolean;
    consent_history: UserConsent[];
    last_updated: string;
  }> {
    return this.http.get<any>(`${this.apiUrl}/consent-report/${userId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Automated Compliance Checks
  runComplianceCheck(accountId: string): Observable<{
    compliant: boolean;
    issues: Array<{
      type: 'error' | 'warning' | 'info';
      message: string;
      recommendation: string;
    }>;
    score: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/compliance-check`, { account_id: accountId }).pipe(
      catchError(this.handleError)
    );
  }

  // Data Processing Records (Article 30)
  getDataProcessingRecords(accountId: string): Observable<{
    records: Array<{
      purpose: string;
      categories: string[];
      recipients: string[];
      retention_period: string;
      security_measures: string[];
    }>;
    last_updated: string;
  }> {
    return this.http.get<any>(`${this.apiUrl}/processing-records/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: any): Observable<never> {
    console.error('GDPR Service Error:', error);
    return throwError(() => error);
  }
}
