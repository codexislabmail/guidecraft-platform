/**
 * GuideCraft TypeScript SDK
 * Official TypeScript SDK for GuideCraft API
 * Version: 1.0.0
 */

export interface GuideCraftConfig {
  apiKey: string;
  baseUrl?: string;
  timeout?: number;
  retryAttempts?: number;
}

export interface Tour {
  id: string;
  name: string;
  description?: string;
  steps: TourStep[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TourStep {
  id: string;
  title: string;
  content: string;
  order: number;
  targetElement?: string;
  position?: 'top' | 'bottom' | 'center' | 'left' | 'right';
  showNext?: boolean;
  showPrevious?: boolean;
  showSkip?: boolean;
  customActions?: TourAction[];
}

export interface TourAction {
  id: string;
  label: string;
  action: 'next' | 'previous' | 'skip' | 'custom';
  callback?: () => void;
  style?: any;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'error';
  position?: 'top' | 'bottom' | 'center' | 'modal';
  showClose?: boolean;
  autoHide?: number;
  actions?: AnnouncementAction[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementAction {
  id: string;
  label: string;
  action: 'close' | 'custom';
  callback?: () => void;
  style?: any;
}

export interface Segment {
  id: string;
  name: string;
  description?: string;
  conditions: SegmentConditions;
  isActive: boolean;
  userCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SegmentConditions {
  deviceTypes?: string[];
  countries?: string[];
  userProperties?: Record<string, any>;
  customProperties?: Record<string, any>;
}

export interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Integration {
  id: string;
  provider: string;
  name: string;
  config: any;
  active: boolean;
  lastSyncAt?: string;
  syncStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsData {
  tours: TourAnalytics[];
  announcements: AnnouncementAnalytics[];
  segments: SegmentAnalytics[];
  summary: AnalyticsSummary;
}

export interface TourAnalytics {
  tourId: string;
  tourName: string;
  views: number;
  completions: number;
  averageTime: number;
  dropoffRate: number;
  completionRate: number;
}

export interface AnnouncementAnalytics {
  announcementId: string;
  announcementTitle: string;
  views: number;
  clicks: number;
  dismissals: number;
  clickRate: number;
  dismissalRate: number;
}

export interface SegmentAnalytics {
  segmentId: string;
  segmentName: string;
  userCount: number;
  growthRate: number;
  engagementScore: number;
}

export interface AnalyticsSummary {
  totalTours: number;
  totalAnnouncements: number;
  totalSegments: number;
  totalUsers: number;
  averageEngagement: number;
}

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  properties?: Record<string, any>;
  segments?: string[];
}

export interface Error {
  code: string;
  message: string;
  details?: any;
}

export interface ApiResponse<T> {
  data?: T;
  error?: Error;
  success: boolean;
  message?: string;
}

/**
 * Main GuideCraft SDK class
 */
export class GuideCraftSDK {
  private config: GuideCraftConfig;
  private currentUser: User | null = null;
  private activeTour: Tour | null = null;
  private activeAnnouncement: Announcement | null = null;
  private tourCallbacks: { [key: string]: Function[] } = {};

  constructor(config: GuideCraftConfig) {
    this.config = {
      baseUrl: 'https://api.guidecraft.com/v1',
      timeout: 10000,
      retryAttempts: 3,
      ...config
    };

    if (!this.config.apiKey) {
      throw new Error('API key is required');
    }
  }

  /**
   * Initialize the SDK
   */
  async initialize(): Promise<void> {
    try {
      // Validate API key
      await this.validateApiKey();
      
      // Load user data
      await this.loadCurrentUser();
      
      // Initialize event listeners
      this.initializeEventListeners();
      
      console.log('GuideCraft SDK initialized successfully');
    } catch (error) {
      console.error('Failed to initialize GuideCraft SDK:', error);
      throw error;
    }
  }

  /**
   * Tour Management
   */
  async getTours(): Promise<Tour[]> {
    return this.makeRequest<Tour[]>('GET', '/tours');
  }

  async getTour(id: string): Promise<Tour> {
    return this.makeRequest<Tour>('GET', `/tours/${id}`);
  }

  async createTour(tour: Partial<Tour>): Promise<Tour> {
    return this.makeRequest<Tour>('POST', '/tours', tour);
  }

  async updateTour(id: string, tour: Partial<Tour>): Promise<Tour> {
    return this.makeRequest<Tour>('PUT', `/tours/${id}`, tour);
  }

  async deleteTour(id: string): Promise<void> {
    await this.makeRequest<void>('DELETE', `/tours/${id}`);
  }

  /**
   * Start a tour
   */
  async startTour(tourId: string, options?: TourOptions): Promise<void> {
    try {
      const tour = await this.getTour(tourId);
      
      if (!tour.isActive) {
        throw new Error('Tour is not active');
      }

      // Check if user matches targeting conditions
      if (!await this.checkTourTargeting(tour)) {
        throw new Error('User does not match tour targeting conditions');
      }

      this.activeTour = tour;
      
      // Track tour start
      await this.trackEvent('tour_started', {
        tourId: tour.id,
        tourName: tour.name,
        options
      });

      // Start the tour
      this.showTourStep(0, options);
      
      // Trigger callback
      this.triggerCallback('tour_started', { tour, options });
    } catch (error) {
      console.error('Error starting tour:', error);
      throw error;
    }
  }

  /**
   * Start tour at specific step
   */
  async startTourAtStep(tourId: string, stepIndex: number, options?: TourOptions): Promise<void> {
    await this.startTour(tourId, options);
    this.showTourStep(stepIndex, options);
  }

  /**
   * Go to next step in active tour
   */
  nextStep(): void {
    if (!this.activeTour) return;

    const currentStepIndex = this.getCurrentStepIndex();
    if (currentStepIndex < this.activeTour.steps.length - 1) {
      this.showTourStep(currentStepIndex + 1);
    } else {
      this.completeTour();
    }
  }

  /**
   * Go to previous step in active tour
   */
  previousStep(): void {
    if (!this.activeTour) return;

    const currentStepIndex = this.getCurrentStepIndex();
    if (currentStepIndex > 0) {
      this.showTourStep(currentStepIndex - 1);
    }
  }

  /**
   * Skip current tour
   */
  skipTour(): void {
    if (!this.activeTour) return;

    this.trackEvent('tour_skipped', {
      tourId: this.activeTour.id,
      tourName: this.activeTour.name,
      currentStep: this.getCurrentStepIndex()
    });

    this.hideTour();
    this.triggerCallback('tour_skipped', { tour: this.activeTour });
  }

  /**
   * Complete current tour
   */
  completeTour(): void {
    if (!this.activeTour) return;

    this.trackEvent('tour_completed', {
      tourId: this.activeTour.id,
      tourName: this.activeTour.name,
      stepsCompleted: this.activeTour.steps.length
    });

    this.hideTour();
    this.triggerCallback('tour_completed', { tour: this.activeTour });
  }

  /**
   * Announcement Management
   */
  async getAnnouncements(): Promise<Announcement[]> {
    return this.makeRequest<Announcement[]>('GET', '/announcements');
  }

  async getAnnouncement(id: string): Promise<Announcement> {
    return this.makeRequest<Announcement>('GET', `/announcements/${id}`);
  }

  async createAnnouncement(announcement: Partial<Announcement>): Promise<Announcement> {
    return this.makeRequest<Announcement>('POST', '/announcements', announcement);
  }

  async updateAnnouncement(id: string, announcement: Partial<Announcement>): Promise<Announcement> {
    return this.makeRequest<Announcement>('PUT', `/announcements/${id}`, announcement);
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await this.makeRequest<void>('DELETE', `/announcements/${id}`);
  }

  /**
   * Show an announcement
   */
  async showAnnouncement(announcementId: string, options?: AnnouncementOptions): Promise<void> {
    try {
      const announcement = await this.getAnnouncement(announcementId);
      
      if (!announcement.isActive) {
        throw new Error('Announcement is not active');
      }

      // Check if user matches targeting conditions
      if (!await this.checkAnnouncementTargeting(announcement)) {
        throw new Error('User does not match announcement targeting conditions');
      }

      this.activeAnnouncement = announcement;
      
      // Track announcement view
      await this.trackEvent('announcement_viewed', {
        announcementId: announcement.id,
        announcementTitle: announcement.title,
        options
      });

      // Show the announcement
      this.renderAnnouncement(options);
      
      // Trigger callback
      this.triggerCallback('announcement_viewed', { announcement, options });
    } catch (error) {
      console.error('Error showing announcement:', error);
      throw error;
    }
  }

  /**
   * Hide current announcement
   */
  hideAnnouncement(): void {
    if (!this.activeAnnouncement) return;

    this.removeAnnouncement();
    this.triggerCallback('announcement_closed', { announcement: this.activeAnnouncement });
    this.activeAnnouncement = null;
  }

  /**
   * Click announcement action
   */
  async clickAnnouncement(actionId: string): Promise<void> {
    if (!this.activeAnnouncement) return;

    const action = this.activeAnnouncement.actions?.find(a => a.id === actionId);
    if (!action) return;

    await this.trackEvent('announcement_clicked', {
      announcementId: this.activeAnnouncement.id,
      announcementTitle: this.activeAnnouncement.title,
      actionId: action.id,
      actionLabel: action.label
    });

    if (action.callback) {
      action.callback();
    }

    if (action.action === 'close') {
      this.hideAnnouncement();
    }

    this.triggerCallback('announcement_clicked', { 
      announcement: this.activeAnnouncement, 
      action 
    });
  }

  /**
   * Segment Management
   */
  async getSegments(): Promise<Segment[]> {
    return this.makeRequest<Segment[]>('GET', '/segments');
  }

  async getSegment(id: string): Promise<Segment> {
    return this.makeRequest<Segment>('GET', `/segments/${id}`);
  }

  async createSegment(segment: Partial<Segment>): Promise<Segment> {
    return this.makeRequest<Segment>('POST', '/segments', segment);
  }

  async updateSegment(id: string, segment: Partial<Segment>): Promise<Segment> {
    return this.makeRequest<Segment>('PUT', `/segments/${id}`, segment);
  }

  async deleteSegment(id: string): Promise<void> {
    await this.makeRequest<void>('DELETE', `/segments/${id}`);
  }

  /**
   * Check if user belongs to a segment
   */
  async isInSegment(segmentId: string): Promise<boolean> {
    try {
      const segment = await this.getSegment(segmentId);
      return this.checkSegmentConditions(segment);
    } catch (error) {
      console.error('Error checking segment membership:', error);
      return false;
    }
  }

  /**
   * Get user's current segments
   */
  async getUserSegments(): Promise<Segment[]> {
    const allSegments = await this.getSegments();
    const userSegments: Segment[] = [];

    for (const segment of allSegments) {
      if (segment.isActive && await this.checkSegmentConditions(segment)) {
        userSegments.push(segment);
      }
    }

    return userSegments;
  }

  /**
   * Analytics
   */
  async getAnalytics(params?: AnalyticsParams): Promise<AnalyticsData> {
    const queryString = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return this.makeRequest<AnalyticsData>('GET', `/analytics${queryString}`);
  }

  async trackEvent(eventName: string, properties?: Record<string, any>): Promise<void> {
    const eventData = {
      event: eventName,
      properties: {
        ...properties,
        userId: this.currentUser?.id,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href
      }
    };

    await this.makeRequest<void>('POST', '/events', eventData);
  }

  /**
   * User Management
   */
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  async updateUser(properties: Partial<User>): Promise<User> {
    if (!this.currentUser) {
      throw new Error('No current user');
    }

    const updatedUser = await this.makeRequest<User>('PUT', '/user', properties);
    this.currentUser = updatedUser;
    return updatedUser;
  }

  /**
   * Webhook Management
   */
  async getWebhooks(): Promise<Webhook[]> {
    return this.makeRequest<Webhook[]>('GET', '/webhooks');
  }

  async createWebhook(webhook: Partial<Webhook>): Promise<Webhook> {
    return this.makeRequest<Webhook>('POST', '/webhooks', webhook);
  }

  async updateWebhook(id: string, webhook: Partial<Webhook>): Promise<Webhook> {
    return this.makeRequest<Webhook>('PUT', `/webhooks/${id}`, webhook);
  }

  async deleteWebhook(id: string): Promise<void> {
    await this.makeRequest<void>('DELETE', `/webhooks/${id}`);
  }

  /**
   * Integration Management
   */
  async getIntegrations(): Promise<Integration[]> {
    return this.makeRequest<Integration[]>('GET', '/integrations');
  }

  async createIntegration(integration: Partial<Integration>): Promise<Integration> {
    return this.makeRequest<Integration>('POST', '/integrations', integration);
  }

  async updateIntegration(id: string, integration: Partial<Integration>): Promise<Integration> {
    return this.makeRequest<Integration>('PUT', `/integrations/${id}`, integration);
  }

  async deleteIntegration(id: string): Promise<void> {
    await this.makeRequest<void>('DELETE', `/integrations/${id}`);
  }

  /**
   * Event Callbacks
   */
  on(eventName: string, callback: Function): void {
    if (!this.tourCallbacks[eventName]) {
      this.tourCallbacks[eventName] = [];
    }
    this.tourCallbacks[eventName].push(callback);
  }

  off(eventName: string, callback: Function): void {
    if (this.tourCallbacks[eventName]) {
      const index = this.tourCallbacks[eventName].indexOf(callback);
      if (index > -1) {
        this.tourCallbacks[eventName].splice(index, 1);
      }
    }
  }

  /**
   * Private Methods
   */
  private async makeRequest<T>(
    method: string,
    endpoint: string,
    data?: any
  ): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`
    };

    const options: RequestInit = {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined
    };

    try {
      const response = await fetch(url, options);
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  private async validateApiKey(): Promise<void> {
    try {
      await this.makeRequest<void>('GET', '/health');
    } catch (error) {
      throw new Error('Invalid API key');
    }
  }

  private async loadCurrentUser(): Promise<void> {
    try {
      this.currentUser = await this.makeRequest<User>('GET', '/user');
    } catch (error) {
      console.warn('Could not load current user:', error);
      this.currentUser = null;
    }
  }

  private initializeEventListeners(): void {
    // Listen for page visibility changes
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.activeTour) {
        this.trackEvent('tour_paused', {
          tourId: this.activeTour.id,
          currentStep: this.getCurrentStepIndex()
        });
      }
    });

    // Listen for page unload
    window.addEventListener('beforeunload', () => {
      if (this.activeTour) {
        this.trackEvent('tour_interrupted', {
          tourId: this.activeTour.id,
          currentStep: this.getCurrentStepIndex()
        });
      }
    });
  }

  private async checkTourTargeting(tour: Tour): Promise<boolean> {
    // Implement targeting logic based on tour conditions
    // This would check segments, device types, user properties, etc.
    return true; // Simplified for now
  }

  private async checkAnnouncementTargeting(announcement: Announcement): Promise<boolean> {
    // Implement targeting logic for announcements
    return true; // Simplified for now
  }

  private async checkSegmentConditions(segment: Segment): Promise<boolean> {
    if (!this.currentUser) return false;

    // Check device types
    if (segment.conditions.deviceTypes) {
      const currentDevice = this.detectDeviceType();
      if (!segment.conditions.deviceTypes.includes(currentDevice)) {
        return false;
      }
    }

    // Check user properties
    if (segment.conditions.userProperties) {
      for (const [key, value] of Object.entries(segment.conditions.userProperties)) {
        const userValue = this.currentUser.properties?.[key];
        if (userValue !== value) {
          return false;
        }
      }
    }

    // Check custom properties
    if (segment.conditions.customProperties) {
      for (const [key, value] of Object.entries(segment.conditions.customProperties)) {
        const userValue = this.currentUser.properties?.[key];
        if (userValue !== value) {
          return false;
        }
      }
    }

    return true;
  }

  private detectDeviceType(): string {
    const userAgent = navigator.userAgent.toLowerCase();
    
    if (/mobile|android|iphone|ipod|blackberry|iemobile|opera mini/i.test(userAgent)) {
      return 'mobile';
    } else if (/tablet|ipad|playbook|silk/i.test(userAgent)) {
      return 'tablet';
    } else {
      return 'desktop';
    }
  }

  private showTourStep(stepIndex: number, options?: TourOptions): void {
    if (!this.activeTour) return;

    const step = this.activeTour.steps[stepIndex];
    if (!step) return;

    this.trackEvent('tour_step_viewed', {
      tourId: this.activeTour.id,
      tourName: this.activeTour.name,
      stepId: step.id,
      stepTitle: step.title,
      stepIndex
    });

    this.renderTourStep(step, options);
    this.triggerCallback('tour_step_viewed', { tour: this.activeTour, step, stepIndex });
  }

  private renderTourStep(step: TourStep, options?: TourOptions): void {
    // Remove existing tour elements
    this.hideTour();

    // Create tour element
    const tourElement = document.createElement('div');
    tourElement.className = 'guidecraft-tour-step';
    tourElement.id = 'guidecraft-tour-step';
    
    // Position the tour element
    if (step.targetElement) {
      const target = document.querySelector(step.targetElement);
      if (target) {
        this.positionTourElement(tourElement, target, step.position);
      }
    } else {
      // Center on screen if no target
      tourElement.style.position = 'fixed';
      tourElement.style.top = '50%';
      tourElement.style.left = '50%';
      tourElement.style.transform = 'translate(-50%, -50%)';
    }

    // Add tour content
    tourElement.innerHTML = `
      <div class="guidecraft-tour-content">
        <div class="guidecraft-tour-header">
          <h3>${step.title}</h3>
          ${options?.showClose ? '<button class="guidecraft-tour-close">&times;</button>' : ''}
        </div>
        <div class="guidecraft-tour-body">
          ${step.content}
        </div>
        <div class="guidecraft-tour-footer">
          ${step.showPrevious ? '<button class="guidecraft-tour-previous">Previous</button>' : ''}
          ${step.showSkip ? '<button class="guidecraft-tour-skip">Skip</button>' : ''}
          ${step.showNext ? '<button class="guidecraft-tour-next">Next</button>' : ''}
        </div>
      </div>
    `;

    // Add event listeners
    const closeBtn = tourElement.querySelector('.guidecraft-tour-close');
    const prevBtn = tourElement.querySelector('.guidecraft-tour-previous');
    const skipBtn = tourElement.querySelector('.guidecraft-tour-skip');
    const nextBtn = tourElement.querySelector('.guidecraft-tour-next');

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hideTour());
    }
    if (prevBtn) {
      prevBtn.addEventListener('click', () => this.previousStep());
    }
    if (skipBtn) {
      skipBtn.addEventListener('click', () => this.skipTour());
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => this.nextStep());
    }

    // Add to DOM
    document.body.appendChild(tourElement);

    // Focus on tour element
    tourElement.focus();
  }

  private positionTourElement(element: HTMLElement, target: Element, position?: string): void {
    const targetRect = target.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    element.style.position = 'absolute';

    switch (position) {
      case 'top':
        element.style.top = `${targetRect.top - elementRect.height - 10}px`;
        element.style.left = `${targetRect.left + (targetRect.width - elementRect.width) / 2}px`;
        break;
      case 'bottom':
        element.style.top = `${targetRect.bottom + 10}px`;
        element.style.left = `${targetRect.left + (targetRect.width - elementRect.width) / 2}px`;
        break;
      case 'left':
        element.style.top = `${targetRect.top + (targetRect.height - elementRect.height) / 2}px`;
        element.style.left = `${targetRect.left - elementRect.width - 10}px`;
        break;
      case 'right':
        element.style.top = `${targetRect.top + (targetRect.height - elementRect.height) / 2}px`;
        element.style.left = `${targetRect.right + 10}px`;
        break;
      default:
        element.style.top = `${targetRect.top + (targetRect.height - elementRect.height) / 2}px`;
        element.style.left = `${targetRect.left + (targetRect.width - elementRect.width) / 2}px`;
    }
  }

  private hideTour(): void {
    const tourElement = document.getElementById('guidecraft-tour-step');
    if (tourElement) {
      tourElement.remove();
    }
  }

  private renderAnnouncement(options?: AnnouncementOptions): void {
    if (!this.activeAnnouncement) return;

    // Remove existing announcement
    this.removeAnnouncement();

    // Create announcement element
    const announcementElement = document.createElement('div');
    announcementElement.className = `guidecraft-announcement guidecraft-announcement-${this.activeAnnouncement.type}`;
    announcementElement.id = 'guidecraft-announcement';

    // Position the announcement
    this.positionAnnouncementElement(announcementElement, this.activeAnnouncement.position);

    // Add announcement content
    announcementElement.innerHTML = `
      <div class="guidecraft-announcement-content">
        <div class="guidecraft-announcement-header">
          <h4>${this.activeAnnouncement.title}</h4>
          ${this.activeAnnouncement.showClose ? '<button class="guidecraft-announcement-close">&times;</button>' : ''}
        </div>
        <div class="guidecraft-announcement-body">
          ${this.activeAnnouncement.content}
        </div>
        ${this.activeAnnouncement.actions ? `
          <div class="guidecraft-announcement-actions">
            ${this.activeAnnouncement.actions.map(action => `
              <button class="guidecraft-announcement-action" data-action-id="${action.id}">
                ${action.label}
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    // Add event listeners
    const closeBtn = announcementElement.querySelector('.guidecraft-announcement-close');
    const actionBtns = announcementElement.querySelectorAll('.guidecraft-announcement-action');

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hideAnnouncement());
    }

    actionBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const actionId = (e.target as HTMLElement).getAttribute('data-action-id');
        if (actionId) {
          this.clickAnnouncement(actionId);
        }
      });
    });

