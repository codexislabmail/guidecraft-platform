import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface SupportTicket {
  id: string;
  account_id: string;
  user_id: string;
  subject: string;
  description: string;
  category?: string;
  priority: 'low' | 'normal' | 'high' | 'urgent' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  resolution_notes?: string;
}

export interface SupportTicketResponse {
  id: string;
  ticket_id: string;
  user_id: string;
  is_internal: boolean;
  content: string;
  created_at: string;
}

export interface ServiceLevelAgreement {
  id: string;
  account_id: string;
  plan_name: string;
  response_time_hours: number;
  resolution_time_hours: number;
  uptime_percentage: number;
  support_hours: string;
  escalation_policy: any;
  created_at: string;
  updated_at: string;
}

export interface SupportMetrics {
  total_tickets: number;
  tickets_by_status: Record<string, number>;
  tickets_by_priority: Record<string, number>;
  tickets_by_category: Record<string, number>;
  average_response_time: number;
  average_resolution_time: number;
  sla_compliance_rate: number;
  customer_satisfaction_score: number;
  tickets_overdue: number;
  tickets_unassigned: number;
}

export interface SupportAgent {
  id: string;
  name: string;
  email: string;
  avatar_url?: string;
  specializations: string[];
  current_tickets: number;
  average_resolution_time: number;
  customer_rating: number;
  is_online: boolean;
  availability: {
    timezone: string;
    working_hours: {
      start: string;
      end: string;
    };
    days: string[];
  };
}

