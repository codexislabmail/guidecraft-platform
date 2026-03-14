import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface EnterpriseBranding {
  id: string;
  account_id: string;
  company_name?: string;
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  custom_css?: string;
  custom_domain?: string;
  favicon_url?: string;
  white_label: boolean;
  hide_guidecraft_branding: boolean;
  custom_footer_html?: string;
  custom_header_html?: string;
  created_at: string;
  updated_at: string;
}

export interface EnterpriseFeatures {
  id: string;
  account_id: string;
  priority_support: boolean;
  dedicated_account_manager: boolean;
  custom_integrations: boolean;
  advanced_analytics: boolean;
  sla_guarantee: boolean;
  data_export_api: boolean;
  custom_branding: boolean;
  white_label: boolean;
  advanced_security: boolean;
  compliance_tools: boolean;
  created_at: string;
  updated_at: string;
}

export interface BrandingPreview {
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
  accent_color?: string;
  custom_css?: string;
  favicon_url?: string;
  custom_domain?: string;
}

export interface CustomDomain {
  id: string;
  account_id: string;
  domain: string;
  status: 'pending' | 'active' | 'failed' | 'deleted';
  ssl_certificate?: string;
  dns_records: Array<{
    type: string;
    name: string;
    value: string;
    ttl?: number;
  }>;
  verified_at?: string;
  expires_at?: string;
  auto_renew: boolean;
  created_at: string;
  updated_at: string;
}

export interface WhiteLabelConfig {
  hide_guidecraft_logo: boolean;
  hide_guidecraft_branding: boolean;
  custom_login_page: boolean;
  custom_email_templates: boolean;
  custom_mobile_app: boolean;
  api_documentation_branding: boolean;
  sdk_branding: boolean;
  support_portal_branding: boolean;
}

export interface BrandingAsset {
  id: string;
  account_id: string;
  asset_type: 'logo' | 'favicon' | 'banner' | 'icon' | 'custom_font';
  name: string;
  file_url: string;
  file_size: number;
  mime_type: string;
  dimensions?: {
    width: number;
    height: number;
  };
  uploaded_at: string;
}

