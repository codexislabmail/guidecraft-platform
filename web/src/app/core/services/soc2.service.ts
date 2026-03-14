import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface SOC2Control {
  id: string;
  control_id: string;
  control_name: string;
  control_category?: string;
  control_description: string;
  implementation_status: 'planned' | 'in_progress' | 'implemented' | 'tested';
  last_reviewed_at?: string;
  reviewed_by?: string;
  evidence_files: string[];
  created_at: string;
  updated_at: string;
}

export interface ComplianceCheck {
  id: string;
  control_id: string;
  check_type: 'automated' | 'manual';
  description: string;
  expected_result: string;
  actual_result?: string;
  status: 'pass' | 'fail' | 'warning' | 'not_tested';
  last_run?: string;
  evidence?: string;
  notes?: string;
}

export interface ComplianceReport {
  id: string;
  report_type: 'internal' | 'external' | 'audit';
  period_start: string;
  period_end: string;
  overall_score: number;
  controls_assessed: number;
  controls_passed: number;
  controls_failed: number;
  controls_warning: number;
  findings: Array<{
    control_id: string;
    severity: 'high' | 'medium' | 'low';
    description: string;
    recommendation: string;
    due_date?: string;
  }>;
  generated_at: string;
  generated_by: string;
}

export interface SecurityPolicy {
  id: string;
  name: string;
  category: string;
  description: string;
  version: string;
  effective_date: string;
  review_frequency: 'monthly' | 'quarterly' | 'annually';
  last_reviewed?: string;
  next_review?: string;
  status: 'active' | 'draft' | 'archived';
  content: string;
  approvers: string[];
  attachments: string[];
}

export interface RiskAssessment {
  id: string;
  risk_title: string;
  risk_category: string;
  likelihood: 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
  impact: 'very_low' | 'low' | 'medium' | 'high' | 'very_high';
  risk_score: number;
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  mitigation_plan: string;
  owner: string;
  status: 'identified' | 'assessed' | 'mitigated' | 'accepted' | 'transferred';
  identified_date: string;
  target_date?: string;
  review_date?: string;
}

export interface VendorAssessment {
  id: string;
  vendor_name: string;
  vendor_type: string;
  services_provided: string[];
  risk_level: 'low' | 'medium' | 'high' | 'critical';
  assessment_date: string;
  next_assessment: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  score: number;
  findings: Array<{
    category: string;
    severity: 'high' | 'medium' | 'low';
    finding: string;
    recommendation: string;
  }>;
  documents: string[];
  assessed_by: string;
}

export interface ComplianceMetrics {
  overall_compliance_score: number;
  controls_by_status: Record<string, number>;
  categories_by_score: Record<string, number>;
  open_findings: number;
  high_risk_findings: number;
  overdue_reviews: number;
  vendor_compliance_score: number;
  risk_assessment_score: number;
  policy_compliance_score: number;
}

