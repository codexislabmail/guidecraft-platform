import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface SSOConfiguration {
  id: string;
  account_id: string;
  provider: 'saml' | 'oauth' | 'ldap' | 'active_directory';
  name: string;
  config: any;
  enabled: boolean;
  auto_provision_users: boolean;
  default_role: string;
  created_at: string;
  updated_at: string;
}

export interface SAMLConfig {
  id: string;
  sso_configuration_id: string;
  entity_id: string;
  sso_url: string;
  certificate?: string;
  signing_algorithm: string;
  digest_algorithm: string;
  name_id_format: string;
  attribute_mapping: any;
  created_at: string;
  updated_at: string;
}

export interface OAuthConfig {
  id: string;
  sso_configuration_id: string;
  client_id: string;
  client_secret?: string;
  authorization_url: string;
  token_url: string;
  userinfo_url?: string;
  scope: string[];
  attribute_mapping: any;
  created_at: string;
  updated_at: string;
}

export interface LDAPConfig {
  id: string;
  sso_configuration_id: string;
  host: string;
  port: number;
  use_ssl: boolean;
  bind_dn?: string;
  bind_password?: string;
  user_base_dn: string;
  user_filter: string;
  user_attributes: any;
  group_base_dn?: string;
  group_filter?: string;
  group_mapping: any;
  created_at: string;
  updated_at: string;
}

export interface SSOAuthRequest {
  provider: string;
  sso_configuration_id: string;
  redirect_uri: string;
  state?: string;
}

export interface SSOAuthResponse {
  auth_url: string;
  state: string;
}

export interface SSOCallbackRequest {
  provider: string;
  sso_configuration_id: string;
  code?: string;
  state?: string;
  saml_response?: string;
  relay_state?: string;
}

export interface SSOUser {
  id: string;
  email: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  attributes: any;
  groups?: string[];
}

export interface SSOTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
  user: SSOUser;
}

