import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IntegrationService, Webhook, Integration } from '../../core/services/integration.service';

@Component({
  selector: 'app-integrations',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './integrations.html',
  styleUrl: './integrations.css'
})
export class IntegrationsComponent implements OnInit {
  webhooks: Webhook[] = [];
  integrations: Integration[] = [];
  loading = false;
  error: string | null = null;

  // Modal states
  showWebhookModal = false;
  showIntegrationModal = false;
  showTestModal = false;
  showDeleteModal = false;

  // Current items being edited/viewed
  editingWebhook: Webhook | null = null;
  editingIntegration: Integration | null = null;
  testingItem: Webhook | Integration | null = null;
  itemToDelete: Webhook | Integration | null = null;

  // Form data
  webhookForm: Partial<Webhook> = {
    name: '',
    description: '',
    url: '',
    events: [],
    active: true,
    retryConfig: {
      maxAttempts: 3,
      backoffSeconds: [60, 300, 900]
    },
    headers: {},
    rateLimit: {
      requestsPerMinute: 60
    }
  };

  integrationForm: Partial<Integration> = {
    name: '',
    description: '',
    provider: '',
    config: {},
    active: true
  };

  // Available options
  webhookEvents = [
    { value: 'tour_created', label: 'Tour Created' },
    { value: 'tour_updated', label: 'Tour Updated' },
    { value: 'tour_completed', label: 'Tour Completed' },
    { value: 'tour_step_completed', label: 'Tour Step Completed' },
    { value: 'announcement_created', label: 'Announcement Created' },
    { value: 'announcement_updated', label: 'Announcement Updated' },
    { value: 'announcement_viewed', label: 'Announcement Viewed' },
    { value: 'announcement_clicked', label: 'Announcement Clicked' },
    { value: 'user_registered', label: 'User Registered' },
    { value: 'user_subscribed', label: 'User Subscribed' },
    { value: 'segment_created', label: 'Segment Created' },
    { value: 'segment_updated', label: 'Segment Updated' },
    { value: 'ab_test_completed', label: 'A/B Test Completed' },
    { value: 'conversion_event', label: 'Conversion Event' }
  ];

  integrationProviders = [
    { value: 'slack', label: 'Slack', icon: '💬' },
    { value: 'teams', label: 'Microsoft Teams', icon: '👥' },
    { value: 'google_analytics', label: 'Google Analytics', icon: '📊' },
    { value: 'hubspot', label: 'HubSpot', icon: '🔷' },
    { value: 'salesforce', label: 'Salesforce', icon: '☁️' },
    { value: 'segment', label: 'Segment', icon: '🔄' },
    { value: 'mixpanel', label: 'Mixpanel', icon: '📈' },
    { value: 'custom', label: 'Custom Integration', icon: '⚙️' }
  ];

  constructor(private integrationService: IntegrationService) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    this.error = null;

