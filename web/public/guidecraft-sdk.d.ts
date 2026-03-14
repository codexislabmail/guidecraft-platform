// GuideCraft TypeScript SDK
// Comprehensive TypeScript SDK for GuideCraft platform

export interface GuideCraftConfig {
  apiKey: string;
  apiUrl?: string;
  wsUrl?: string;
  timeout?: number;
  retryAttempts?: number;
  enableAutoTracking?: boolean;
  debug?: boolean;
}

export interface User {
  id: string;
  email: string;
  name?: string;
  properties?: Record<string, any>;
  segments?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Tour {
  id: string;
  name: string;
  description?: string;
  steps: TourStep[];
  isActive: boolean;
  settings: TourSettings;
  createdAt: string;
  updatedAt: string;
}

export interface TourStep {
  id: string;
  title: string;
  content: string;
  target?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  type?: 'info' | 'success' | 'warning' | 'error';
  actions?: TourAction[];
  conditions?: TourCondition[];
  order: number;
  isOptional?: boolean;
  skipOnAction?: boolean;
}

export interface TourSettings {
  autoStart?: boolean;
  showProgress?: boolean;
  allowSkip?: boolean;
  allowRestart?: boolean;
  showOnboarding?: boolean;
  delay?: number;
  trigger?: TourTrigger;
  targeting?: TourTargeting;
}

export interface TourTrigger {
  type: 'page_load' | 'element_click' | 'scroll' | 'time' | 'custom';
  selector?: string;
  delay?: number;
  scrollThreshold?: number;
  customEvent?: string;
}

export interface TourTargeting {
  segments?: string[];
  userProperties?: Record<string, any>;
  deviceTypes?: string[];
  pageUrls?: string[];
  excludeSegments?: string[];
  excludeUserProperties?: Record<string, any>;
}

export interface TourAction {
  id: string;
  label: string;
  type: 'button' | 'link' | 'custom';
  style?: 'primary' | 'secondary' | 'danger';
  action: 'next' | 'skip' | 'complete' | 'custom';
  callback?: string;
  url?: string;
}

export interface TourCondition {
  type: 'user_property' | 'element_exists' | 'custom_function' | 'url_pattern';
  property?: string;
  operator?: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than';
  value?: any;
  selector?: string;
  customFunction?: string;
  urlPattern?: string;
}

export interface Announcement {
  id: string;
  name: string;
  content: string;
  type: 'banner' | 'modal' | 'slideout' | 'tooltip';
  status: 'active' | 'inactive' | 'scheduled';
  targeting: AnnouncementTargeting;
  schedule: AnnouncementSchedule;
  appearance: AnnouncementAppearance;
  actions?: AnnouncementAction[];
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementTargeting {
  segments?: string[];
  userProperties?: Record<string, any>;
  deviceTypes?: string[];
  pageUrls?: string[];
  excludeSegments?: string[];
  excludeUserProperties?: Record<string, any>;
}

export interface AnnouncementSchedule {
  startDate?: string;
  endDate?: string;
  timezone?: string;
  scheduleType?: 'immediate' | 'scheduled' | 'recurring';
  recurringPattern?: {
    type: 'daily' | 'weekly' | 'monthly';
    daysOfWeek?: number[];
    time?: string;
  };
}

export interface AnnouncementAppearance {
  position?: 'top' | 'bottom' | 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  theme?: 'light' | 'dark' | 'auto';
  colors?: {
    background?: string;
    text?: string;
    border?: string;
    accent?: string;
  };
  size?: 'small' | 'medium' | 'large';
  animation?: 'fade' | 'slide' | 'bounce' | 'none';
  dismissible?: boolean;
  autoDismiss?: number;
}

export interface AnnouncementAction {
  id: string;
  label: string;
  type: 'button' | 'link' | 'dismiss' | 'custom';
  style?: 'primary' | 'secondary' | 'danger';
  action: 'dismiss' | 'url' | 'callback';
  url?: string;
  callback?: string;
}

export interface Segment {
  id: string;
  name: string;
  description?: string;
  conditions: SegmentCondition[];
  isActive: boolean;
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SegmentCondition {
  type: 'property' | 'behavior' | 'custom';
  property?: string;
  operator?: string;
  value?: any;
  behavior?: {
    type: 'page_view' | 'tour_completed' | 'announcement_dismissed';
    timeRange?: string;
    count?: number;
  };
  customFunction?: string;
}

export interface AnalyticsEvent {
  type: string;
  properties?: Record<string, any>;
  timestamp?: string;
  userId?: string;
  sessionId?: string;
  deviceInfo?: DeviceInfo;
}

export interface DeviceInfo {
  userAgent: string;
  language: string;
  platform: string;
  screenResolution: string;
  viewportSize: string;
  timezone: string;
  referrer?: string;
  utm?: {
    source?: string;
    medium?: string;
    campaign?: string;
    term?: string;
    content?: string;
  };
}

export interface GuideCraftEvent {
  type: 'tour_started' | 'tour_step_completed' | 'tour_completed' | 'tour_skipped' | 'announcement_shown' | 'announcement_dismissed' | 'announcement_clicked' | 'user_segmented';
  properties: Record<string, any>;
  timestamp: string;
  userId?: string;
  sessionId?: string;
}

export interface GuideCraftResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export class GuideCraftSDK {
  private config: GuideCraftConfig;
  private user: User | null = null;
  private currentTour: Tour | null = null;
  private currentStep: number = 0;
  private sessionId: string;
  private isInitialized: boolean = false;
  private eventQueue: AnalyticsEvent[] = [];
  private tourCallbacks: Record<string, Function[]> = {};
  private announcementCallbacks: Record<string, Function[]> = {};

