import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface ChatbotMessage {
  id: string;
  conversation_id: string;
  sender_type: 'user' | 'bot' | 'agent';
  message_text: string;
  message_type: 'text' | 'image' | 'button' | 'form' | 'carousel' | 'quick_reply';
  intent?: string;
  confidence_score?: number;
  response_time_ms?: number;
  metadata: any;
  created_at: string;
}

export interface ChatbotConversation {
  id: string;
  user_id: string;
  account_id: string;
  session_id: string;
  conversation_type: 'support' | 'onboarding' | 'guidance' | 'feedback' | 'sales';
  status: 'active' | 'completed' | 'transferred' | 'escalated';
  started_at: string;
  ended_at?: string;
  satisfaction_score?: number;
  resolved: boolean;
  transferred_to?: string;
  escalation_reason?: string;
  metadata: any;
}

export interface ChatbotIntent {
  id: string;
  name: string;
  description: string;
  examples: string[];
  entities: string[];
  responses: ChatbotResponse[];
  confidence_threshold: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChatbotResponse {
  id: string;
  intent_id: string;
  response_type: 'text' | 'image' | 'button' | 'form' | 'carousel' | 'quick_reply';
  content: any;
  conditions?: any;
  follow_up_intents: string[];
  escalation_rules?: any;
  priority: number;
  is_active: boolean;
}

export interface ChatbotKnowledge {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  faq_related: boolean;
  last_updated: string;
  created_by: string;
  created_at: string;
}

export interface ChatbotAnalytics {
  conversation_id: string;
  user_id: string;
  messages_count: number;
  avg_response_time: number;
  resolution_time: number;
  satisfaction_score?: number;
  intents_detected: string[];
  entities_extracted: any;
  escalated: boolean;
  resolved: boolean;
  conversation_type: string;
  started_at: string;
  ended_at?: string;
}

export interface ChatbotConfiguration {
  id: string;
  account_id: string;
  bot_name: string;
  bot_avatar?: string;
  welcome_message: string;
  default_responses: any;
  escalation_settings: any;
  language: string;
  timezone: string;
  working_hours: any;
  offline_message: string;
  analytics_enabled: boolean;
  ai_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChatbotSession {
  id: string;
  user_id: string;
  session_id: string;
  started_at: string;
  last_activity: string;
  message_count: number;
  is_active: boolean;
  context: any;
  metadata: any;
}

export interface ChatbotFeedback {
  id: string;
  conversation_id: string;
  user_id: string;
  message_id: string;
  feedback_type: 'thumbs_up' | 'thumbs_down' | 'star_rating' | 'text';
  rating?: number;
  comment?: string;
  created_at: string;
}

export interface ChatbotEscalation {
  id: string;
  conversation_id: string;
  user_id: string;
  reason: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  escalated_to: string;
  escalated_at: string;
  resolved_at?: string;
  resolution_notes?: string;
  created_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatbotService {
  private readonly apiUrl = '/api/chatbot';
  private currentConversation = new BehaviorSubject<ChatbotConversation | null>(null);
  private conversationMessages = new BehaviorSubject<ChatbotMessage[]>([]);
  private activeSessions = new BehaviorSubject<Map<string, ChatbotSession>>(new Map());
  private botConfiguration = new BehaviorSubject<ChatbotConfiguration | null>(null);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {
    this.loadBotConfiguration();
  }

  // Conversation Management
  createConversation(userId: string, accountId: string, conversationType: string, sessionId?: string): Observable<ChatbotConversation> {
    return this.http.post<ChatbotConversation>(`${this.apiUrl}/conversations`, {
      user_id: userId,
      account_id: accountId,
      conversation_type: conversationType,
      session_id: sessionId || this.generateSessionId()
    }).pipe(
      tap(conversation => {
        this.currentConversation.next(conversation);
        this.conversationMessages.next([]);
      }),
      catchError(this.handleError)
    );
  }

  getConversation(conversationId: string): Observable<ChatbotConversation> {
    return this.http.get<ChatbotConversation>(`${this.apiUrl}/conversations/${conversationId}`).pipe(
      tap(conversation => this.currentConversation.next(conversation)),
      catchError(this.handleError)
    );
  }

  updateConversation(conversationId: string, updates: Partial<ChatbotConversation>): Observable<ChatbotConversation> {
    return this.http.put<ChatbotConversation>(`${this.apiUrl}/conversations/${conversationId}`, updates).pipe(
      tap(updatedConversation => this.currentConversation.next(updatedConversation)),
      catchError(this.handleError)
    );
  }

  endConversation(conversationId: string, satisfactionScore?: number): Observable<ChatbotConversation> {
    return this.http.post<ChatbotConversation>(`${this.apiUrl}/conversations/${conversationId}/end`, {
      satisfaction_score
    }).pipe(
      tap(endedConversation => {
        this.currentConversation.next(endedConversation);
        this.conversationMessages.next([]);
      }),
      catchError(this.handleError)
    );
  }

  // Message Management
  sendMessage(conversationId: string, message: string, messageType: string = 'text'): Observable<ChatbotMessage> {
    return this.http.post<ChatbotMessage>(`${this.apiUrl}/conversations/${conversationId}/messages`, {
      message_text: message,
      message_type: messageType,
      sender_type: 'user'
    }).pipe(
      tap(userMessage => {
        const current = this.conversationMessages.getValue();
        this.conversationMessages.next([...current, userMessage]);
      }),
      switchMap(() => this.processBotResponse(conversationId, message)),
      catchError(this.handleError)
    );
  }

  private processBotResponse(conversationId: string, userMessage: string): Observable<ChatbotMessage> {
    return this.http.post<ChatbotMessage>(`${this.apiUrl}/conversations/${conversationId}/respond`, {
      user_message: userMessage
    }).pipe(
      tap(botMessage => {
        const current = this.conversationMessages.getValue();
        this.conversationMessages.next([...current, botMessage]);
      }),
      catchError(this.handleError)
    );
  }

  getMessages(conversationId: string): Observable<ChatbotMessage[]> {
    return this.http.get<ChatbotMessage[]>(`${this.apiUrl}/conversations/${conversationId}/messages`).pipe(
      tap(messages => this.conversationMessages.next(messages)),
      catchError(this.handleError)
    );
  }

  // Intent Management
  getIntents(accountId: string): Observable<ChatbotIntent[]> {
    return this.http.get<ChatbotIntent[]>(`${this.apiUrl}/intents`, {
      params: { account_id: accountId }
    }).pipe(
      catchError(this.handleError)
    );
  }

  createIntent(intent: Partial<ChatbotIntent>): Observable<ChatbotIntent> {
    return this.http.post<ChatbotIntent>(`${this.apiUrl}/intents`, intent).pipe(
      catchError(this.handleError)
    );
  }

  updateIntent(intentId: string, updates: Partial<ChatbotIntent>): Observable<ChatbotIntent> {
    return this.http.put<ChatbotIntent>(`${this.apiUrl}/intents/${intentId}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  trainIntent(intentId: string, trainingData: any): Observable<{
    training_id: string;
    status: string;
    accuracy_before?: number;
    accuracy_after?: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/intents/${intentId}/train`, trainingData).pipe(
      catchError(this.handleError)
    );
  }

  // Knowledge Base
  getKnowledgeBase(accountId: string, category?: string, search?: string): Observable<ChatbotKnowledge[]> {
    const params: any = { account_id: accountId };
    if (category) params.category = category;
    if (search) params.search = search;
    
    return this.http.get<ChatbotKnowledge[]>(`${this.apiUrl}/knowledge`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  addKnowledgeItem(item: Partial<ChatbotKnowledge>): Observable<ChatbotKnowledge> {
    return this.http.post<ChatbotKnowledge>(`${this.apiUrl}/knowledge`, item).pipe(
      catchError(this.handleError)
    );
  }

  updateKnowledgeItem(itemId: string, updates: Partial<ChatbotKnowledge>): Observable<ChatbotKnowledge> {
    return this.http.put<ChatbotKnowledge>(`${this.apiUrl}/knowledge/${itemId}`, updates).pipe(
      catchError(this.handleError)
    );
  }

  deleteKnowledgeItem(itemId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/knowledge/${itemId}`).pipe(
      catchError(this.handleError)
    );
  }

  searchKnowledge(query: string, accountId: string): Observable<ChatbotKnowledge[]> {
    return this.http.post<ChatbotKnowledge[]>(`${this.apiUrl}/knowledge/search`, {
      query,
      account_id: accountId
    }).pipe(
      catchError(this.handleError)
    );
  }

  // AI-Powered Features
  analyzeMessage(message: string): Observable<{
    intent: string;
    confidence: number;
    entities: any;
    sentiment: string;
    suggested_responses: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/ai/analyze`, { message }).pipe(
      catchError(this.handleError)
    );
  }

  generateResponse(intent: string, context: any, personality?: string): Observable<{
    response: string;
    confidence: number;
    suggested_actions: any[];
    follow_up_questions: string[];
  }> {
    return this.http.post<any>(`${this.apiUrl}/ai/generate-response`, {
      intent,
      context,
      personality
    }).pipe(
      catchError(this.handleError)
    );
  }

  detectLanguage(message: string): Observable<{
    language: string;
    confidence: number;
    translated_message?: string;
  }> {
    return this.http.post<any>(`${this.apiUrl}/ai/detect-language`, { message }).pipe(
      catchError(this.handleError)
    );
  }

  // Configuration Management
  getConfiguration(accountId: string): Observable<ChatbotConfiguration> {
    return this.http.get<ChatbotConfiguration>(`${this.apiUrl}/configuration/${accountId}`).pipe(
      tap(config => this.botConfiguration.next(config)),
      catchError(this.handleError)
    );
  }

  updateConfiguration(accountId: string, config: Partial<ChatbotConfiguration>): Observable<ChatbotConfiguration> {
    return this.http.put<ChatbotConfiguration>(`${this.apiUrl}/configuration/${accountId}`, config).pipe(
      tap(updatedConfig => this.botConfiguration.next(updatedConfig)),
      catchError(this.handleError)
    );
  }

  // Session Management
  createSession(userId: string, sessionId?: string): Observable<ChatbotSession> {
    return this.http.post<ChatbotSession>(`${this.apiUrl}/sessions`, {
      user_id: userId,
      session_id: sessionId || this.generateSessionId()
    }).pipe(
      tap(session => {
        const current = this.activeSessions.getValue();
        current.set(session.id, session);
        this.activeSessions.next(new Map(current));
      }),
      catchError(this.handleError)
    );
  }

  getSession(sessionId: string): Observable<ChatbotSession> {
    return this.http.get<ChatbotSession>(`${this.apiUrl}/sessions/${sessionId}`).pipe(
      catchError(this.handleError)
    );
  }

  updateSession(sessionId: string, updates: Partial<ChatbotSession>): Observable<ChatbotSession> {
    return this.http.put<ChatbotSession>(`${this.apiUrl}/sessions/${sessionId}`, updates).pipe(
      tap(updatedSession => {
        const current = this.activeSessions.getValue();
        current.set(sessionId, updatedSession);
        this.activeSessions.next(new Map(current));
      }),
      catchError(this.handleError)
    );
  }

  // Feedback Management
  addFeedback(feedback: {
    conversation_id: string;
    message_id: string;
    feedback_type: string;
    rating?: number;
    comment?: string;
  }): Observable<ChatbotFeedback> {
    return this.http.post<ChatbotFeedback>(`${this.apiUrl}/feedback`, feedback).pipe(
      catchError(this.handleError)
    );
  }

  getFeedback(conversationId: string): Observable<ChatbotFeedback[]> {
    return this.http.get<ChatbotFeedback[]>(`${this.apiUrl}/feedback/${conversationId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Escalation Management
  escalateConversation(conversationId: string, reason: string, priority: string, escalateTo: string): Observable<ChatbotEscalation> {
    return this.http.post<ChatbotEscalation>(`${this.apiUrl}/escalations`, {
      conversation_id: conversationId,
      reason,
      priority,
      escalated_to: escalateTo
    }).pipe(
      tap(() => {
        // Update conversation status
        if (this.currentConversation.getValue()?.id === conversationId) {
          this.updateConversation(conversationId, { status: 'escalated' }).subscribe();
        }
      }),
      catchError(this.handleError)
    );
  }

  getEscalations(accountId: string, status?: string): Observable<ChatbotEscalation[]> {
    const params: any = { account_id: accountId };
    if (status) params.status = status;
    
    return this.http.get<ChatbotEscalation[]>(`${this.apiUrl}/escalations`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Analytics and Reporting
  getAnalytics(accountId: string, period?: 'day' | 'week' | 'month'): Observable<{
    total_conversations: number;
    resolved_conversations: number;
    resolution_rate: number;
    avg_response_time: number;
    satisfaction_score: number;
    escalation_rate: number;
    top_intents: Array<{
      intent: string;
      count: number;
      percentage: number;
    }>;
    conversation_types: Array<{
      type: string;
      count: number;
      percentage: number;
    }>;
  }> {
    const params: any = { account_id: accountId };
    if (period) params.period = period;
    
    return this.http.get<any>(`${this.apiUrl}/analytics`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  getConversationAnalytics(conversationId: string): Observable<ChatbotAnalytics> {
    return this.http.get<ChatbotAnalytics>(`${this.apiUrl}/analytics/conversation/${conversationId}`).pipe(
      catchError(this.handleError)
    );
  }

  generateReport(accountId: string, reportType: 'performance' | 'satisfaction' | 'escalations', period: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/reports/generate`, {
      params: { account_id: accountId, report_type, period },
      responseType: 'blob'
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Multi-language Support
  getSupportedLanguages(): Observable<Array<{
    code: string;
    name: string;
    native_name: string;
    supported: boolean;
  }>> {
    return this.http.get<any[]>(`${this.apiUrl}/languages`).pipe(
      catchError(this.handleError)
    );
  }

  translateMessage(message: string, targetLanguage: string): Observable<{
    translated_message: string;
    source_language: string;
    confidence: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/translate`, {
      message,
      target_language: targetLanguage
    }).pipe(
      catchError(this.handleError)
    );
  }

  // Quick Actions and Shortcuts
  getQuickActions(conversationType: string): Observable<Array<{
    id: string;
    label: string;
    action: string;
    icon?: string;
    description?: string;
  }>> {
    return this.http.get<any[]>(`${this.apiUrl}/quick-actions`, {
      params: { conversation_type }
    }).pipe(
      catchError(this.handleError)
    );
  }

  executeQuickAction(actionId: string, conversationId: string, context?: any): Observable<ChatbotMessage> {
    return this.http.post<ChatbotMessage>(`${this.apiUrl}/quick-actions/${actionId}/execute`, {
      conversation_id: conversationId,
      context
    }).pipe(
      tap(actionMessage => {
        const current = this.conversationMessages.getValue();
        this.conversationMessages.next([...current, actionMessage]);
      }),
      catchError(this.handleError)
    );
  }

  // Real-time Features
  startTypingIndicator(conversationId: string): Observable<void> {
    // This would typically use WebSockets for real-time typing indicators
    return of(void 0);
  }

  stopTypingIndicator(conversationId: string): Observable<void> {
    return of(void 0);
  }

  // Helper Methods
  private loadBotConfiguration(): void {
    // Load configuration for current account
    // This would typically get the account ID from the current user
    this.getConfiguration('default').subscribe({
      error: () => {
        // Use default configuration if none exists
        this.botConfiguration.next(this.getDefaultConfiguration());
      }
    });
  }

  private getDefaultConfiguration(): ChatbotConfiguration {
    return {
      id: 'default',
      account_id: 'default',
      bot_name: 'GuideCraft Assistant',
      welcome_message: 'Hello! How can I help you today?',
      default_responses: {
        greeting: 'Hello! I\'m here to help you with GuideCraft.',
        not_understood: 'I\'m not sure I understand. Can you rephrase that?',
        escalation: 'Let me connect you with a human agent who can better assist you.',
        offline: 'I\'m currently offline. Please try again later or leave a message.'
      },
      escalation_settings: {
        enabled: true,
        auto_escalate_after: 3,
        escalation_triggers: ['frustration', 'complaint', 'urgent']
      },
      language: 'en',
      timezone: 'UTC',
      working_hours: {
        enabled: false,
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        start_time: '09:00',
        end_time: '17:00'
      },
      offline_message: 'I\'m currently offline. Please leave a message and I\'ll get back to you when I\'m online.',
      analytics_enabled: true,
      ai_enabled: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }

  private generateSessionId(): string {
    return 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
  }

  formatTime(timestamp: string): string {
    return new Date(timestamp).toLocaleTimeString();
  }

  formatDate(timestamp: string): string {
    return new Date(timestamp).toLocaleDateString();
  }

  getConversationDuration(conversation: ChatbotConversation): string {
    const start = new Date(conversation.started_at);
    const end = conversation.ended_at ? new Date(conversation.ended_at) : new Date();
    const duration = Math.floor((end.getTime() - start.getTime()) / 1000 / 60);
    
    if (duration < 60) {
      return `${duration} minutes`;
    } else {
      const hours = Math.floor(duration / 60);
      const minutes = duration % 60;
      return `${hours}h ${minutes}m`;
    }
  }

  // Streams
  getCurrentConversationStream(): Observable<ChatbotConversation | null> {
    return this.currentConversation.asObservable();
  }

  getConversationMessagesStream(): Observable<ChatbotMessage[]> {
    return this.conversationMessages.asObservable();
  }

  getBotConfigurationStream(): Observable<ChatbotConfiguration | null> {
    return this.botConfiguration.asObservable();
  }

  getActiveSessionsStream(): Observable<Map<string, ChatbotSession>> {
    return this.activeSessions.asObservable();
  }

  private handleError(error: any): Observable<never> {
    console.error('Chatbot Service Error:', error);
    return throwError(() => error);
  }
}