@Injectable({
  providedIn: 'root'
})
export class SOC2Service {
  private readonly apiUrl = '/api/soc2';
  private complianceMetrics = new BehaviorSubject<ComplianceMetrics | null>(null);
  private activeControls = new BehaviorSubject<SOC2Control[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // SOC2 Controls Management
  getSOC2Controls(category?: string, status?: string): Observable<SOC2Control[]> {
    const params: any = {};
    if (category) params.category = category;
    if (status) params.status = status;
    
    return this.http.get<SOC2Control[]>(`${this.apiUrl}/controls`, { params }).pipe(
      tap(controls => this.activeControls.next(controls)),
      catchError(this.handleError)
    );
  }

  getSOC2Control(id: string): Observable<SOC2Control> {
    return this.http.get<SOC2Control>(`${this.apiUrl}/controls/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  createSOC2Control(control: Partial<SOC2Control>): Observable<SOC2Control> {
    return this.http.post<SOC2Control>(`${this.apiUrl}/controls`, control).pipe(
      catchError(this.handleError)
    );
  }

  updateSOC2Control(id: string, control: Partial<SOC2Control>): Observable<SOC2Control> {
    return this.http.put<SOC2Control>(`${this.apiUrl}/controls/${id}`, control).pipe(
      catchError(this.handleError)
    );
  }

  deleteSOC2Control(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/controls/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  // Compliance Checks
  getComplianceChecks(controlId?: string): Observable<ComplianceCheck[]> {
    const params: any = {};
    if (controlId) params.control_id = controlId;
    
    return this.http.get<ComplianceCheck[]>(`${this.apiUrl}/compliance-checks`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  runComplianceCheck(controlId: string): Observable<ComplianceCheck> {
    return this.http.post<ComplianceCheck>(`${this.apiUrl}/compliance-checks/run`, { control_id: controlId }).pipe(
      catchError(this.handleError)
    );
  }

  runAllComplianceChecks(): Observable<{ results: ComplianceCheck[]; summary: any }> {
    return this.http.post<{ results: ComplianceCheck[]; summary: any }>(`${this.apiUrl}/compliance-checks/run-all`, {}).pipe(
      catchError(this.handleError)
    );
  }

  updateComplianceCheck(id: string, check: Partial<ComplianceCheck>): Observable<ComplianceCheck> {
    return this.http.put<ComplianceCheck>(`${this.apiUrl}/compliance-checks/${id}`, check).pipe(
      catchError(this.handleError)
    );
  }

  // Compliance Reports
  getComplianceReports(reportType?: string): Observable<ComplianceReport[]> {
    const params: any = {};
    if (reportType) params.report_type = reportType;
    
    return this.http.get<ComplianceReport[]>(`${this.apiUrl}/reports`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  generateComplianceReport(report: {
    report_type: 'internal' | 'external' | 'audit';
    period_start: string;
    period_end: string;
    include_evidence: boolean;
  }): Observable<ComplianceReport> {
    return this.http.post<ComplianceReport>(`${this.apiUrl}/reports/generate`, report).pipe(
      catchError(this.handleError)
    );
  }

  downloadComplianceReport(reportId: string, format: 'pdf' | 'excel'): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/reports/${reportId}/download`, {
      params: { format },
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Security Policies
  getSecurityPolicies(category?: string, status?: string): Observable<SecurityPolicy[]> {
    const params: any = {};
    if (category) params.category = category;
    if (status) params.status = status;
    
    return this.http.get<SecurityPolicy[]>(`${this.apiUrl}/policies`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createSecurityPolicy(policy: Partial<SecurityPolicy>): Observable<SecurityPolicy> {
    return this.http.post<SecurityPolicy>(`${this.apiUrl}/policies`, policy).pipe(
      catchError(this.handleError)
    );
  }

  updateSecurityPolicy(id: string, policy: Partial<SecurityPolicy>): Observable<SecurityPolicy> {
    return this.http.put<SecurityPolicy>(`${this.apiUrl}/policies/${id}`, policy).pipe(
      catchError(this.handleError)
    );
  }

  approveSecurityPolicy(id: string, approverComments?: string): Observable<SecurityPolicy> {
    return this.http.post<SecurityPolicy>(`${this.apiUrl}/policies/${id}/approve`, {
      approver_comments: approverComments
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Risk Assessments
  getRiskAssessments(status?: string, category?: string): Observable<RiskAssessment[]> {
    const params: any = {};
    if (status) params.status = status;
    if (category) params.category = category;
    
    return this.http.get<RiskAssessment[]>(`${this.apiUrl}/risk-assessments`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createRiskAssessment(risk: Partial<RiskAssessment>): Observable<RiskAssessment> {
    return this.http.post<RiskAssessment>(`${this.apiUrl}/risk-assessments`, risk).pipe(
      catchError(this.handleError)
    );
  }

  updateRiskAssessment(id: string, risk: Partial<RiskAssessment>): Observable<RiskAssessment> {
    return this.http.put<RiskAssessment>(`${this.apiUrl}/risk-assessments/${id}`, risk).pipe(
      catchError(this.handleError)
    );
  }

  calculateRiskScore(likelihood: string, impact: string): number {
    const likelihoodScores = { very_low: 1, low: 2, medium: 3, high: 4, very_high: 5 };
    const impactScores = { very_low: 1, low: 2, medium: 3, high: 4, very_high: 5 };
    
    const likelihoodScore = likelihoodScores[likelihood as keyof typeof likelihoodScores] || 3;
    const impactScore = impactScores[impact as keyof typeof impactScores] || 3;
    
    return likelihoodScore * impactScore;
  }

  // Vendor Assessments
  getVendorAssessments(status?: string, riskLevel?: string): Observable<VendorAssessment[]> {
    const params: any = {};
    if (status) params.status = status;
    if (riskLevel) params.risk_level = riskLevel;
    
    return this.http.get<VendorAssessment[]>(`${this.apiUrl}/vendor-assessments`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  createVendorAssessment(assessment: Partial<VendorAssessment>): Observable<VendorAssessment> {
    return this.http.post<VendorAssessment>(`${this.apiUrl}/vendor-assessments`, assessment).pipe(
      catchError(this.handleError)
    );
  }

  updateVendorAssessment(id: string, assessment: Partial<VendorAssessment>): Observable<VendorAssessment> {
    return this.http.put<VendorAssessment>(`${this.apiUrl}/vendor-assessments/${id}`, assessment).pipe(
      catchError(this.handleError)
    );
  }

  // Evidence Management
  uploadEvidence(controlId: string, file: File, description: string): Observable<{ id: string; url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('control_id', controlId);
    formData.append('description', description);
    
    return this.http.post<{ id: string; url: string }>(`${this.apiUrl}/evidence/upload`, formData).pipe(
      catchError(this.handleError)
    );
  }

  getEvidenceFiles(controlId?: string): Observable<Array<{ id: string; name: string; url: string; uploaded_at: string }>> {
    const params: any = {};
    if (controlId) params.control_id = controlId;
    
    return this.http.get<any[]>(`${this.apiUrl}/evidence`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  deleteEvidence(evidenceId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/evidence/${evidenceId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Compliance Metrics
  getComplianceMetrics(): Observable<ComplianceMetrics> {
    return this.http.get<ComplianceMetrics>(`${this.apiUrl}/metrics`).pipe(
      tap(metrics => this.complianceMetrics.next(metrics)),
      catchError(this.handleError)
    );
  }

  getComplianceMetricsStream(): Observable<ComplianceMetrics | null> {
    return this.complianceMetrics.asObservable();
  }

  getActiveControlsStream(): Observable<SOC2Control[]> {
    return this.activeControls.asObservable();
  }

  // Audit Trail
  getAuditTrail(entityType: string, entityId?: string): Observable<Array<{
    id: string;
    entity_type: string;
    entity_id: string;
    action: string;
    old_values?: any;
    new_values?: any;
    user_id: string;
    timestamp: string;
    ip_address?: string;
  }>> {
    const params: any = { entity_type: entityType };
    if (entityId) params.entity_id = entityId;
    
    return this.http.get<any[]>(`${this.apiUrl}/audit-trail`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Dashboard Data
  getDashboardData(): Observable<{
    overall_score: number;
    controls_summary: {
      total: number;
      implemented: number;
      tested: number;
      in_progress: number;
      planned: number;
    };
    recent_findings: Array<{
      control_id: string;
      severity: string;
      description: string;
      created_at: string;
    }>;
    upcoming_reviews: Array<{
      control_id: string;
      control_name: string;
      next_review: string;
      days_overdue: number;
    }>;
    risk_summary: {
      total_risks: number;
      high_risks: number;
      medium_risks: number;
      low_risks: number;
    };
  }> {
    return this.http.get<any>(`${this.apiUrl}/dashboard`).pipe(
      catchError(this.handleError)
    );
  }

  // SOC2 Type I and Type II Reports
  generateSOC2Report(reportType: 'type1' | 'type2', period: {
    start_date: string;
    end_date: string;
  }): Observable<{ report_id: string; status: string }> {
    return this.http.post<any>(`${this.apiUrl}/soc2-reports/generate`, {
      report_type: reportType,
      ...period
    }).pipe(
      catchError(this.handleError)
    );
  }

  getSOC2ReportStatus(reportId: string): Observable<{
    id: string;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    progress: number;
    download_url?: string;
    error_message?: string;
  }> {
    return this.http.get<any>(`${this.apiUrl}/soc2-reports/${reportId}/status`).pipe(
      catchError(this.handleError)
    );
  }

  // Helper Methods
  calculateComplianceScore(controls: SOC2Control[]): number {
    if (controls.length === 0) return 0;
    
    const statusWeights = {
      implemented: 1.0,
      tested: 1.0,
      in_progress: 0.5,
      planned: 0.25
    };
    
    const totalScore = controls.reduce((sum, control) => {
      return sum + (statusWeights[control.implementation_status] || 0);
    }, 0);
    
    return Math.round((totalScore / controls.length) * 100);
  }

  getOverdueReviews(controls: SOC2Control[]): SOC2Control[] {
    const now = new Date();
    return controls.filter(control => {
      if (!control.last_reviewed_at) return true;
      
      const lastReviewed = new Date(control.last_reviewed_at);
      const daysSinceReview = Math.floor((now.getTime() - lastReviewed.getTime()) / (1000 * 60 * 60 * 24));
      
      return daysSinceReview > 90; // Overdue if more than 90 days
    });
  }

  private handleError(error: any): Observable<never> {
    console.error('SOC2 Service Error:', error);
    return throwError(() => error);
  }
}