  constructor(config: GuideCraftConfig) {
    this.config = {
      apiUrl: 'https://api.guidecraft.com',
      wsUrl: 'wss://api.guidecraft.com/ws',
      timeout: 10000,
      retryAttempts: 3,
      enableAutoTracking: true,
      debug: false,
      ...config
    };

    this.sessionId = this.generateSessionId();
    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      // Initialize user tracking
      await this.identifyUser();
      
      // Set up global error handling
      this.setupErrorHandling();
      
      // Start event tracking
      if (this.config.enableAutoTracking) {
        this.startAutoTracking();
      }
      
      // Set up page visibility tracking
      this.setupVisibilityTracking();
      
      this.isInitialized = true;
      this.log('GuideCraft SDK initialized');
    } catch (error) {
      this.logError('Failed to initialize SDK', error);
    }
  }

  // User Management
  async identifyUser(userId?: string, traits?: Record<string, any>): Promise<User> {
    try {
      const response = await this.makeRequest<User>('POST', '/users/identify', {
        userId,
        traits,
        sessionId: this.sessionId,
        deviceInfo: this.getDeviceInfo()
      });

      this.user = response.data!;
      this.track('user_identified', { userId: this.user.id, ...traits });
      
      return this.user;
    } catch (error) {
      this.logError('Failed to identify user', error);
      throw error;
    }
  }

  async updateUser(traits: Record<string, any>): Promise<User> {
    if (!this.user) {
      throw new Error('User not identified. Call identifyUser() first.');
    }

    try {
      const response = await this.makeRequest<User>('PUT', `/users/${this.user.id}`, {
        traits
      });

      this.user = response.data!;
      this.track('user_updated', traits);
      
      return this.user;
    } catch (error) {
      this.logError('Failed to update user', error);
      throw error;
    }
  }

  getCurrentUser(): User | null {
    return this.user;
  }

  // Tour Management
  async getTours(options?: PaginationOptions): Promise<PaginatedResponse<Tour>> {
    try {
      const params = new URLSearchParams();
      if (options) {
        Object.entries(options).forEach(([key, value]) => {
          if (value !== undefined) params.append(key, value.toString());
        });
      }

      const response = await this.makeRequest<PaginatedResponse<Tour>>(
        'GET',
        `/tours?${params.toString()}`
      );

      return response.data!;
    } catch (error) {
      this.logError('Failed to get tours', error);
      throw error;
    }
  }

  async getTour(tourId: string): Promise<Tour> {
    try {
      const response = await this.makeRequest<Tour>('GET', `/tours/${tourId}`);
      return response.data!;
    } catch (error) {
      this.logError('Failed to get tour', error);
      throw error;
    }
  }

  async startTour(tourId: string, options?: { force?: boolean; startingStep?: number }): Promise<void> {
    try {
      const tour = await this.getTour(tourId);
      
      if (!tour.isActive && !options?.force) {
        throw new Error('Tour is not active');
      }

      // Check targeting conditions
      if (!options?.force && !this.checkTargeting(tour.targeting)) {
        this.log('Tour targeting conditions not met', { tourId });
        return;
      }

      this.currentTour = tour;
      this.currentStep = options?.startingStep || 0;

      this.track('tour_started', {
        tourId: tour.id,
        tourName: tour.name,
        startingStep: this.currentStep
      });

      this.emit('tour:started', { tour, step: this.currentStep });
      this.showCurrentStep();
    } catch (error) {
      this.logError('Failed to start tour', error);
      throw error;
    }
  }