    try {
      await Promise.all([
        this.loadWebhooks(),
        this.loadIntegrations()
      ]);
    } catch (error) {
      console.error('Error loading integration data:', error);
      this.error = 'Failed to load integration data';
    } finally {
      this.loading = false;
    }
  }

  async loadWebhooks() {
    try {
      this.webhooks = await this.integrationService.getWebhooks();
    } catch (error) {
      console.error('Error loading webhooks:', error);
      throw error;
    }
  }

  async loadIntegrations() {
    try {
      this.integrations = await this.integrationService.getIntegrations();
    } catch (error) {
      console.error('Error loading integrations:', error);
      throw error;
    }
  }

  // Webhook methods
  createWebhook() {
    this.resetWebhookForm();
    this.editingWebhook = null;
    this.showWebhookModal = true;
  }

  editWebhook(webhook: Webhook) {
    this.editingWebhook = webhook;
    this.webhookForm = { ...webhook };
    this.showWebhookModal = true;
  }

  deleteWebhook(webhook: Webhook) {
    this.itemToDelete = webhook;
    this.showDeleteModal = true;
  }

  testWebhook(webhook: Webhook) {
    this.testingItem = webhook;
    this.showTestModal = true;
  }

  async saveWebhook() {
    if (!this.webhookForm.name?.trim() || !this.webhookForm.url?.trim()) {
      return;
    }

    this.loading = true;

    try {
      if (this.editingWebhook) {
        await this.integrationService.updateWebhook(this.editingWebhook.id, this.webhookForm);
      } else {
        await this.integrationService.createWebhook(this.webhookForm);
      }

      await this.loadWebhooks();
      this.closeModal();
    } catch (error) {
      console.error('Error saving webhook:', error);
      this.error = 'Failed to save webhook';
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.itemToDelete) return;

    this.loading = true;

    try {
      if ('events' in this.itemToDelete) {
        // It's a webhook
        await this.integrationService.deleteWebhook((this.itemToDelete as Webhook).id);
      } else {
        // It's an integration
        await this.integrationService.deleteIntegration((this.itemToDelete as Integration).id);
      }

      await this.loadData();
      this.showDeleteModal = false;
      this.itemToDelete = null;
    } catch (error) {
      console.error('Error deleting item:', error);
      this.error = 'Failed to delete item';
    } finally {
      this.loading = false;
    }
  }

  async performTest() {
    if (!this.testingItem) return;

    this.loading = true;

    try {
      if ('events' in this.testingItem) {
        // Test webhook
        const webhook = this.testingItem as Webhook;
        const success = await this.integrationService.testWebhook(
          webhook.id,
          'tour_completed',
          { tourName: 'Test Tour', userName: 'Test User' }
        );

        this.error = success ? 'Webhook test successful!' : 'Webhook test failed';
      } else {
        // Test integration
        const integration = this.testingItem as Integration;
        const success = await this.integrationService.syncIntegration(integration.id);

        this.error = success ? 'Integration test successful!' : 'Integration test failed';
      }

      setTimeout(() => {
        this.error = null;
      }, 3000);
    } catch (error) {
      console.error('Error performing test:', error);
      this.error = 'Test failed';
    } finally {
      this.loading = false;
      this.showTestModal = false;
      this.testingItem = null;
    }
  }

  // Integration methods
  createIntegration() {
    this.resetIntegrationForm();
    this.editingIntegration = null;
    this.showIntegrationModal = true;
  }

  editIntegration(integration: Integration) {
    this.editingIntegration = integration;
    this.integrationForm = { ...integration };
    this.showIntegrationModal = true;
  }

  testIntegration(integration: Integration) {
    this.testingItem = integration;
    this.showTestModal = true;
  }

  async saveIntegration() {
    if (!this.integrationForm.name?.trim() || !this.integrationForm.provider?.trim()) {
      return;
    }

    this.loading = true;

    try {
      if (this.editingIntegration) {
        await this.integrationService.updateIntegration(this.editingIntegration.id, this.integrationForm);
      } else {
        await this.integrationService.createIntegration(this.integrationForm);
      }

      await this.loadIntegrations();
      this.closeModal();
    } catch (error) {
      console.error('Error saving integration:', error);
      this.error = 'Failed to save integration';
    } finally {
      this.loading = false;
    }
  }

  async toggleWebhookStatus(webhook: Webhook) {
    this.loading = true;
    try {
      await this.integrationService.updateWebhook(webhook.id, { active: !webhook.active });
      await this.loadWebhooks();
    } catch (error) {
      console.error('Error toggling webhook status:', error);
      this.error = 'Failed to update webhook status';
    } finally {
      this.loading = false;
    }
  }

  async toggleIntegrationStatus(integration: Integration) {
    this.loading = true;
    try {
      await this.integrationService.updateIntegration(integration.id, { active: !integration.active });
      await this.loadIntegrations();
    } catch (error) {
      console.error('Error toggling integration status:', error);
      this.error = 'Failed to update integration status';
    } finally {
      this.loading = false;
    }
  }

  async syncIntegration(integration: Integration) {
    this.loading = true;
    try {
      const success = await this.integrationService.syncIntegration(integration.id);
      if (success) {
        await this.loadIntegrations();
      }
    } catch (error) {
      console.error('Error syncing integration:', error);
      this.error = 'Failed to sync integration';
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showWebhookModal = false;
    this.showIntegrationModal = false;
    this.showTestModal = false;
    this.showDeleteModal = false;
    this.editingWebhook = null;
    this.editingIntegration = null;
    this.testingItem = null;
    this.itemToDelete = null;
    this.resetWebhookForm();
    this.resetIntegrationForm();
  }

  resetWebhookForm() {
    this.webhookForm = {
      name: '',
      description: '',
      url: '',
      events: [],
      active: true,
      retryConfig: {
        maxAttempts: 3,
        backoffSeconds: [60, 300, 900]
      },
      headers: {},
      rateLimit: {
        requestsPerMinute: 60
      }
    };
  }

  resetIntegrationForm() {
    this.integrationForm = {
      name: '',
      description: '',
      provider: '',
      config: {},
      active: true
    };
  }

  onProviderChange() {
    const provider = this.integrationForm.provider;
    
    // Reset config and set provider-specific defaults
    this.integrationForm.config = {};
    
    switch (provider) {
      case 'slack':
        this.integrationForm.config = {
          webhook_url: '',
          channel: '#general',
          username: 'GuideCraft'
        };
        break;
      case 'teams':
        this.integrationForm.config = {
          webhook_url: '',
          title: 'GuideCraft Notification'
        };
        break;
      case 'google_analytics':
        this.integrationForm.config = {
          tracking_id: '',
          enable_events: true,
          custom_dimensions: []
        };
        break;
      case 'hubspot':
        this.integrationForm.config = {
          portal_id: '',
          sync_contacts: true,
          sync_engagement: true
        };
        break;
      case 'salesforce':
        this.integrationForm.config = {
          instance_url: '',
          sync_leads: true,
          sync_contacts: false
        };
        break;
      case 'segment':
        this.integrationForm.config = {
          write_key: '',
          enable_events: true
        };
        break;
      case 'mixpanel':
        this.integrationForm.config = {
          token: '',
          enable_events: true
        };
        break;
    }
  }

  // Helper methods for display
  getProviderIcon(provider: string): string {
    const found = this.integrationProviders.find(p => p.value === provider);
    return found ? found.icon : '⚙️';
  }

  getProviderLabel(provider: string): string {
    const found = this.integrationProviders.find(p => p.value === provider);
    return found ? found.label : provider;
  }

  getEventLabel(event: string): string {
    const found = this.webhookEvents.find(e => e.value === event);
    return found ? found.label : event;
  }

  getStatusClass(active: boolean): string {
    return active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  }

  getSyncStatusClass(status: string): string {
    switch (status) {
      case 'success': return 'bg-green-100 text-green-800';
      case 'syncing': return 'bg-blue-100 text-blue-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  }

  getSelectedEventsLabel(): string {
    if (!this.webhookForm.events || this.webhookForm.events.length === 0) {
      return 'Select events';
    }
    
    if (this.webhookForm.events.length === 1) {
      return this.getEventLabel(this.webhookForm.events[0]);
    }
    
    return `${this.webhookForm.events.length} events selected`;
  }

  addCustomHeader() {
    if (!this.webhookForm.headers) {
      this.webhookForm.headers = {};
    }
    
    const key = `header_${Object.keys(this.webhookForm.headers).length + 1}`;
    this.webhookForm.headers[key] = '';
  }

  removeCustomHeader(key: string) {
    if (this.webhookForm.headers) {
      delete this.webhookForm.headers[key];
    }
  }

  // Configuration helpers
  getIntegrationConfigFields(): { key: string; label: string; type: string; required?: boolean }[] {
    const provider = this.integrationForm.provider;
    
    switch (provider) {
      case 'slack':
        return [
          { key: 'webhook_url', label: 'Webhook URL', type: 'url', required: true },
          { key: 'channel', label: 'Channel', type: 'text' },
          { key: 'username', label: 'Username', type: 'text' }
        ];
      case 'teams':
        return [
          { key: 'webhook_url', label: 'Webhook URL', type: 'url', required: true },
          { key: 'title', label: 'Default Title', type: 'text' }
        ];
      case 'google_analytics':
        return [
          { key: 'tracking_id', label: 'Tracking ID', type: 'text', required: true },
          { key: 'enable_events', label: 'Enable Event Tracking', type: 'checkbox' }
        ];
      case 'hubspot':
        return [
          { key: 'portal_id', label: 'Portal ID', type: 'text', required: true },
          { key: 'sync_contacts', label: 'Sync Contacts', type: 'checkbox' },
          { key: 'sync_engagement', label: 'Sync Engagement', type: 'checkbox' }
        ];
      case 'salesforce':
        return [
          { key: 'instance_url', label: 'Instance URL', type: 'url', required: true },
          { key: 'sync_leads', label: 'Sync Leads', type: 'checkbox' },
          { key: 'sync_contacts', label: 'Sync Contacts', type: 'checkbox' }
        ];
      case 'segment':
        return [
          { key: 'write_key', label: 'Write Key', type: 'text', required: true },
          { key: 'enable_events', label: 'Enable Event Tracking', type: 'checkbox' }
        ];
      case 'mixpanel':
        return [
          { key: 'token', label: 'Project Token', type: 'text', required: true },
          { key: 'enable_events', label: 'Enable Event Tracking', type: 'checkbox' }
        ];
      default:
        return [];
    }
  }

  getIntegrationCredentialsFields(): { key: string; label: string; type: string; required?: boolean }[] {
    const provider = this.integrationForm.provider;
    
    switch (provider) {
      case 'hubspot':
        return [
          { key: 'api_key', label: 'API Key', type: 'password', required: true }
        ];
      case 'salesforce':
        return [
          { key: 'access_token', label: 'Access Token', type: 'password', required: true }
        ];
      default:
        return [];
    }
  }

  // Quick setup templates
  async setupSlackIntegration() {
    this.integrationForm = {
      name: 'Slack Notifications',
      description: 'Send notifications to Slack when tours are completed or announcements are created',
      provider: 'slack',
      config: {
        webhook_url: '',
        channel: '#general',
        username: 'GuideCraft'
      },
      active: true
    };
    this.showIntegrationModal = true;
  }

  async setupGoogleAnalyticsIntegration() {
    this.integrationForm = {
      name: 'Google Analytics Tracking',
      description: 'Track tour engagement and announcement interactions in Google Analytics',
      provider: 'google_analytics',
      config: {
        tracking_id: '',
        enable_events: true,
        custom_dimensions: []
      },
      active: true
    };
    this.showIntegrationModal = true;
  }

  async setupHubSpotIntegration() {
    this.integrationForm = {
      name: 'HubSpot CRM Sync',
      description: 'Sync user data and engagement metrics with HubSpot',
      provider: 'hubspot',
      config: {
        portal_id: '',
        sync_contacts: true,
        sync_engagement: true
      },
      credentials: {
        api_key: ''
      },
      active: true
    };
    this.showIntegrationModal = true;
  }

  // Statistics
  getWebhookStats(): { total: number; active: number; events: number } {
    const total = this.webhooks.length;
    const active = this.webhooks.filter(w => w.active).length;
    const events = this.webhooks.reduce((sum, w) => sum + (w.events?.length || 0), 0);
    
    return { total, active, events };
  }

  getIntegrationStats(): { total: number; active: number; providers: number } {
    const total = this.integrations.length;
    const active = this.integrations.filter(i => i.active).length;
    const providers = new Set(this.integrations.map(i => i.provider)).size;
    
    return { total, active, providers };
  }
}