@Injectable({
  providedIn: 'root'
})
export class SSOService {
  private readonly apiUrl = '/api/sso';
  private currentSSOUser = new BehaviorSubject<SSOUser | null>(null);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // SSO Configuration Management
  getSSOConfigurations(accountId: string): Observable<SSOConfiguration[]> {
    return this.http.get<SSOConfiguration[]>(`${this.apiUrl}/configurations`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  getSSOConfiguration(id: string): Observable<SSOConfiguration> {
    return this.http.get<SSOConfiguration>(`${this.apiUrl}/configurations/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  createSSOConfiguration(config: Partial<SSOConfiguration>): Observable<SSOConfiguration> {
    return this.http.post<SSOConfiguration>(`${this.apiUrl}/configurations`, config).pipe(
      catchError(this.handleError)
    );
  }

  updateSSOConfiguration(id: string, config: Partial<SSOConfiguration>): Observable<SSOConfiguration> {
    return this.http.put<SSOConfiguration>(`${this.apiUrl}/configurations/${id}`, config).pipe(
      catchError(this.handleError)
    );
  }

  deleteSSOConfiguration(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/configurations/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  // SAML Configuration
  getSAMLConfig(ssoConfigurationId: string): Observable<SAMLConfig> {
    return this.http.get<SAMLConfig>(`${this.apiUrl}/saml/${ssoConfigurationId}`).pipe(
      catchError(this.handleError)
    );
  }

  createSAMLConfig(config: Partial<SAMLConfig>): Observable<SAMLConfig> {
    return this.http.post<SAMLConfig>(`${this.apiUrl}/saml`, config).pipe(
      catchError(this.handleError)
    );
  }

  updateSAMLConfig(id: string, config: Partial<SAMLConfig>): Observable<SAMLConfig> {
    return this.http.put<SAMLConfig>(`${this.apiUrl}/saml/${id}`, config).pipe(
      catchError(this.handleError)
    );
  }

  // OAuth Configuration
  getOAuthConfig(ssoConfigurationId: string): Observable<OAuthConfig> {
    return this.http.get<OAuthConfig>(`${this.apiUrl}/oauth/${ssoConfigurationId}`).pipe(
      catchError(this.handleError)
    );
  }

  createOAuthConfig(config: Partial<OAuthConfig>): Observable<OAuthConfig> {
    return this.http.post<OAuthConfig>(`${this.apiUrl}/oauth`, config).pipe(
      catchError(this.handleError)
    );
  }

  updateOAuthConfig(id: string, config: Partial<OAuthConfig>): Observable<OAuthConfig> {
    return this.http.put<OAuthConfig>(`${this.apiUrl}/oauth/${id}`, config).pipe(
      catchError(this.handleError)
    );
  }

  // LDAP Configuration
  getLDAPConfig(ssoConfigurationId: string): Observable<LDAPConfig> {
    return this.http.get<LDAPConfig>(`${this.apiUrl}/ldap/${ssoConfigurationId}`).pipe(
      catchError(this.handleError)
    );
  }

  createLDAPConfig(config: Partial<LDAPConfig>): Observable<LDAPConfig> {
    return this.http.post<LDAPConfig>(`${this.apiUrl}/ldap`, config).pipe(
      catchError(this.handleError)
    );
  }

  updateLDAPConfig(id: string, config: Partial<LDAPConfig>): Observable<LDAPConfig> {
    return this.http.put<LDAPConfig>(`${this.apiUrl}/ldap/${id}`, config).pipe(
      catchError(this.handleError)
    );
  }

  // SSO Authentication Flow
  initiateSSOAuth(request: SSOAuthRequest): Observable<SSOAuthResponse> {
    return this.http.post<SSOAuthResponse>(`${this.apiUrl}/auth/initiate`, request).pipe(
      catchError(this.handleError)
    );
  }

  handleSSOCallback(request: SSOCallbackRequest): Observable<SSOTokenResponse> {
    return this.http.post<SSOTokenResponse>(`${this.apiUrl}/auth/callback`, request).pipe(
      tap(response => {
        // Store tokens and user info
        this.setSSOTokens(response);
        this.currentSSOUser.next(response.user);
      }),
      catchError(this.handleError)
    );
  }

  // Test SSO Configuration
  testSSOConfiguration(id: string): Observable<{ success: boolean; message: string; details?: any }> {
    return this.http.post<{ success: boolean; message: string; details?: any }>(`${this.apiUrl}/configurations/${id}/test`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // SSO User Management
  getCurrentSSOUser(): Observable<SSOUser | null> {
    return this.currentSSOUser.asObservable();
  }

  refreshSSOToken(): Observable<SSOTokenResponse> {
    const refreshToken = localStorage.getItem('sso_refresh_token');
    if (!refreshToken) {
      return throwError('No refresh token available');
    }

    return this.http.post<SSOTokenResponse>(`${this.apiUrl}/auth/refresh`, { refresh_token: refreshToken }).pipe(
      tap(response => {
        this.setSSOTokens(response);
        this.currentSSOUser.next(response.user);
      }),
      catchError(this.handleError)
    );
  }

  logoutSSO(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/logout`, {}).pipe(
      tap(() => {
        this.clearSSOTokens();
        this.currentSSOUser.next(null);
      }),
      catchError(this.handleError)
    );
  }

  // Helper Methods
  private setSSOTokens(response: SSOTokenResponse): void {
    localStorage.setItem('sso_access_token', response.access_token);
    if (response.refresh_token) {
      localStorage.setItem('sso_refresh_token', response.refresh_token);
    }
    localStorage.setItem('sso_token_expires_at', 
      (Date.now() + response.expires_in * 1000).toString());
  }

  private clearSSOTokens(): void {
    localStorage.removeItem('sso_access_token');
    localStorage.removeItem('sso_refresh_token');
    localStorage.removeItem('sso_token_expires_at');
  }

  isSSOTokenValid(): boolean {
    const expiresAt = localStorage.getItem('sso_token_expires_at');
    return expiresAt ? Date.now() < parseInt(expiresAt) : false;
  }

  getSSOAccessToken(): string | null {
    return this.isSSOTokenValid() ? localStorage.getItem('sso_access_token') : null;
  }

  // SSO Provider Specific Helpers
  generateSAMLAuthUrl(samlConfig: SAMLConfig, redirectUri: string): string {
    const params = new URLSearchParams({
      SAMLRequest: this.generateSAMLRequest(samlConfig),
      RelayState: redirectUri
    });
    return `${samlConfig.sso_url}?${params.toString()}`;
  }

  generateOAuthAuthUrl(oauthConfig: OAuthConfig, redirectUri: string, state?: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: oauthConfig.client_id,
      redirect_uri: redirectUri,
      scope: oauthConfig.scope.join(' '),
      state: state || this.generateState()
    });
    return `${oauthConfig.authorization_url}?${params.toString()}`;
  }

  private generateSAMLRequest(samlConfig: SAMLConfig): string {
    // Simplified SAML request generation
    // In production, use a proper SAML library
    const request = `
      <samlp:AuthnRequest 
        xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol"
        ID="${this.generateId()}"
        Version="2.0"
        IssueInstant="${new Date().toISOString()}"
        Destination="${samlConfig.sso_url}"
        AssertionConsumerServiceURL="${window.location.origin}/sso/callback">
        <saml:Issuer xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion">${samlConfig.entity_id}</saml:Issuer>
        <samlp:NameIDPolicy Format="${samlConfig.name_id_format}" />
      </samlp:AuthnRequest>
    `;
    return btoa(request);
  }

  private generateState(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  private generateId(): string {
    return '_' + Math.random().toString(36).substring(2, 15);
  }

  // LDAP Connection Test
  testLDAPConnection(config: LDAPConfig): Observable<{ success: boolean; message: string; details?: any }> {
    return this.http.post<{ success: boolean; message: string; details?: any }>(`${this.apiUrl}/ldap/test`, config).pipe(
      catchError(this.handleError)
    );
  }

  // User Provisioning
  provisionSSOUser(userData: SSOUser, accountId: string, role: string = 'viewer'): Observable<any> {
    return this.http.post(`${this.apiUrl}/users/provision`, {
      user: userData,
      account_id: accountId,
      role: role
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Sync SSO Groups
  syncSSOGroups(userId: string, groups: string[]): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/users/${userId}/sync-groups`, { groups }).pipe(
      catchError(this.handleError)
    );
  }

  private handleError(error: any): Observable<never> {
    console.error('SSO Service Error:', error);
    return throwError(() => error);
  }
}
