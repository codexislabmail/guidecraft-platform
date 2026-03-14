import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';

export interface Webhook {
  id: string;
  name: string;
  description?: string;
  url: string;
  events: string[];
  secretKey?: string;
  active: boolean;
  retryConfig: {
    maxAttempts: number;
    backoffSeconds: number[];
  };
  headers: Record<string, string>;
  rateLimit: {
    requestsPerMinute: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  eventType: string;
  payload: any;
  responseCode?: number;
  responseBody?: string;
  responseHeaders?: Record<string, string>;
  attemptNumber: number;
  status: 'pending' | 'success' | 'failed' | 'retrying';
  nextRetryAt?: string;
  createdAt: string;
  completedAt?: string;
}

export interface Integration {
  id: string;
  provider: string;
  name: string;
  description?: string;
  config: any;
  credentials?: any;
  active: boolean;
  lastSyncAt?: string;
  syncStatus: 'pending' | 'syncing' | 'success' | 'error';
  syncError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationEvent {
  id: string;
  integrationId: string;
  eventType: string;
  targetEvent: string;
  mappingConfig: any;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class IntegrationService {
  private webhookDeliveries$ = new BehaviorSubject<WebhookDelivery[]>([]);
  private integrations$ = new BehaviorSubject<Integration[]>([]);

  constructor(
    private supabaseService: SupabaseService,
    private http: HttpClient
  ) {
    this.startWebhookProcessor();
  }

  // Webhook Management
  async getWebhooks(): Promise<Webhook[]> {
    try {
      const { data, error } = await this.supabaseService.select('webhooks');
      if (error) throw error;
      
      return (data || []).map(this.parseWebhook);
    } catch (error) {
      console.error('Error fetching webhooks:', error);
      return [];
    }
  }

  async createWebhook(webhook: Partial<Webhook>): Promise<Webhook> {
    try {
      const webhookData = {
        name: webhook.name,
        description: webhook.description,
        url: webhook.url,
        events: webhook.events,
        secret_key: webhook.secretKey,
        active: webhook.active !== false,
        retry_config: webhook.retryConfig || { maxAttempts: 3, backoffSeconds: [60, 300, 900] },
        headers: webhook.headers || {},
        rate_limit: webhook.rateLimit || { requestsPerMinute: 60 }
      };

      const { data, error } = await this.supabaseService.insert('webhooks', webhookData);
      if (error) throw error;
      
      return this.parseWebhook((data as any)[0]);
    } catch (error) {
      console.error('Error creating webhook:', error);
      throw error;
    }
  }

  async updateWebhook(id: string, updates: Partial<Webhook>): Promise<Webhook> {
    try {
      const updateData: any = {
        name: updates.name,
        description: updates.description,
        url: updates.url,
        events: updates.events,
        active: updates.active,
        headers: updates.headers,
        rate_limit: updates.rateLimit
      };

      if (updates.secretKey !== undefined) {
        updateData.secret_key = updates.secretKey;
      }

      if (updates.retryConfig) {
        updateData.retry_config = updates.retryConfig;
      }

      const { data, error } = await this.supabaseService.update('webhooks', updateData, { id });
      if (error) throw error;
      
      return this.parseWebhook((data as any)[0]);
    } catch (error) {
      console.error('Error updating webhook:', error);
      throw error;
    }
  }

  async deleteWebhook(id: string): Promise<void> {
    try {
      const { error } = await this.supabaseService.delete('webhooks', { id });
      if (error) throw error;
    } catch (error) {
      console.error('Error deleting webhook:', error);
      throw error;
    }
  }

  async testWebhook(webhookId: string, eventType: string, payload: any): Promise<boolean> {
    try {
      const webhook = await this.getWebhookById(webhookId);
      if (!webhook) throw new Error('Webhook not found');

      const success = await this.deliverWebhook(webhook, eventType, payload);
      return success;
    } catch (error) {
      console.error('Error testing webhook:', error);
      return false;
    }
  }

  // Integration Management
  async getIntegrations(): Promise<Integration[]> {
    try {
      const { data, error } = await this.supabaseService.select('integrations');
      if (error) throw error;
      
      return (data || []).map(this.parseIntegration);
    } catch (error) {
      console.error('Error fetching integrations:', error);
      return [];
    }
  }

  async createIntegration(integration: Partial<Integration>): Promise<Integration> {
    try {
      const integrationData = {
        provider: integration.provider,
        name: integration.name,
        description: integration.description,
        config: integration.config,
        credentials: integration.credentials,
        active: integration.active !== false
      };

      const { data, error } = await this.supabaseService.insert('integrations', integrationData);
      if (error) throw error;
      
      return this.parseIntegration((data as any)[0]);
    } catch (error) {
      console.error('Error creating integration:', error);
      throw error;
    }
  }

  async updateIntegration(id: string, updates: Partial<Integration>): Promise<Integration> {
    try {
      const updateData: any = {
        name: updates.name,
        description: updates.description,
        config: updates.config,
        active: updates.active
      };

      if (updates.credentials !== undefined) {
        updateData.credentials = updates.credentials;
      }

      const { data, error } = await this.supabaseService.update('integrations', updateData, { id });
      if (error) throw error;
      
      return this.parseIntegration((data as any)[0]);
    } catch (error) {
      console.error('Error updating integration:', error);
      throw error;
    }
  }

  async deleteIntegration(id: string): Promise<void> {
    try {
      const { error } = await this.supabaseService.delete('integrations', { id });
      if (error) throw error;
    } catch (error) {
      console.error('Error deleting integration:', error);
      throw error;
    }
  }

  async syncIntegration(id: string): Promise<boolean> {
    try {
      const integration = await this.getIntegrationById(id);
      if (!integration) throw new Error('Integration not found');

      // Update sync status
      await this.updateIntegration(id, { syncStatus: 'syncing' } as any);

      // Perform sync based on provider
      const success = await this.performIntegrationSync(integration);

      // Update sync status
      await this.updateIntegration(id, {
        syncStatus: success ? 'success' : 'error',
        lastSyncAt: new Date().toISOString(),
        syncError: success ? undefined : 'Sync failed'
      } as any);

      return success;
    } catch (error) {
      console.error('Error syncing integration:', error);
      return false;
    }
  }

  // Third-party integration methods
  async sendSlackNotification(webhookUrl: string, message: string, channel?: string): Promise<boolean> {
    try {
      const payload = {
        text: message,
        channel: channel || '#general',
        username: 'GuideCraft'
      };

      const headers = new HttpHeaders({
        'Content-Type': 'application/json'
      });

      const response = await this.http.post(webhookUrl, payload, { headers }).toPromise();
      return true;
    } catch (error) {
      console.error('Error sending Slack notification:', error);
      return false;
    }
  }

  async sendTeamsNotification(webhookUrl: string, message: string, title?: string): Promise<boolean> {
    try {
      const payload = {
        "@type": "MessageCard",
        "@context": "http://schema.org/extensions",
        "themeColor": "0076D7",
        "summary": title || "GuideCraft Notification",
        "sections": [{
          "activityTitle": title || "GuideCraft",
          "activitySubtitle": message,
          "markdown": true
        }]
      };

      const headers = new HttpHeaders({
        'Content-Type': 'application/json'
      });

      const response = await this.http.post(webhookUrl, payload, { headers }).toPromise();
      return true;
    } catch (error) {
      console.error('Error sending Teams notification:', error);
      return false;
    }
  }

  async trackGoogleAnalytics(trackingId: string, event: string, parameters?: any): Promise<boolean> {
    try {
      // This would typically use the Google Analytics Measurement Protocol
      const payload = {
        v: '1',
        tid: trackingId,
        t: 'event',
        ec: 'GuideCraft',
        ea: event,
        ...parameters
      };

      const headers = new HttpHeaders({
        'Content-Type': 'application/x-www-form-urlencoded'
      });

      const body = new URLSearchParams(payload as any).toString();
      const response = await this.http.post(
        'https://www.google-analytics.com/collect',
        body,
        { headers, responseType: 'text' }
      ).toPromise();

      return true;
    } catch (error) {
      console.error('Error tracking Google Analytics event:', error);
      return false;
    }
  }

  async syncHubSpotContact(portalId: string, apiKey: string, contactData: any): Promise<boolean> {
    try {
      const headers = new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      });

      const response = await this.http.post(
        `https://api.hubapi.com/crm/v3/objects/contacts`,
        {
          properties: contactData
        },
        { headers }
      ).toPromise();

      return true;
    } catch (error) {
      console.error('Error syncing HubSpot contact:', error);
      return false;
    }
  }