export interface EscalationRule {
  id: string;
  account_id: string;
  name: string;
  trigger_conditions: {
    priority?: string[];
    category?: string[];
    time_elapsed_hours?: number;
    customer_tier?: string;
  };
  escalation_actions: {
    notify_agent?: boolean;
    notify_manager?: boolean;
    reassign_to_level?: number;
    create_incident?: boolean;
    send_email?: boolean;
  };
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerSatisfactionSurvey {
  id: string;
  ticket_id: string;
  user_id: string;
  rating: number;
  feedback?: string;
  categories: {
    response_time: number;
    solution_quality: number;
    agent_courtesy: number;
    overall_experience: number;
  };
  submitted_at: string;
}

export interface SupportKnowledgeBase {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  helpful_count: number;
  view_count: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface SupportAnalytics {
  period: string;
  ticket_volume: Array<{
    date: string;
    count: number;
    resolved: number;
  }>;
  response_time_distribution: Array<{
    time_range: string;
    count: number;
    percentage: number;
  }>;
  top_categories: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  agent_performance: Array<{
    agent_id: string;
    agent_name: string;
    tickets_handled: number;
    avg_resolution_time: number;
    customer_rating: number;
  }>;
  customer_satisfaction: {
    overall_rating: number;
    rating_distribution: Record<string, number>;
    feedback_summary: string[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class SupportService {
  private readonly apiUrl = '/api/support';
  private currentTickets = new BehaviorSubject<SupportTicket[]>([]);
  private supportMetrics = new BehaviorSubject<SupportMetrics | null>(null);
  private activeAgents = new BehaviorSubject<SupportAgent[]>([]);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {}

  // Support Tickets Management
  getSupportTickets(accountId: string, filters?: {
    status?: string;
    priority?: string;
    category?: string;
    assigned_to?: string;
    date_from?: string;
    date_to?: string;
    limit?: number;
    offset?: number;
  }): Observable<{ tickets: SupportTicket[]; total: number }> {
    const params: any = { account_id: accountId };
    if (filters) {
      Object.assign(params, filters);
    }
    
    return this.http.get<{ tickets: SupportTicket[]; total: number }>(`${this.apiUrl}/tickets`, { params }).pipe(
      tap(response => this.currentTickets.next(response.tickets)),
      catchError(this.handleError)
    );
  }

  createSupportTicket(ticket: {
    account_id: string;
    user_id: string;
    subject: string;
    description: string;
    category?: string;
    priority?: string;
    attachments?: File[];
  }): Observable<SupportTicket> {
    const formData = new FormData();
    formData.append('account_id', ticket.account_id);
    formData.append('user_id', ticket.user_id);
    formData.append('subject', ticket.subject);
    formData.append('description', ticket.description);
    if (ticket.category) formData.append('category', ticket.category);
    if (ticket.priority) formData.append('priority', ticket.priority);
    
    if (ticket.attachments) {
      ticket.attachments.forEach((file, index) => {
        formData.append(`attachment_${index}`, file);
      });
    }
    
    return this.http.post<SupportTicket>(`${this.apiUrl}/tickets`, formData).pipe(
      catchError(this.handleError)
    );
  }

  updateSupportTicket(id: string, updates: Partial<SupportTicket>): Observable<SupportTicket> {
    return this.http.put<SupportTicket>(`${this.apiUrl}/tickets/${id}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  assignSupportTicket(id: string, agentId: string): Observable<SupportTicket> {
    return this.http.post<SupportTicket>(`${this.apiUrl}/tickets/${id}/assign`, { agent_id: agentId }).pipe(
      catchError(this.handleError)
    );
  }

  resolveSupportTicket(id: string, resolution: { notes?: string; satisfaction_survey?: boolean }): Observable<SupportTicket> {
    return this.http.post<SupportTicket>(`${this.apiUrl}/tickets/${id}/resolve`, resolution).pipe(
      catchError(this.handleError)
    );
  }

  closeSupportTicket(id: string): Observable<SupportTicket> {
    return this.http.post<SupportTicket>(`${this.apiUrl}/tickets/${id}/close`, {}).pipe(
      catchError(this.handleError)
    );
  }

  reopenSupportTicket(id: string, reason: string): Observable<SupportTicket> {
    return this.http.post<SupportTicket>(`${this.apiUrl}/tickets/${id}/reopen`, { reason }).pipe(
      catchError(this.handleError)
    );
  }

  // Ticket Responses
  getTicketResponses(ticketId: string): Observable<SupportTicketResponse[]> {
    return this.http.get<SupportTicketResponse[]>(`${this.apiUrl}/tickets/${ticketId}/responses`).pipe(
      catchError(this.handleError)
    );
  }

  addTicketResponse(ticketId: string, response: {
    content: string;
    is_internal: boolean;
    attachments?: File[];
  }): Observable<SupportTicketResponse> {
    const formData = new FormData();
    formData.append('content', response.content);
    formData.append('is_internal', response.is_internal.toString());
    
    if (response.attachments) {
      response.attachments.forEach((file, index) => {
        formData.append(`attachment_${index}`, file);
      });
    }
    
    return this.http.post<SupportTicketResponse>(`${this.apiUrl}/tickets/${ticketId}/responses`, formData).pipe(
      catchError(this.handleError)
    );
  }

  // Service Level Agreements
  getSLA(accountId: string): Observable<ServiceLevelAgreement> {
    return this.http.get<ServiceLevelAgreement>(`${this.apiUrl}/sla/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateSLA(accountId: string, sla: Partial<ServiceLevelAgreement>): Observable<ServiceLevelAgreement> {
    return this.http.put<ServiceLevelAgreement>(`${this.apiUrl}/sla/${accountId}`, sla).pipe(
      catchError(this.handleError)
    );
  }

  checkSLACompliance(ticketId: string): Observable<{
    is_compliant: boolean;
    response_time_remaining?: number;
    resolution_time_remaining?: number;
    sla_breached: boolean[];
  }> {
    return this.http.get<any>(`${this.apiUrl}/tickets/${ticketId}/sla-compliance`).pipe(
      catchError(this.handleError)
    );
  }

  // Support Metrics and Analytics
  getSupportMetrics(accountId: string, period?: 'day' | 'week' | 'month' | 'quarter' | 'year'): Observable<SupportMetrics> {
    const params: any = { account_id: accountId };
    if (period) params.period = period;
    
    return this.http.get<SupportMetrics>(`${this.apiUrl}/metrics`, { params }).pipe(
      tap(metrics => this.supportMetrics.next(metrics)),
      catchError(this.handleError)
    );
  }

  getSupportAnalytics(accountId: string, period: 'week' | 'month' | 'quarter'): Observable<SupportAnalytics> {
    return this.http.get<SupportAnalytics>(`${this.apiUrl}/analytics`, {
      params: { account_id: accountId, period }
    }).pipe(
      catchError(this.handleError)
    );
  }

  generateSupportReport(accountId: string, reportType: 'performance' | 'sla' | 'customer_satisfaction', period: {
    from: string;
    to: string;
  }): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/reports/generate`, {
      account_id: accountId,
      report_type: reportType,
      period
    }, {
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Support Agents
  getSupportAgents(accountId: string): Observable<SupportAgent[]> {
    return this.http.get<SupportAgent[]>(`${this.apiUrl}/agents/${accountId}`).pipe(
      tap(agents => this.activeAgents.next(agents)),
      catchError(this.handleError)
    );
  }

  getSupportAgent(agentId: string): Observable<SupportAgent> {
    return this.http.get<SupportAgent>(`${this.apiUrl}/agents/${agentId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateSupportAgent(agentId: string, updates: Partial<SupportAgent>): Observable<SupportAgent> {
    return this.http.put<SupportAgent>(`${this.apiUrl}/agents/${agentId}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  getAgentPerformance(agentId: string, period?: 'week' | 'month' | 'quarter'): Observable<{
    tickets_handled: number;
    average_resolution_time: number;
    customer_rating: number;
    sla_compliance_rate: number;
    response_time_distribution: Record<string, number>;
    top_categories: Array<{ category: string; count: number }>;
  }> {
    const params: any = {};
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/agents/${agentId}/performance`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Escalation Rules
  getEscalationRules(accountId: string): Observable<EscalationRule[]> {
    return this.http.get<EscalationRule[]>(`${this.apiUrl}/escalation-rules/${accountId}`).pipe(
      catchError(this.handleError)
    );
  }

  createEscalationRule(accountId: string, rule: Partial<EscalationRule>): Observable<EscalationRule> {
    return this.http.post<EscalationRule>(`${this.apiUrl}/escalation-rules/${accountId}`, rule).pipe(
      catchError(this.handleError)
    );
  }

  updateEscalationRule(id: string, rule: Partial<EscalationRule>): Observable<EscalationRule> {
    return this.http.put<EscalationRule>(`${this.apiUrl}/escalation-rules/${id}`, rule).pipe(
      catchError(this.handleError)
    );
  }

  deleteEscalationRule(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/escalation-rules/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  // Customer Satisfaction
  createSatisfactionSurvey(survey: {
    ticket_id: string;
    user_id: string;
    rating: number;
    feedback?: string;
    categories?: {
      response_time?: number;
      solution_quality?: number;
      agent_courtesy?: number;
      overall_experience?: number;
    };
  }): Observable<CustomerSatisfactionSurvey> {
    return this.http.post<CustomerSatisfactionSurvey>(`${this.apiUrl}/satisfaction-surveys`, survey).pipe(
      catchError(this.handleError)
    );
  }

  getSatisfactionSurveys(accountId: string, period?: 'week' | 'month' | 'quarter'): Observable<CustomerSatisfactionSurvey[]> {
    const params: any = { account_id: accountId };
    if (period) params.period = period;
    
    return this.http.get<CustomerSatisfactionSurvey[]>(`${this.apiUrl}/satisfaction-surveys`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Knowledge Base
  getKnowledgeBaseArticles(accountId: string, category?: string, search?: string): Observable<SupportKnowledgeBase[]> {
    const params: any = { account_id: accountId };
    if (category) params.category = category;
    if (search) params.search = search;
    
    return this.http.get<SupportKnowledgeBase[]>(`${this.apiUrl}/knowledge-base`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getKnowledgeBaseArticle(articleId: string): Observable<SupportKnowledgeBase> {
    return this.http.get<SupportKnowledgeBase>(`${this.apiUrl}/knowledge-base/${articleId}`).pipe(
      catchError(this.handleError)
    );
  }

  createKnowledgeBaseArticle(article: Partial<SupportKnowledgeBase>): Observable<SupportKnowledgeBase> {
    return this.http.post<SupportKnowledgeBase>(`${this.apiUrl}/knowledge-base`, article).pipe(
      catchError(this.handleError)
    );
  }

  updateKnowledgeBaseArticle(articleId: string, article: Partial<SupportKnowledgeBase>): Observable<SupportKnowledgeBase> {
    return this.http.put<SupportKnowledgeBase>(`${this.apiUrl}/knowledge-base/${articleId}`, article).pipe(
      catchError(this.handleError)
    );
  }

  rateKnowledgeBaseArticle(articleId: string, helpful: boolean): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/knowledge-base/${articleId}/rate`, { helpful }).pipe(
      catchError(this.handleError)
    );
  }

  // Priority Support Features
  requestPrioritySupport(accountId: string, request: {
    reason: string;
    urgency: 'high' | 'critical';
    expected_impact: string;
    contact_person: string;
  }): Observable<{ request_id: string; estimated_response_time: string }> {
    return this.http.post<any>(`${this.apiUrl}/priority-support/${accountId}`, request).pipe(
      catchError(this.handleError)
    );
  }

  getPrioritySupportStatus(accountId: string): Observable<{
    has_priority_support: boolean;
    plan_level: string;
    response_time_guarantee: string;
    dedicated_account_manager?: {
      name: string;
      email: string;
      phone: string;
    };
    escalation_contacts: Array<{
      role: string;
      name: string;
      email: string;
      phone: string;
    }>;
  }> {
    return this.http.get<any>(`${this.apiUrl}/priority-support/${accountId}/status`).pipe(
      catchError(this.handleError)
    );
  }

  // Streams
  getCurrentTicketsStream(): Observable<SupportTicket[]> {
    return this.currentTickets.asObservable();
  }

  getSupportMetricsStream(): Observable<SupportMetrics | null> {
    return this.supportMetrics.asObservable();
  }

  getActiveAgentsStream(): Observable<SupportAgent[]> {
    return this.activeAgents.asObservable();
  }

  // Real-time Support
  startSupportMonitoring(accountId: string): Observable<any> {
    // This would typically use WebSockets or Server-Sent Events
    // For now, return a mock implementation
    return new Observable(observer => {
      const interval = setInterval(() => {
        this.getSupportMetrics(accountId).subscribe({
          next: metrics => observer.next({ type: 'metrics', data: metrics }),
          error: error => observer.error(error)
        });
      }, 30000); // Update every 30 seconds

      return () => clearInterval(interval);
    });
  }

  // Helper Methods
  calculateSLACompliance(ticket: SupportTicket, sla: ServiceLevelAgreement): {
    response_compliant: boolean;
    resolution_compliant: boolean;
    response_time_remaining?: number;
    resolution_time_remaining?: number;
  } {
    const now = new Date();
    const created = new Date(ticket.created_at);
    const responseTimeHours = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
    
    const responseCompliant = responseTimeHours <= sla.response_time_hours;
    const responseTimeRemaining = responseCompliant ? 
      (sla.response_time_hours - responseTimeHours) * 60 : undefined; // in minutes
    
    let resolutionCompliant = true;
    let resolutionTimeRemaining;
    
    if (ticket.status === 'resolved' && ticket.resolved_at) {
      const resolved = new Date(ticket.resolved_at);
      const resolutionTimeHours = (resolved.getTime() - created.getTime()) / (1000 * 60 * 60);
      resolutionCompliant = resolutionTimeHours <= sla.resolution_time_hours;
    } else if (ticket.status !== 'resolved') {
      const resolutionTimeHours = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
      resolutionCompliant = resolutionTimeHours <= sla.resolution_time_hours;
      resolutionTimeRemaining = resolutionCompliant ? 
        (sla.resolution_time_hours - resolutionTimeHours) * 60 : undefined; // in minutes
    }
    
    return {
      response_compliant: responseCompliant,
      resolution_compliant: resolutionCompliant,
      response_time_remaining: responseTimeRemaining,
      resolution_time_remaining: resolutionTimeRemaining
    };
  }

  getPriorityColor(priority: string): string {
    const colors = {
      low: '#10b981',
      normal: '#3b82f6',
      high: '#f59e0b',
      urgent: '#ef4444',
      critical: '#7c3aed'
    };
    return colors[priority as keyof typeof colors] || '#6b7280';
  }

  getStatusColor(status: string): string {
    const colors = {
      open: '#3b82f6',
      in_progress: '#f59e0b',
      resolved: '#10b981',
      closed: '#6b7280'
    };
    return colors[status as keyof typeof colors] || '#6b7280';
  }

  private handleError(error: any): Observable<never> {
    console.error('Support Service Error:', error);
    return throwError(() => error);
  }
}