  nextStep(): void {
    if (!this.currentTour || this.currentStep >= this.currentTour.steps.length - 1) {
      this.completeTour();
      return;
    }

    this.currentStep++;
    this.track('tour_step_completed', {
      tourId: this.currentTour.id,
      stepIndex: this.currentStep - 1,
      stepId: this.currentTour.steps[this.currentStep - 1].id
    });

    this.emit('tour:step_completed', { 
      tour: this.currentTour, 
      step: this.currentStep - 1 
    });

    this.showCurrentStep();
  }

  previousStep(): void {
    if (!this.currentTour || this.currentStep <= 0) {
      return;
    }

    this.currentStep--;
    this.showCurrentStep();
    this.emit('tour:step_changed', { tour: this.currentTour, step: this.currentStep });
  }

  skipTour(): void {
    if (!this.currentTour) return;

    this.track('tour_skipped', {
      tourId: this.currentTour.id,
      currentStep: this.currentStep
    });

    this.emit('tour:skipped', { tour: this.currentTour, step: this.currentStep });
    this.hideTour();
    this.currentTour = null;
    this.currentStep = 0;
  }

  completeTour(): void {
    if (!this.currentTour) return;

    this.track('tour_completed', {
      tourId: this.currentTour.id,
      totalSteps: this.currentTour.steps.length
    });

    this.emit('tour:completed', { tour: this.currentTour });
    this.hideTour();
    this.currentTour = null;
    this.currentStep = 0;
  }

  getCurrentTour(): Tour | null {
    return this.currentTour;
  }

  getCurrentStep(): number {
    return this.currentStep;
  }

  // Announcement Management
  async getAnnouncements(options?: PaginationOptions): Promise<PaginatedResponse<Announcement>> {
    try {
      const params = new URLSearchParams();
      if (options) {
        Object.entries(options).forEach(([key, value]) => {
          if (value !== undefined) params.append(key, value.toString());
        });
      }

      const response = await this.makeRequest<PaginatedResponse<Announcement>>(
        'GET',
        `/announcements?${params.toString()}`
      );

      return response.data!;
    } catch (error) {
      this.logError('Failed to get announcements', error);
      throw error;
    }
  }

  async showAnnouncement(announcementId: string): Promise<void> {
    try {
      const announcement = await this.makeRequest<Announcement>('GET', `/announcements/${announcementId}`);
      
      if (!announcement.data!.isActive) {
        return;
      }

      // Check targeting conditions
      if (!this.checkTargeting(announcement.data!.targeting)) {
        this.log('Announcement targeting conditions not met', { announcementId });
        return;
      }

      // Check schedule
      if (!this.checkSchedule(announcement.data!.schedule)) {
        this.log('Announcement not scheduled for current time', { announcementId });
        return;
      }

      this.track('announcement_shown', {
        announcementId: announcement.data!.id,
        type: announcement.data!.type
      });

      this.emit('announcement:shown', { announcement: announcement.data });
      this.renderAnnouncement(announcement.data!);
    } catch (error) {
      this.logError('Failed to show announcement', error);
      throw error;
    }
  }

  hideAnnouncement(announcementId: string): void {
    this.track('announcement_dismissed', { announcementId });
    this.emit('announcement:dismissed', { announcementId });
    this.removeAnnouncement(announcementId);
  }

  // Segmentation
  async getSegments(options?: PaginationOptions): Promise<PaginatedResponse<Segment>> {
    try {
      const params = new URLSearchParams();
      if (options) {
        Object.entries(options).forEach(([key, value]) => {
          if (value !== undefined) params.append(key, value.toString());
        });
      }

      const response = await this.makeRequest<PaginatedResponse<Segment>>(
        'GET',
        `/segments?${params.toString()}`
      );

      return response.data!;
    } catch (error) {
      this.logError('Failed to get segments', error);
      throw error;
    }
  }

  async evaluateUserSegments(userId?: string): Promise<string[]> {
    try {
      const response = await this.makeRequest<{ segments: string[] }>('POST', '/segments/evaluate', {
        userId: userId || this.user?.id
      });

      return response.data!.segments;
    } catch (error) {
      this.logError('Failed to evaluate user segments', error);
      throw error;
    }
  }