  async syncSalesforceLead(instanceUrl: string, accessToken: string, leadData: any): Promise<boolean> {
    try {
      const headers = new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      });

      const response = await this.http.post(
        `${instanceUrl}/services/data/v52.0/sobjects/Lead/`,
        leadData,
        { headers }
      ).toPromise();

      return true;
    } catch (error) {
      console.error('Error syncing Salesforce lead:', error);
      return false;
    }
  }

  // Event triggering
  async triggerEvent(eventType: string, payload: any): Promise<void> {
    try {
      // Get active webhooks for this event
      const webhooks = await this.getWebhooks();
      const relevantWebhooks = webhooks.filter(w => w.active && w.events.includes(eventType));

      // Deliver webhooks
      const deliveryPromises = relevantWebhooks.map(webhook => 
        this.deliverWebhook(webhook, eventType, payload)
      );

      await Promise.allSettled(deliveryPromises);

      // Trigger integration events
      await this.triggerIntegrationEvents(eventType, payload);
    } catch (error) {
      console.error('Error triggering event:', error);
    }
  }

  // Private helper methods
  private parseWebhook(data: any): Webhook {
    return {
      id: data.id,
      name: data.name,
      description: data.description,
      url: data.url,
      events: data.events,
      secretKey: data.secret_key,
      active: data.active,
      retryConfig: data.retry_config,
      headers: data.headers,
      rateLimit: data.rate_limit,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  private parseIntegration(data: any): Integration {
    return {
      id: data.id,
      provider: data.provider,
      name: data.name,
      description: data.description,
      config: data.config,
      credentials: data.credentials,
      active: data.active,
      lastSyncAt: data.last_sync_at,
      syncStatus: data.sync_status,
      syncError: data.sync_error,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  private async deliverWebhook(webhook: Webhook, eventType: string, payload: any): Promise<boolean> {
    try {
      const headers = {
        'Content-Type': 'application/json',
        'User-Agent': 'GuideCraft-Webhooks/1.0',
        'X-GuideCraft-Event': eventType,
        'X-GuideCraft-Signature': this.generateSignature(payload, webhook.secretKey),
        ...webhook.headers
      };

      const webhookPayload = {
        event: eventType,
        data: payload,
        timestamp: new Date().toISOString(),
        webhookId: webhook.id
      };

      const response = await this.http.post(webhook.url, webhookPayload, { 
        headers: new HttpHeaders(headers),
        observe: 'response'
      }).toPromise();

      const success = response?.status === 200;

      // Log delivery
      await this.logWebhookDelivery(webhook.id, eventType, webhookPayload, {
        responseCode: response?.status,
        responseBody: response?.body,
        attemptNumber: 1,
        status: success ? 'success' : 'failed',
        completedAt: new Date().toISOString()
      });

      return success;
    } catch (error) {
      console.error('Error delivering webhook:', error);
      
      // Log failed delivery
      await this.logWebhookDelivery(webhook.id, eventType, payload, {
        responseCode: 0,
        responseBody: error.message,
        attemptNumber: 1,
        status: 'failed',
        completedAt: new Date().toISOString()
      });

      return false;
    }
  }

  private generateSignature(payload: any, secretKey?: string): string {
    if (!secretKey) return '';
    
    // Simple HMAC-SHA256 signature (would use crypto library in production)
    const payloadString = JSON.stringify(payload);
    return btoa(payloadString + secretKey);
  }

  private async logWebhookDelivery(webhookId: string, eventType: string, payload: any, deliveryData: any): Promise<void> {
    try {
      const logData = {
        webhook_id: webhookId,
        event_type: eventType,
        payload: payload,
        response_code: deliveryData.responseCode,
        response_body: deliveryData.responseBody,
        attempt_number: deliveryData.attemptNumber,
        status: deliveryData.status,
        completed_at: deliveryData.completedAt
      };

      await this.supabaseService.insert('webhook_deliveries', logData);
    } catch (error) {
      console.error('Error logging webhook delivery:', error);
    }
  }

  private async triggerIntegrationEvents(eventType: string, payload: any): Promise<void> {
    try {
      // Get integration events for this event type
      const { data, error } = await this.supabaseService.select('integration_events', { 
        event_type: eventType,
        active: true 
      });

      if (error || !data) return;

      const integrationEvents = data as any[];
      
      // Process each integration event
      for (const event of integrationEvents) {
        await this.processIntegrationEvent(event, payload);
      }
    } catch (error) {
      console.error('Error triggering integration events:', error);
    }
  }

  private async processIntegrationEvent(event: any, payload: any): Promise<void> {
    try {
      const integration = await this.getIntegrationById(event.integration_id);
      if (!integration || !integration.active) return;

      // Process based on integration provider
      switch (integration.provider) {
        case 'slack':
          await this.processSlackEvent(integration, event, payload);
          break;
        case 'teams':
          await this.processTeamsEvent(integration, event, payload);
          break;
        case 'google_analytics':
          await this.processGoogleAnalyticsEvent(integration, event, payload);
          break;
        case 'hubspot':
          await this.processHubSpotEvent(integration, event, payload);
          break;
        case 'salesforce':
          await this.processSalesforceEvent(integration, event, payload);
          break;
      }
    } catch (error) {
      console.error('Error processing integration event:', error);
    }
  }

  private async processSlackEvent(integration: Integration, event: any, payload: any): Promise<void> {
    const webhookUrl = integration.config.webhook_url;
    const channel = integration.config.channel || '#general';
    
    const message = this.formatSlackMessage(event.targetEvent, payload, event.mapping_config);
    await this.sendSlackNotification(webhookUrl, message, channel);
  }

  private async processTeamsEvent(integration: Integration, event: any, payload: any): Promise<void> {
    const webhookUrl = integration.config.webhook_url;
    
    const message = this.formatTeamsMessage(event.targetEvent, payload, event.mapping_config);
    const title = this.formatTeamsTitle(event.targetEvent, payload);
    await this.sendTeamsNotification(webhookUrl, message, title);
  }

  private async processGoogleAnalyticsEvent(integration: Integration, event: any, payload: any): Promise<void> {
    const trackingId = integration.config.tracking_id;
    const parameters = this.formatGoogleAnalyticsParameters(event.targetEvent, payload, event.mapping_config);
    await this.trackGoogleAnalytics(trackingId, event.targetEvent, parameters);
  }

  private async processHubSpotEvent(integration: Integration, event: any, payload: any): Promise<void> {
    const portalId = integration.config.portal_id;
    const apiKey = integration.credentials.api_key;
    
    const contactData = this.formatHubSpotContactData(event.targetEvent, payload, event.mapping_config);
    await this.syncHubSpotContact(portalId, apiKey, contactData);
  }

  private async processSalesforceEvent(integration: Integration, event: any, payload: any): Promise<void> {
    const instanceUrl = integration.config.instance_url;
    const accessToken = integration.credentials.access_token;
    
    const leadData = this.formatSalesforceLeadData(event.targetEvent, payload, event.mapping_config);
    await this.syncSalesforceLead(instanceUrl, accessToken, leadData);
  }

  // Message formatting methods
  private formatSlackMessage(targetEvent: string, payload: any, mappingConfig: any): string {
    // Format message based on event type and mapping configuration
    switch (targetEvent) {
      case 'tour_completed':
        return `🎉 Tour "${payload.tourName}" completed by user ${payload.userName}`;
      case 'announcement_clicked':
        return `📢 Announcement "${payload.announcementTitle}" clicked by user ${payload.userName}`;
      case 'user_registered':
        return `👋 New user registered: ${payload.userName} (${payload.email})`;
      default:
        return `📋 Event: ${targetEvent} - ${JSON.stringify(payload)}`;
    }
  }

  private formatTeamsMessage(targetEvent: string, payload: any, mappingConfig: any): string {
    // Similar to Slack but formatted for Teams
    switch (targetEvent) {
      case 'tour_completed':
        return `Tour "${payload.tourName}" was completed by ${payload.userName}`;
      case 'announcement_clicked':
        return `Announcement "${payload.announcementTitle}" was clicked by ${payload.userName}`;
      case 'user_registered':
        return `New user registration: ${payload.userName} (${payload.email})`;
      default:
        return `Event: ${targetEvent}`;
    }
  }

  private formatTeamsTitle(targetEvent: string, payload: any): string {
    return `GuideCraft Event: ${targetEvent}`;
  }

  private formatGoogleAnalyticsParameters(targetEvent: string, payload: any, mappingConfig: any): any {
    return {
      event_category: 'GuideCraft',
      event_label: targetEvent,
      custom_parameter_1: payload.userId,
      custom_parameter_2: payload.accountId
    };
  }

  private formatHubSpotContactData(targetEvent: string, payload: any, mappingConfig: any): any {
    return {
      email: payload.email,
      firstname: payload.firstName,
      lastname: payload.lastName,
      company: payload.company,
      lifecyclestage: targetEvent === 'tour_completed' ? 'lead' : 'subscriber'
    };
  }

  private formatSalesforceLeadData(targetEvent: string, payload: any, mappingConfig: any): any {
    return {
      Email: payload.email,
      FirstName: payload.firstName,
      LastName: payload.lastName,
      Company: payload.company,
      LeadSource: 'GuideCraft',
      Status: targetEvent === 'tour_completed' ? 'Qualified' : 'New'
    };
  }

  private async performIntegrationSync(integration: Integration): Promise<boolean> {
    // Perform sync based on integration provider
    switch (integration.provider) {
      case 'slack':
        return await this.syncSlackIntegration(integration);
      case 'teams':
        return await this.syncTeamsIntegration(integration);
      case 'google_analytics':
        return await this.syncGoogleAnalyticsIntegration(integration);
      case 'hubspot':
        return await this.syncHubSpotIntegration(integration);
      case 'salesforce':
        return await this.syncSalesforceIntegration(integration);
      default:
        return true;
    }
  }

  private async syncSlackIntegration(integration: Integration): Promise<boolean> {
    // Test Slack webhook connection
    try {
      return await this.sendSlackNotification(
        integration.config.webhook_url,
        '🔗 GuideCraft integration test',
        integration.config.channel
      );
    } catch (error) {
      return false;
    }
  }

  private async syncTeamsIntegration(integration: Integration): Promise<boolean> {
    // Test Teams webhook connection
    try {
      return await this.sendTeamsNotification(
        integration.config.webhook_url,
        '🔗 GuideCraft integration test',
        'Integration Test'
      );
    } catch (error) {
      return false;
    }
  }

  private async syncGoogleAnalyticsIntegration(integration: Integration): Promise<boolean> {
    // Test Google Analytics tracking
    try {
      return await this.trackGoogleAnalytics(
        integration.config.tracking_id,
        'integration_test',
        { test: true }
      );
    } catch (error) {
      return false;
    }
  }

  private async syncHubSpotIntegration(integration: Integration): Promise<boolean> {
    // Test HubSpot API connection
    try {
      const testContact = {
        email: 'test@guidecraft.com',
        firstname: 'Test',
        lastname: 'Integration'
      };
      
      return await this.syncHubSpotContact(
        integration.config.portal_id,
        integration.credentials.api_key,
        testContact
      );
    } catch (error) {
      return false;
    }
  }

  private async syncSalesforceIntegration(integration: Integration): Promise<boolean> {
    // Test Salesforce API connection
    try {
      const testLead = {
        Email: 'test@guidecraft.com',
        FirstName: 'Test',
        LastName: 'Integration',
        LeadSource: 'GuideCraft'
      };
      
      return await this.syncSalesforceLead(
        integration.config.instance_url,
        integration.credentials.access_token,
        testLead
      );
    } catch (error) {
      return false;
    }
  }

  // Helper methods for getting individual items
  private async getWebhookById(id: string): Promise<Webhook | null> {
    try {
      const { data, error } = await this.supabaseService.select('webhooks', { id });
      if (error || !data || data.length === 0) return null;
      
      return this.parseWebhook(data[0]);
    } catch (error) {
      console.error('Error fetching webhook:', error);
      return null;
    }
  }

  private async getIntegrationById(id: string): Promise<Integration | null> {
    try {
      const { data, error } = await this.supabaseService.select('integrations', { id });
      if (error || !data || data.length === 0) return null;
      
      return this.parseIntegration(data[0]);
    } catch (error) {
      console.error('Error fetching integration:', error);
      return null;
    }
  }

  // Webhook retry processor
  private startWebhookProcessor(): void {
    timer(0, 60000).pipe( // Check every minute
      switchMap(async () => {
        await this.processFailedWebhooks();
      })
    ).subscribe();
  }

  private async processFailedWebhooks(): Promise<void> {
    try {
      // Get failed webhook deliveries that need retry
      const { data, error } = await this.supabaseService.select('webhook_deliveries', {
        status: 'failed',
        next_retry_at: 'lte.now()'
      });

      if (error || !data) return;

      const failedDeliveries = data as any[];

      for (const delivery of failedDeliveries) {
        await this.retryWebhookDelivery(delivery);
      }
    } catch (error) {
      console.error('Error processing failed webhooks:', error);
    }
  }

  private async retryWebhookDelivery(delivery: any): Promise<void> {
    try {
      const webhook = await this.getWebhookById(delivery.webhook_id);
      if (!webhook || !webhook.active) return;

      // Check if we've exceeded max attempts
      if (delivery.attempt_number >= webhook.retryConfig.maxAttempts) {
        await this.markWebhookDeliveryFailed(delivery.id);
        return;
      }

      // Calculate next retry time
      const backoffSeconds = webhook.retryConfig.backoffSeconds[delivery.attempt_number - 1] || 900;
      const nextRetryAt = new Date(Date.now() + backoffSeconds * 1000);

      // Attempt delivery
      const success = await this.deliverWebhook(webhook, delivery.event_type, delivery.payload);

      if (success) {
        await this.markWebhookDeliverySuccess(delivery.id);
      } else {
        await this.scheduleWebhookRetry(delivery.id, nextRetryAt);
      }
    } catch (error) {
      console.error('Error retrying webhook delivery:', error);
    }
  }

  private async markWebhookDeliverySuccess(deliveryId: string): Promise<void> {
    try {
      await this.supabaseService.update('webhook_deliveries', {
        status: 'success',
        completed_at: new Date().toISOString(),
        next_retry_at: null
      }, { id: deliveryId });
    } catch (error) {
      console.error('Error marking webhook delivery as success:', error);
    }
  }

  private async markWebhookDeliveryFailed(deliveryId: string): Promise<void> {
    try {
      await this.supabaseService.update('webhook_deliveries', {
        status: 'failed',
        completed_at: new Date().toISOString(),
        next_retry_at: null
      }, { id: deliveryId });
    } catch (error) {
      console.error('Error marking webhook delivery as failed:', error);
    }
  }

  private async scheduleWebhookRetry(deliveryId: string, nextRetryAt: Date): Promise<void> {
    try {
      await this.supabaseService.update('webhook_deliveries', {
        status: 'retrying',
        attempt_number: 'attempt_number + 1',
        next_retry_at: nextRetryAt.toISOString()
      }, { id: deliveryId });
    } catch (error) {
      console.error('Error scheduling webhook retry:', error);
    }
  }

  // Observable getters
  get webhookDeliveries(): Observable<WebhookDelivery[]> {
    return this.webhookDeliveries$.asObservable();
  }

  get integrations(): Observable<Integration[]> {
    return this.integrations$.asObservable();
  }
}
