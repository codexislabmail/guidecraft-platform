import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil, finalize } from 'rxjs/operators';
import { SSOService, SSOConfiguration, SAMLConfig, OAuthConfig, LDAPConfig } from '../../core/services/sso.service';
import { SecurityService, IPWhitelistRule, APIRateLimit } from '../../core/services/security.service';
import { GDPRService, GDPRRequest, UserConsent } from '../../core/services/gdpr.service';
import { SOC2Service, SOC2Control, ComplianceReport } from '../../core/services/soc2.service';
import { EnterpriseService, EnterpriseBranding, EnterpriseFeatures } from '../../core/services/enterprise.service';
import { SupportService, SupportTicket, ServiceLevelAgreement } from '../../core/services/support.service';

@Component({
  selector: 'app-enterprise-dashboard',
  templateUrl: './enterprise-dashboard.component.html',
  styleUrls: ['./enterprise-dashboard.component.scss']
})
export class EnterpriseDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  
  accountId: string = '';
  loading: boolean = true;
  
  // SSO
  ssoConfigurations: SSOConfiguration[] = [];
  selectedSSOConfig: SSOConfiguration | null = null;
  ssoForm: FormGroup;
  samlForm: FormGroup;
  oauthForm: FormGroup;
  ldapForm: FormGroup;
  
  // Security
  ipWhitelistRules: IPWhitelistRule[] = [];
  apiRateLimits: APIRateLimit[] = [];
  securityMetrics: any = null;
  
  // GDPR
  gdprRequests: GDPRRequest[] = [];
  userConsents: UserConsent[] = [];
  
  // SOC2
  soc2Controls: SOC2Control[] = [];
  complianceScore: number = 0;
  
  // Enterprise Features
  enterpriseBranding: EnterpriseBranding | null = null;
  enterpriseFeatures: EnterpriseFeatures | null = null;
  
  // Support
  supportTickets: SupportTicket[] = [];
  sla: ServiceLevelAgreement | null = null;
  
  // UI State
  activeTab: string = 'overview';
  showSSOForm: boolean = false;
  showSecurityForm: boolean = false;
  showGDPRForm: boolean = false;
  showSOC2Form: boolean = false;
  showBrandingForm: boolean = false;
  showSupportForm: boolean = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private ssoService: SSOService,
    private securityService: SecurityService,
    private gdprService: GDPRService,
    private soc2Service: SOC2Service,
    private enterpriseService: EnterpriseService,
    private supportService: SupportService
  ) {
    this.initializeForms();
  }

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      this.accountId = params['accountId'] || '';
      if (this.accountId) {
        this.loadDashboardData();
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForms(): void {
    // SSO Forms
    this.ssoForm = this.fb.group({
      provider: ['saml', Validators.required],
      name: ['', Validators.required],
      enabled: [true],
      auto_provision_users: [false],
      default_role: ['viewer']
    });

    this.samlForm = this.fb.group({
      entity_id: ['', Validators.required],
      sso_url: ['', Validators.required],
      certificate: [''],
      signing_algorithm: ['RSA-SHA256'],
      name_id_format: ['urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress']
    });

    this.oauthForm = this.fb.group({
      client_id: ['', Validators.required],
      client_secret: [''],
      authorization_url: ['', Validators.required],
      token_url: ['', Validators.required],
      userinfo_url: [''],
      scope: [['openid', 'profile', 'email']]
    });

    this.ldapForm = this.fb.group({
      host: ['', Validators.required],
      port: [389],
      use_ssl: [false],
      bind_dn: [''],
      bind_password: [''],
      user_base_dn: ['', Validators.required],
      user_filter: ['(objectClass=user)'],
      group_base_dn: [''],
      group_filter: ['(objectClass=group)']
    });

    // Security Forms
    const ipForm = this.fb.group({
      name: ['', Validators.required],
      ip_ranges: [[], Validators.required],
      description: [''],
      enabled: [true],
      applies_to: ['all']
    });

    const rateLimitForm = this.fb.group({
      name: ['', Validators.required],
      endpoint_pattern: [''],
      method: [''],
      requests_per_minute: [60],
      requests_per_hour: [1000],
      requests_per_day: [10000],
      burst_limit: [10],
      enabled: [true]
    });
  }

  private loadDashboardData(): void {
    this.loading = true;
    
    // Load all enterprise data in parallel
    Promise.all([
      this.loadSSOConfigurations(),
      this.loadSecurityData(),
      this.loadGDPRData(),
      this.loadSOC2Data(),
      this.loadEnterpriseData(),
      this.loadSupportData()
    ]).finally(() => {
      this.loading = false;
    });
  }

  private async loadSSOConfigurations(): Promise<void> {
    try {
      this.ssoConfigurations = await this.ssoService.getSSOConfigurations(this.accountId).toPromise();
    } catch (error) {
      console.error('Error loading SSO configurations:', error);
    }
  }

  private async loadSecurityData(): Promise<void> {
    try {
      const [ipRules, rateLimits, metrics] = await Promise.all([
        this.securityService.getIPWhitelistRules(this.accountId).toPromise(),
        this.securityService.getAPIRateLimits(this.accountId).toPromise(),
        this.securityService.getSecurityMetrics(this.accountId).toPromise()
      ]);
      
      this.ipWhitelistRules = ipRules || [];
      this.apiRateLimits = rateLimits || [];
      this.securityMetrics = metrics || null;
    } catch (error) {
      console.error('Error loading security data:', error);
    }
  }

  private async loadGDPRData(): Promise<void> {
    try {
      const [requests, consents] = await Promise.all([
        this.gdprService.getGDPRRequests(this.accountId).toPromise(),
        this.gdprService.getUserConsents('current').toPromise() // This would need user ID
      ]);
      
      this.gdprRequests = requests || [];
      this.userConsents = consents || [];
    } catch (error) {
      console.error('Error loading GDPR data:', error);
    }
  }

  private async loadSOC2Data(): Promise<void> {
    try {
      const [controls, metrics] = await Promise.all([
        this.soc2Service.getSOC2Controls().toPromise(),
        this.soc2Service.getComplianceMetrics().toPromise()
      ]);
      
      this.soc2Controls = controls || [];
      this.complianceScore = metrics?.overall_compliance_score || 0;
    } catch (error) {
      console.error('Error loading SOC2 data:', error);
    }
  }

  private async loadEnterpriseData(): Promise<void> {
    try {
      const [branding, features] = await Promise.all([
        this.enterpriseService.getEnterpriseBranding(this.accountId).toPromise(),
        this.enterpriseService.getEnterpriseFeatures(this.accountId).toPromise()
      ]);
      
      this.enterpriseBranding = branding;
      this.enterpriseFeatures = features;
    } catch (error) {
      console.error('Error loading enterprise data:', error);
    }
  }

  private async loadSupportData(): Promise<void> {
    try {
      const [tickets, slaData] = await Promise.all([
        this.supportService.getSupportTickets(this.accountId).toPromise(),
        this.supportService.getSLA(this.accountId).toPromise()
      ]);
      
      this.supportTickets = tickets?.tickets || [];
      this.sla = slaData;
    } catch (error) {
      console.error('Error loading support data:', error);
    }
  }

  // SSO Methods
  selectSSOConfiguration(config: SSOConfiguration): void {
    this.selectedSSOConfig = config;
    this.showSSOForm = true;
    this.activeTab = 'sso';
  }

  createSSOConfiguration(): void {
    this.selectedSSOConfig = null;
    this.showSSOForm = true;
    this.activeTab = 'sso';
    this.ssoForm.reset();
  }

  saveSSOConfiguration(): void {
    if (this.ssoForm.invalid) return;
    
    const configData = this.ssoForm.value;
    const saveMethod = this.selectedSSOConfig ? 
      this.ssoService.updateSSOConfiguration(this.selectedSSOConfig.id, configData) :
      this.ssoService.createSSOConfiguration({ ...configData, account_id: this.accountId });
    
    saveMethod.pipe(
      takeUntil(this.destroy$),
      finalize(() => {
        this.showSSOForm = false;
        this.loadSSOConfigurations();
      })
    ).subscribe({
      next: () => {
        // Show success message
      },
      error: (error) => {
        console.error('Error saving SSO configuration:', error);
      }
    });
  }

  testSSOConfiguration(configId: string): void {
    this.ssoService.testSSOConfiguration(configId).subscribe({
      next: (result) => {
        // Show test result
      },
      error: (error) => {
        console.error('Error testing SSO configuration:', error);
      }
    });
  }

  deleteSSOConfiguration(configId: string): void {
    if (confirm('Are you sure you want to delete this SSO configuration?')) {
      this.ssoService.deleteSSOConfiguration(configId).subscribe({
        next: () => {
          this.loadSSOConfigurations();
        },
        error: (error) => {
          console.error('Error deleting SSO configuration:', error);
        }
      });
    }
  }

  // Security Methods
  createIPWhitelistRule(): void {
    this.showSecurityForm = true;
    this.activeTab = 'security';
  }

  createAPIRateLimit(): void {
    this.showSecurityForm = true;
    this.activeTab = 'security';
  }

  // GDPR Methods
  createGDPRRequest(): void {
    this.showGDPRForm = true;
    this.activeTab = 'gdpr';
  }

  // SOC2 Methods
  runComplianceCheck(): void {
    this.soc2Service.runAllComplianceChecks().subscribe({
      next: (result) => {
        // Show compliance check results
        this.loadSOC2Data();
      },
      error: (error) => {
        console.error('Error running compliance check:', error);
      }
    });
  }

  generateSOC2Report(): void {
    this.soc2Service.generateSOC2Report('type2', {
      start_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
      end_date: new Date().toISOString()
    }).subscribe({
      next: (result) => {
        // Show report generation status
      },
      error: (error) => {
        console.error('Error generating SOC2 report:', error);
      }
    });
  }

  // Enterprise Features Methods
  editBranding(): void {
    this.showBrandingForm = true;
    this.activeTab = 'branding';
  }

  updateBranding(): void {
    if (!this.enterpriseBranding) return;
    
    this.enterpriseService.updateEnterpriseBranding(this.accountId, this.enterpriseBranding).subscribe({
      next: () => {
        this.showBrandingForm = false;
        // Show success message
      },
      error: (error) => {
        console.error('Error updating branding:', error);
      }
    });
  }

  // Support Methods
  createSupportTicket(): void {
    this.showSupportForm = true;
    this.activeTab = 'support';
  }

  // UI Helper Methods
  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  closeForms(): void {
    this.showSSOForm = false;
    this.showSecurityForm = false;
    this.showGDPRForm = false;
    this.showSOC2Form = false;
    this.showBrandingForm = false;
    this.showSupportForm = false;
  }

  // Metrics Helper Methods
  getComplianceColor(score: number): string {
    if (score >= 90) return '#10b981'; // green
    if (score >= 70) return '#f59e0b'; // yellow
    return '#ef4444'; // red
  }

  getSecurityScore(): number {
    if (!this.securityMetrics) return 0;
    
    const metrics = this.securityMetrics;
    const weights = {
      blocked_requests: 0.3,
      failed_logins: -0.2,
      unusual_activity_count: -0.2,
      active_incidents: -0.3
    };
    
    let score = 100;
    Object.entries(weights).forEach(([key, weight]) => {
      score += (metrics[key] || 0) * weight;
    });
    
    return Math.max(0, Math.min(100, score));
  }

  getGDPRComplianceScore(): number {
    if (!this.gdprRequests.length) return 100;
    
    const completedRequests = this.gdprRequests.filter(r => r.status === 'completed').length;
    return Math.round((completedRequests / this.gdprRequests.length) * 100);
  }

  getSupportSatisfactionScore(): number {
    if (!this.supportTickets.length) return 0;
    
    const resolvedTickets = this.supportTickets.filter(t => t.status === 'resolved');
    if (!resolvedTickets.length) return 0;
    
    // This would ideally come from actual satisfaction surveys
    return Math.floor(Math.random() * 20) + 80; // Mock 80-100
  }

  // Navigation
  navigateToFeature(feature: string): void {
    this.router.navigate([`/enterprise/${this.accountId}/${feature}`]);
  }
}