    // Add to DOM
    document.body.appendChild(announcementElement);

    // Auto-hide if specified
    if (this.activeAnnouncement.autoHide) {
      setTimeout(() => {
        this.hideAnnouncement();
      }, this.activeAnnouncement.autoHide);
    }
  }

  private positionAnnouncementElement(element: HTMLElement, position?: string): void {
    element.style.position = 'fixed';

    switch (position) {
      case 'top':
        element.style.top = '20px';
        element.style.left = '50%';
        element.style.transform = 'translateX(-50%)';
        break;
      case 'bottom':
        element.style.bottom = '20px';
        element.style.left = '50%';
        element.style.transform = 'translateX(-50%)';
        break;
      case 'center':
        element.style.top = '50%';
        element.style.left = '50%';
        element.style.transform = 'translate(-50%, -50%)';
        break;
      case 'modal':
        element.style.top = '0';
        element.style.left = '0';
        element.style.right = '0';
        element.style.bottom = '0';
        element.style.display = 'flex';
        element.style.alignItems = 'center';
        element.style.justifyContent = 'center';
        break;
      default:
        element.style.top = '20px';
        element.style.right = '20px';
    }
  }

  private removeAnnouncement(): void {
    const announcementElement = document.getElementById('guidecraft-announcement');
    if (announcementElement) {
      announcementElement.remove();
    }
  }

  private getCurrentStepIndex(): number {
    if (!this.activeTour) return -1;
    
    const tourElement = document.getElementById('guidecraft-tour-step');
    if (!tourElement) return -1;
    
    // This is a simplified approach - in a real implementation,
    // you'd track the current step index more robustly
    return 0;
  }

  private triggerCallback(eventName: string, data: any): void {
    if (this.tourCallbacks[eventName]) {
      this.tourCallbacks[eventName].forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in callback for ${eventName}:`, error);
        }
      });
    }
  }
}

/**
 * Interfaces for options and parameters
 */
export interface TourOptions {
  showClose?: boolean;
  showSkip?: boolean;
  autoStart?: boolean;
  delay?: number;
}

export interface AnnouncementOptions {
  autoHide?: number;
  showClose?: boolean;
  position?: string;
}

export interface AnalyticsParams {
  startDate?: string;
  endDate?: string;
  metrics?: string[];
  segmentId?: string;
}

/**
 * Factory function to create SDK instance
 */
export function createGuideCraftSDK(config: GuideCraftConfig): GuideCraftSDK {
  return new GuideCraftSDK(config);
}

/**
 * Export all types and interfaces
 */
export {
  GuideCraftSDK as default
};