  // Analytics
  track(event: string, properties?: Record<string, any>): void {
    const analyticsEvent: AnalyticsEvent = {
      type: event,
      properties: {
        ...properties,
        sessionId: this.sessionId,
        timestamp: new Date().toISOString()
      },
      deviceInfo: this.getDeviceInfo()
    };

    if (this.user) {
      analyticsEvent.userId = this.user.id;
    }

    this.eventQueue.push(analyticsEvent);
    this.flushEvents();
  }

  async flushEvents(): Promise<void> {
    if (this.eventQueue.length === 0) return;

    try {
      const events = [...this.eventQueue];
      this.eventQueue = [];

      await this.makeRequest('POST', '/analytics/events', { events });
    } catch (error) {
      this.logError('Failed to flush analytics events', error);
      // Re-queue events on failure
      this.eventQueue.unshift(...this.eventQueue);
    }
  }

  // Event Callbacks
  on(event: string, callback: Function): void {
    if (event.startsWith('tour:')) {
      if (!this.tourCallbacks[event]) {
        this.tourCallbacks[event] = [];
      }
      this.tourCallbacks[event].push(callback);
    } else if (event.startsWith('announcement:')) {
      if (!this.announcementCallbacks[event]) {
        this.announcementCallbacks[event] = [];
      }
      this.announcementCallbacks[event].push(callback);
    }
  }

  off(event: string, callback?: Function): void {
    if (event.startsWith('tour:')) {
      if (callback) {
        const index = this.tourCallbacks[event]?.indexOf(callback);
        if (index > -1) {
          this.tourCallbacks[event].splice(index, 1);
        }
      } else {
        delete this.tourCallbacks[event];
      }
    } else if (event.startsWith('announcement:')) {
      if (callback) {
        const index = this.announcementCallbacks[event]?.indexOf(callback);
        if (index > -1) {
          this.announcementCallbacks[event].splice(index, 1);
        }
      } else {
        delete this.announcementCallbacks[event];
      }
    }
  }