export interface BrandingTheme {
  id: string;
  account_id: string;
  name: string;
  description?: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    text_secondary: string;
    border: string;
    success: string;
    warning: string;
    error: string;
    info: string;
  };
  typography: {
    font_family_primary: string;
    font_family_secondary: string;
    font_sizes: {
      xs: string;
      sm: string;
      base: string;
      lg: string;
      xl: string;
      '2xl': string;
      '3xl': string;
      '4xl': string;
    };
    font_weights: {
      light: number;
      normal: number;
      medium: number;
      semibold: number;
      bold: number;
    };
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    '2xl': string;
  };
  border_radius: {
    sm: string;
    md: string;
    lg: string;
    full: string;
  };
  shadows: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
  custom_css?: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class EnterpriseService {
  private readonly apiUrl = '/api/enterprise';
  private currentBranding = new BehaviorSubject<EnterpriseBranding | null>(null);
  private currentFeatures = new BehaviorSubject<EnterpriseFeatures | null>(null);
  private currentTheme = new BehaviorSubject<BrandingTheme | null>(null);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // Enterprise Branding Management
  getEnterpriseBranding(accountId: string): Observable<EnterpriseBranding> {
    return this.http.get<EnterpriseBranding>(`${this.apiUrl}/branding/${accountId}`).pipe(
      tap(branding => this.currentBranding.next(branding)),
      catchError(this.handleError)
    );
  }

  updateEnterpriseBranding(accountId: string, branding: Partial<EnterpriseBranding>): Observable<EnterpriseBranding> {
    return this.http.put<EnterpriseBranding>(`${this.apiUrl}/branding/${accountId}`, branding).pipe(
      tap(updatedBranding => this.currentBranding.next(updatedBranding)),
      catchError(this.handleError)
    );
  }

  uploadBrandingAsset(accountId: string, assetType: string, file: File): Observable<BrandingAsset> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('asset_type', assetType);
    formData.append('account_id', accountId);
    
    return this.http.post<BrandingAsset>(`${this.apiUrl}/branding/assets/upload`, formData).pipe(
      catchError(this.handleError)
    );
  }

  getBrandingAssets(accountId: string, assetType?: string): Observable<BrandingAsset[]> {
    const params: any = { account_id: accountId };
    if (assetType) params.asset_type = assetType;
    
    return this.http.get<BrandingAsset[]>(`${this.apiUrl}/branding/assets`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  deleteBrandingAsset(assetId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/branding/assets/${assetId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Enterprise Features Management
  getEnterpriseFeatures(accountId: string): Observable<EnterpriseFeatures> {
    return this.http.get<EnterpriseFeatures>(`${this.apiUrl}/features/${accountId}`).pipe(
      tap(features => this.currentFeatures.next(features)),
      catchError(this.handleError)
    );
  }

  updateEnterpriseFeatures(accountId: string, features: Partial<EnterpriseFeatures>): Observable<EnterpriseFeatures> {
    return this.http.put<EnterpriseFeatures>(`${this.apiUrl}/features/${accountId}`, features).pipe(
      tap(updatedFeatures => this.currentFeatures.next(updatedFeatures)),
      catchError(this.handleError)
    );
  }

  // Custom Domain Management
  getCustomDomains(accountId: string): Observable<CustomDomain[]> {
    return this.http.get<CustomDomain[]>(`${this.apiUrl}/domains/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  addCustomDomain(accountId: string, domain: string): Observable<CustomDomain> {
    return this.http.post<CustomDomain>(`${this.apiUrl}/domains/${accountId}`, { domain }).pipe(
      catchError(this.handleError)
    );
  }

  verifyCustomDomain(domainId: string): Observable<{ verified: boolean; dns_records: any[] }> {
    return this.http.post<{ verified: boolean; dns_records: any[] }>(`${this.apiUrl}/domains/${domainId}/verify`, {}).pipe(
      catchError(this.handleError)
    );
  }

  deleteCustomDomain(domainId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/domains/${domainId}`).pipe(
      catchError(this.handleError)
    );
  }

  getSSLStatus(domainId: string): Observable<{
    status: 'pending' | 'active' | 'expired' | 'error';
    certificate?: any;
    expires_at?: string;
    auto_renew: boolean;
  }> {
    return this.http.get<any>(`${this.apiUrl}/domains/${domainId}/ssl`).pipe(
      catchError(this.handleError)
    );
  }

  // Branding Themes
  getBrandingThemes(accountId: string): Observable<BrandingTheme[]> {
    return this.http.get<BrandingTheme[]>(`${this.apiUrl}/themes/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  createBrandingTheme(accountId: string, theme: Partial<BrandingTheme>): Observable<BrandingTheme> {
    return this.http.post<BrandingTheme>(`${this.apiUrl}/themes/${accountId}`, theme).pipe(
      catchError(this.handleError)
    );
  }

  updateBrandingTheme(themeId: string, theme: Partial<BrandingTheme>): Observable<BrandingTheme> {
    return this.http.put<BrandingTheme>(`${this.apiUrl}/themes/${themeId}`, theme).pipe(
      catchError(this.handleError)
    );
  }

  deleteBrandingTheme(themeId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/themes/${themeId}`).pipe(
      catchError(this.handleError)
    );
  );

  setDefaultTheme(accountId: string, themeId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/themes/${themeId}/set-default`, { account_id: accountId }).pipe(
      catchError(this.handleError)
    );
  }

  // White Label Configuration
  getWhiteLabelConfig(accountId: string): Observable<WhiteLabelConfig> {
    return this.http.get<WhiteLabelConfig>(`${this.apiUrl}/white-label/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateWhiteLabelConfig(accountId: string, config: Partial<WhiteLabelConfig>): Observable<WhiteLabelConfig> {
    return this.http.put<WhiteLabelConfig>(`${this.apiUrl}/white-label/${accountId}`, config).pipe(
      catchError(this.handleError)
    );
  }

  // Branding Preview
  generateBrandingPreview(accountId: string, branding: Partial<EnterpriseBranding>): Observable<BrandingPreview> {
    return this.http.post<BrandingPreview>(`${this.apiUrl}/branding/${accountId}/preview`, branding).pipe(
      catchError(this.handleError)
    );
  }

  // Custom CSS Management
  validateCustomCSS(css: string): Observable<{
    valid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/branding/css/validate`, { css }).pipe(
      catchError(this.handleError)
    );
  }

  getCSSVariables(theme: BrandingTheme): { [key: string]: string } {
    return {
      '--color-primary': theme.colors.primary,
      '--color-secondary': theme.colors.secondary,
      '--color-accent': theme.colors.accent,
      '--color-background': theme.colors.background,
      '--color-surface': theme.colors.surface,
      '--color-text': theme.colors.text,
      '--color-text-secondary': theme.colors.text_secondary,
      '--color-border': theme.colors.border,
      '--color-success': theme.colors.success,
      '--color-warning': theme.colors.warning,
      '--color-error': theme.colors.error,
      '--color-info': theme.colors.info,
      '--font-family-primary': theme.typography.font_family_primary,
      '--font-family-secondary': theme.typography.font_family_secondary,
      '--font-size-xs': theme.typography.font_sizes.xs,
      '--font-size-sm': theme.typography.font_sizes.sm,
      '--font-size-base': theme.typography.font_sizes.base,
      '--font-size-lg': theme.typography.font_sizes.lg,
      '--font-size-xl': theme.typography.font_sizes.xl,
      '--font-size-2xl': theme.typography.font_sizes['2xl'],
      '--font-size-3xl': theme.typography.font_sizes['3xl'],
      '--font-size-4xl': theme.typography.font_sizes['4xl'],
      '--spacing-xs': theme.spacing.xs,
      '--spacing-sm': theme.spacing.sm,
      '--spacing-md': theme.spacing.md,
      '--spacing-lg': theme.spacing.lg,
      '--spacing-xl': theme.spacing.xl,
      '--spacing-2xl': theme.spacing['2xl'],
      '--border-radius-sm': theme.border_radius.sm,
      '--border-radius-md': theme.border_radius.md,
      '--border-radius-lg': theme.border_radius.lg,
      '--border-radius-full': theme.border_radius.full,
      '--shadow-sm': theme.shadows.sm,
      '--shadow-md': theme.shadows.md,
      '--shadow-lg': theme.shadows.lg,
      '--shadow-xl': theme.shadows.xl
    };
  }

  // Branding Templates
  getBrandingTemplates(): Observable<Array<{
    id: string;
    name: string;
    description: string;
    category: string;
    preview_url: string;
    colors: any;
    typography: any;
    is_premium: boolean;
  }>> {
    return this.http.get<any[]>(`${this.apiUrl}/branding/templates`).pipe(
      catchError(this.handleError)
    );
  }

  applyBrandingTemplate(accountId: string, templateId: string): Observable<EnterpriseBranding> {
    return this.http.post<EnterpriseBranding>(`${this.apiUrl}/branding/${accountId}/apply-template`, { template_id: templateId }).pipe(
      catchError(this.handleError)
    );
  }

  // Mobile App Branding
  getMobileAppBranding(accountId: string): Observable<{
    app_name?: string;
    app_icon_url?: string;
    splash_screen_url?: string;
    theme: 'light' | 'dark' | 'auto';
    custom_colors?: any;
  }> {
    return this.http.get<any>(`${this.apiUrl}/mobile-branding/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateMobileAppBranding(accountId: string, branding: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/mobile-branding/${accountId}`, branding).pipe(
      catchError(this.handleError)
    );
  }

  // Email Template Branding
  getEmailTemplateBranding(accountId: string): Observable<{
    header_html?: string;
    footer_html?: string;
    logo_url?: string;
    colors: any;
    fonts: any;
  }> {
    return this.http.get<any>(`${this.apiUrl}/email-branding/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateEmailTemplateBranding(accountId: string, branding: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/email-branding/${accountId}`, branding).pipe(
      catchError(this.handleError)
    );
  }

  // API Documentation Branding
  getAPIDocumentationBranding(accountId: string): Observable<{
    custom_logo_url?: string;
    custom_css?: string;
    custom_domain?: string;
    hide_guidecraft_branding: boolean;
  }> {
    return this.http.get<any>(`${this.apiUrl}/api-docs-branding/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateAPIDocumentationBranding(accountId: string, branding: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/api-docs-branding/${accountId}`, branding).pipe(
      catchError(this.handleError)
    );
  }

  // Streams
  getCurrentBrandingStream(): Observable<EnterpriseBranding | null> {
    return this.currentBranding.asObservable();
  }

  getCurrentFeaturesStream(): Observable<EnterpriseFeatures | null> {
    return this.currentFeatures.asObservable();
  }

  getCurrentThemeStream(): Observable<BrandingTheme | null> {
    return this.currentTheme.asObservable();
  }

  // Helper Methods
  hasEnterpriseFeature(feature: keyof EnterpriseFeatures): boolean {
    const features = this.currentFeatures.getValue();
    return features ? features[feature] : false;
  }

  isWhiteLabelEnabled(): boolean {
    const features = this.currentFeatures.getValue();
    return features ? features.white_label : false;
  }

  isCustomBrandingEnabled(): boolean {
    const features = this.currentFeatures.getValue();
    return features ? features.custom_branding : false;
  }

  generateCSSFromTheme(theme: BrandingTheme): string {
    const variables = this.getCSSVariables(theme);
    
    let css = ':root {\n';
    for (const [key, value] of Object.entries(variables)) {
      css += `  ${key}: ${value};\n`;
    }
    css += '}\n\n';
    
    // Add utility classes
    css += `
.text-primary { color: ${theme.colors.primary}; }
.text-secondary { color: ${theme.colors.secondary}; }
.text-accent { color: ${theme.colors.accent}; }
.bg-primary { background-color: ${theme.colors.primary}; }
.bg-secondary { background-color: ${theme.colors.secondary}; }
.bg-accent { background-color: ${theme.colors.accent}; }
.border-primary { border-color: ${theme.colors.primary}; }
.border-secondary { border-color: ${theme.colors.secondary}; }
.border-accent { border-color: ${theme.colors.accent}; }
`;
    
    if (theme.custom_css) {
      css += '\n' + theme.custom_css;
    }
    
    return css;
  }

  validateColor(color: string): boolean {
    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    const rgbRegex = /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/;
    const rgbaRegex = /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\)$/;
    
    return hexRegex.test(color) || rgbRegex.test(color) || rgbaRegex.test(color);
  }

  validateDomain(domain: string): boolean {
    const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9])*$/;
    return domainRegex.test(domain);
  }

  private handleError(error: any): Observable<never> {
    console.error('Enterprise Service Error:', error);
    return throwError(() => error);
  }
}