  // Utility Methods
  private emit(event: string, data: any): void {
    const callbacks = event.startsWith('tour:') ? 
      this.tourCallbacks[event] : 
      this.announcementCallbacks[event];

    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          this.logError(`Error in callback for ${event}`, error);
        }
      });
    }
  }

  private async makeRequest<T>(
    method: string,
    endpoint: string,
    data?: any
  ): Promise<GuideCraftResponse<T>> {
    const url = `${this.config.apiUrl}${endpoint}`;
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
        'X-SDK-Version': '1.0.0'
      }
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    let attempt = 0;
    while (attempt < this.config.retryAttempts!) {
      try {
        const response = await fetch(url, options);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        return result;
      } catch (error) {
        attempt++;
        if (attempt >= this.config.retryAttempts!) {
          throw error;
        }
        
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }

    throw new Error('Request failed after all retry attempts');
  }

  private checkTargeting(targeting: TourTargeting | AnnouncementTargeting): boolean {
    if (!this.user) return true; // No user targeting check if user not identified

    // Check segments
    if (targeting.segments && targeting.segments.length > 0) {
      const userSegments = this.user.segments || [];
      const hasRequiredSegment = targeting.segments.some(segment => 
        userSegments.includes(segment)
      );
      if (!hasRequiredSegment) return false;
    }

    // Check exclude segments
    if (targeting.excludeSegments && targeting.excludeSegments.length > 0) {
      const userSegments = this.user.segments || [];
      const hasExcludedSegment = targeting.excludeSegments.some(segment => 
        userSegments.includes(segment)
      );
      if (hasExcludedSegment) return false;
    }

    // Check user properties
    if (targeting.userProperties) {
      for (const [property, value] of Object.entries(targeting.userProperties)) {
        const userValue = this.user.properties?.[property];
        if (userValue !== value) return false;
      }
    }

    // Check exclude user properties
    if (targeting.excludeUserProperties) {
      for (const [property, value] of Object.entries(targeting.excludeUserProperties)) {
        const userValue = this.user.properties?.[property];
        if (userValue === value) return false;
      }
    }

    // Check device types
    if (targeting.deviceTypes && targeting.deviceTypes.length > 0) {
      const deviceType = this.getDeviceType();
      if (!targeting.deviceTypes.includes(deviceType)) return false;
    }

    // Check page URLs
    if (targeting.pageUrls && targeting.pageUrls.length > 0) {
      const currentUrl = window.location.href;
      const matchesUrl = targeting.pageUrls.some(url => 
        currentUrl.includes(url) || new RegExp(url).test(currentUrl)
      );
      if (!matchesUrl) return false;
    }

    return true;
  }

  private checkSchedule(schedule: AnnouncementSchedule): boolean {
    const now = new Date();

    // Check start date
    if (schedule.startDate && new Date(schedule.startDate) > now) {
      return false;
    }

    // Check end date
    if (schedule.endDate && new Date(schedule.endDate) < now) {
      return false;
    }

    // Check recurring pattern
    if (schedule.scheduleType === 'recurring' && schedule.recurringPattern) {
      return this.checkRecurringSchedule(schedule.recurringPattern);
    }

    return true;
  }

  private checkRecurringSchedule(pattern: any): boolean {
    const now = new Date();
    
    switch (pattern.type) {
      case 'daily':
        return true; // Daily always shows
      case 'weekly':
        if (pattern.daysOfWeek && pattern.daysOfWeek.length > 0) {
          return pattern.daysOfWeek.includes(now.getDay());
        }
        return true;
      case 'monthly':
        return true; // Simplified - would need more complex logic
      default:
        return true;
    }
  }

  private showCurrentStep(): void {
    if (!this.currentTour) return;

    const step = this.currentTour.steps[this.currentStep];
    this.renderTourStep(step);
  }

  private renderTourStep(step: TourStep): void {
    // This would be implemented by the framework-specific SDK
    // For the base TypeScript SDK, we emit events that can be listened to
    this.emit('tour:step_shown', { step, tour: this.currentTour });
  }

  private hideTour(): void {
    // This would be implemented by the framework-specific SDK
    this.emit('tour:hidden', {});
  }

  private renderAnnouncement(announcement: Announcement): void {
    // This would be implemented by the framework-specific SDK
    this.emit('announcement:rendered', { announcement });
  }

  private removeAnnouncement(announcementId: string): void {
    // This would be implemented by the framework-specific SDK
    this.emit('announcement:removed', { announcementId });
  }

  private getDeviceInfo(): DeviceInfo {
    return {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      screenResolution: `${screen.width}x${screen.height}`,
      viewportSize: `${window.innerWidth}x${window.innerHeight}`,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      referrer: document.referrer,
      utm: this.getUTMParameters()
    };
  }

  private getDeviceType(): string {
    const userAgent = navigator.userAgent.toLowerCase();
    
    if (/mobile|android|iphone|ipad|phone/i.test(userAgent)) {
      return 'mobile';
    } else if (/tablet|ipad/i.test(userAgent)) {
      return 'tablet';
    } else {
      return 'desktop';
    }
  }

  private getUTMParameters(): any {
    const params = new URLSearchParams(window.location.search);
    return {
      source: params.get('utm_source'),
      medium: params.get('utm_medium'),
      campaign: params.get('utm_campaign'),
      term: params.get('utm_term'),
      content: params.get('utm_content')
    };
  }

  private generateSessionId(): string {
    return 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
  }

  private setupErrorHandling(): void {
    window.addEventListener('error', (event) => {
      this.track('javascript_error', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      this.track('promise_rejection', {
        reason: event.reason,
        stack: event.reason?.stack
      });
    });
  }

  private startAutoTracking(): void {
    // Track page views
    this.trackPageView();

    // Track form submissions
    document.addEventListener('submit', (event) => {
      const form = event.target as HTMLFormElement;
      this.track('form_submitted', {
        formId: form.id,
        formName: form.name,
        formAction: form.action
      });
    });

    // Track clicks
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      this.track('element_clicked', {
        tagName: target.tagName,
        id: target.id,
        className: target.className,
        textContent: target.textContent?.substring(0, 100)
      });
    });
  }

  private setupVisibilityTracking(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.track('page_hidden');
      } else {
        this.track('page_visible');
      }
    });
  }

  private trackPageView(): void {
    this.track('page_view', {
      url: window.location.href,
      title: document.title,
      referrer: document.referrer
    });
  }

  private log(message: string, data?: any): void {
    if (this.config.debug) {
      console.log(`[GuideCraft SDK] ${message}`, data);
    }
  }

  private logError(message: string, error: any): void {
    console.error(`[GuideCraft SDK] ${message}`, error);
  }
}

// Export the SDK
export default GuideCraftSDK;

// Export types for external use
export {
  GuideCraftConfig,
  User,
  Tour,
  TourStep,
  TourSettings,
  TourTrigger,
  TourTargeting,
  TourAction,
  TourCondition,
  Announcement,
  AnnouncementTargeting,
  AnnouncementSchedule,
  AnnouncementAppearance,
  AnnouncementAction,
  Segment,
  SegmentCondition,
  AnalyticsEvent,
  DeviceInfo,
  GuideCraftEvent,
  GuideCraftResponse,
  PaginationOptions,
  PaginatedResponse
};
