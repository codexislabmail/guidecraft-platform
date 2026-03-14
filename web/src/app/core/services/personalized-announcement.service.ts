import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { PersonalizationService, UserProperties } from './personalization.service';

export interface PersonalizedAnnouncement {
  id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'error';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  targetAudience: {
    segments?: string[];
    plans?: string[];
    roles?: string[];
    deviceTypes?: string[];
    countries?: string[];
    customProperties?: Record<string, any>;
  };
  personalization: {
    variables: Record<string, any>;
    conditionalContent: {
      condition: string;
      content: any;
    }[];
    dynamicCTAs: {
      condition: string;
      text: string;
      action: string;
    }[];
  };
  scheduling: {
    startDate?: string;
    endDate?: string;
    timezone: string;
    displayFrequency: 'once' | 'daily' | 'weekly' | 'always';
    cooldownPeriod: number; // in hours
  };
  appearance: {
    position: 'top' | 'bottom' | 'side' | 'center' | 'modal';
    animation: 'slide' | 'fade' | 'bounce' | 'none';
    theme: 'light' | 'dark' | 'auto';
    customCSS?: string;
  };
  interactions: {
    allowDismiss: boolean;
    requireAction: boolean;
    trackViews: boolean;
    trackClicks: boolean;
    customEvents: string[];
  };
  isActive: boolean;
  priority: number;
}

export interface UserAnnouncementState {
  userId: string;
  announcementId: string;
  status: 'pending' | 'viewed' | 'clicked' | 'dismissed' | 'completed';
  viewCount: number;
  clickCount: number;
  lastViewedAt?: string;
  lastClickedAt?: string;
  dismissedAt?: string;
  completedAt?: string;
  customData: Record<string, any>;
  personalizationData: Record<string, any>;
}

export interface AnnouncementPerformance {
  announcementId: string;
  totalViews: number;
  uniqueViews: number;
  totalClicks: number;
  uniqueClicks: number;
  dismissals: number;
  completions: number;
  conversionRate: number;
  averageViewTime: number;
  segmentPerformance: Record<string, any>;
  timeSeriesData: {
    date: string;
    views: number;
    clicks: number;
    dismissals: number;
  }[];
}

@Injectable({
  providedIn: 'root'
})
export class PersonalizedAnnouncementService {
  private announcementCache: Map<string, PersonalizedAnnouncement> = new Map();
  private userStateCache: Map<string, UserAnnouncementState[]> = new Map();

  constructor(
    private supabaseService: SupabaseService,
    private personalizationService: PersonalizationService
  ) {}

  async initializePersonalizedAnnouncements(): Promise<void> {
    try {
      // Load personalized announcements from database
      const { data, error } = await this.supabaseService.select('personalized_announcements');
      if (error) {
        console.error('Error loading personalized announcements:', error);
      } else {
        (data || []).forEach((announcement: any) => {
          this.announcementCache.set(announcement.id, this.parsePersonalizedAnnouncement(announcement));
        });
      }
    } catch (error) {
      console.error('Error initializing personalized announcements:', error);
    }
  }

  async getPersonalizedAnnouncements(userId: string, context?: any): Promise<PersonalizedAnnouncement[]> {
    const userProperties = await this.personalizationService.getUserProperties(userId);
    const userState = await this.getUserAnnouncementState(userId);
    
    // Get all active announcements
    const allAnnouncements = Array.from(this.announcementCache.values())
      .filter(announcement => this.isAnnouncementActive(announcement, userProperties, context));

    // Filter and personalize announcements
    const personalizedAnnouncements: PersonalizedAnnouncement[] = [];

    for (const announcement of allAnnouncements) {
      // Check if user matches target audience
      if (this.matchesTargetAudience(announcement.targetAudience, userProperties)) {
        // Check scheduling constraints
        if (this.shouldShowAnnouncement(announcement, userState, userProperties)) {
          // Personalize the announcement
          const personalized = await this.personalizeAnnouncement(announcement, userProperties, userState);
          personalizedAnnouncements.push(personalized);
        }
      }
    }

    // Sort by priority and urgency
    return personalizedAnnouncements.sort((a, b) => {
      // First by urgency
      const urgencyOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const urgencyDiff = urgencyOrder[b.urgency] - urgencyOrder[a.urgency];
      if (urgencyDiff !== 0) return urgencyDiff;

      // Then by priority
      return b.priority - a.priority;
    });
  }

  async personalizeAnnouncement(
    announcement: PersonalizedAnnouncement, 
    userProperties: UserProperties, 
    userState: UserAnnouncementState[]
  ): Promise<PersonalizedAnnouncement> {
    const personalized = { ...announcement };
    const personalizationData: Record<string, any> = {};

    // Apply variable substitutions
    personalized.title = this.applyVariableSubstitutions(announcement.title, userProperties);
    personalized.content = this.applyVariableSubstitutions(announcement.content, userProperties);

    // Apply conditional content
    personalized.content = this.applyConditionalContent(announcement.content, announcement.personization.conditionalContent, userProperties);

    // Apply dynamic CTAs
    personalized.interactions.customEvents = this.updateDynamicCTAs(announcement.interactions.customEvents, announcement.personization.dynamicCTAs, userProperties);

    // Apply appearance personalization
    personalized.appearance = this.personalizeAppearance(announcement.appearance, userProperties);

    // Store personalization data
    personalizationData.variables = announcement.personization.variables;
    personalizationData.appliedPersonalizations = this.getAppliedPersonalizations(announcement, userProperties);
    personalizationData.timestamp = new Date().toISOString();

    return personalized;
  }

  async trackAnnouncementInteraction(
    userId: string, 
    announcementId: string, 
    interaction: 'view' | 'click' | 'dismiss' | 'complete',
    metadata?: any
  ): Promise<void> {
    try {
      // Get or create user state
      let userState = await this.getUserAnnouncementState(userId);
      let announcementState = userState.find(state => state.announcementId === announcementId);

      if (!announcementState) {
        announcementState = {
          userId,
          announcementId,
          status: 'pending',
          viewCount: 0,
          clickCount: 0,
          customData: {},
          personalizationData: {}
        };
        userState.push(announcementState);
      }

      // Update state based on interaction
      const now = new Date().toISOString();
      
      switch (interaction) {
        case 'view':
          announcementState.viewCount++;
          announcementState.lastViewedAt = now;
          if (announcementState.status === 'pending') {
            announcementState.status = 'viewed';
          }
          break;
          
        case 'click':
          announcementState.clickCount++;
          announcementState.lastClickedAt = now;
          announcementState.status = 'clicked';
          break;
          
        case 'dismiss':
          announcementState.dismissedAt = now;
          announcementState.status = 'dismissed';
          break;
          
        case 'complete':
          announcementState.completedAt = now;
          announcementState.status = 'completed';
          break;
      }

      // Add metadata
      if (metadata) {
        Object.assign(announcementState.customData, metadata);
      }

      // Save to database
      await this.saveUserAnnouncementState(announcementState);
      
      // Update cache
      this.userStateCache.set(userId, userState);

      // Track performance analytics
      await this.trackPerformance(announcementId, interaction, userId, metadata);
    } catch (error) {
      console.error('Error tracking announcement interaction:', error);
    }
  }

  async getAnnouncementPerformance(announcementId: string): Promise<AnnouncementPerformance | null> {
    try {
      // Get all user states for this announcement
      const { data, error } = await this.supabaseService.select('user_announcement_states', { 
        announcement_id: announcementId 
      });

      if (error || !data) {
        return null;
      }

      const states = data.map((state: any) => this.parseUserAnnouncementState(state));
      
      // Calculate performance metrics
      const totalViews = states.reduce((sum, state) => sum + state.viewCount, 0);
      const uniqueViews = states.filter(state => state.viewCount > 0).length;
      const totalClicks = states.reduce((sum, state) => sum + state.clickCount, 0);
      const uniqueClicks = states.filter(state => state.clickCount > 0).length;
      const dismissals = states.filter(state => state.status === 'dismissed').length;
      const completions = states.filter(state => state.status === 'completed').length;
      
      const conversionRate = uniqueViews > 0 ? (uniqueClicks / uniqueViews) * 100 : 0;
      const averageViewTime = await this.calculateAverageViewTime(announcementId);

      // Get segment performance
      const segmentPerformance = await this.calculateSegmentPerformance(announcementId, states);

      // Get time series data
      const timeSeriesData = await this.getTimeSeriesData(announcementId);

      return {
        announcementId,
        totalViews,
        uniqueViews,
        totalClicks,
        uniqueClicks,
        dismissals,
        completions,
        conversionRate,
        averageViewTime,
        segmentPerformance,
        timeSeriesData
      };
    } catch (error) {
      console.error('Error getting announcement performance:', error);
      return null;
    }
  }

  async createPersonalizedAnnouncement(announcement: Partial<PersonalizedAnnouncement>): Promise<string> {
    try {
      const fullAnnouncement: PersonalizedAnnouncement = {
        id: '',
        title: announcement.title || '',
        content: announcement.content || '',
        type: announcement.type || 'info',
        urgency: announcement.urgency || 'medium',
        targetAudience: announcement.targetAudience || {},
        personalization: announcement.personization || {
          variables: {},
          conditionalContent: [],
          dynamicCTAs: []
        },
        scheduling: announcement.scheduling || {
          timezone: 'UTC',
          displayFrequency: 'once',
          cooldownPeriod: 24
        },
        appearance: announcement.appearance || {
          position: 'top',
          animation: 'slide',
          theme: 'auto'
        },
        interactions: announcement.interactions || {
          allowDismiss: true,
          requireAction: false,
          trackViews: true,
          trackClicks: true,
          customEvents: []
        },
        isActive: announcement.isActive !== false,
        priority: announcement.priority || 1
      };

      const { data, error } = await this.supabaseService.insert('personalized_announcements', fullAnnouncement);
      
      if (error || !data) {
        throw new Error('Failed to create announcement');
      }

      const createdId = (data as any)[0]?.id;
      if (createdId) {
        // Cache the new announcement
        fullAnnouncement.id = createdId;
        this.announcementCache.set(createdId, fullAnnouncement);
      }

      return createdId;
    } catch (error) {
      console.error('Error creating personalized announcement:', error);
      throw error;
    }
  }

  async updatePersonalizedAnnouncement(announcementId: string, updates: Partial<PersonalizedAnnouncement>): Promise<void> {
    try {
      const { error } = await this.supabaseService.update('personalized_announcements', updates, { id: announcementId });
      
      if (error) {
        throw new Error('Failed to update announcement');
      }

      // Update cache
      const cached = this.announcementCache.get(announcementId);
      if (cached) {
        Object.assign(cached, updates);
        this.announcementCache.set(announcementId, cached);
      }
    } catch (error) {
      console.error('Error updating personalized announcement:', error);
      throw error;
    }
  }

  async deletePersonalizedAnnouncement(announcementId: string): Promise<void> {
    try {
      const { error } = await this.supabaseService.delete('personalized_announcements', { id: announcementId });
      
      if (error) {
        throw new Error('Failed to delete announcement');
      }

      // Remove from cache
      this.announcementCache.delete(announcementId);
    } catch (error) {
      console.error('Error deleting personalized announcement:', error);
      throw error;
    }
  }

  // Private helper methods
  private async getUserAnnouncementState(userId: string): Promise<UserAnnouncementState[]> {
    const cacheKey = userId;
    
    if (this.userStateCache.has(cacheKey)) {
      return this.userStateCache.get(cacheKey)!;
    }

    try {
      const { data, error } = await this.supabaseService.select('user_announcement_states', { user_id: userId });
      
      const states = error ? [] : (data || []).map((state: any) => this.parseUserAnnouncementState(state));
      this.userStateCache.set(cacheKey, states);
      return states;
    } catch (error) {
      console.error('Error getting user announcement state:', error);
      return [];
    }
  }

  private async saveUserAnnouncementState(state: UserAnnouncementState): Promise<void> {
    try {
      const { error } = await this.supabaseService.upsert('user_announcement_states', {
        user_id: state.userId,
        announcement_id: state.announcementId,
        status: state.status,
        view_count: state.viewCount,
        click_count: state.clickCount,
        last_viewed_at: state.lastViewedAt,
        last_clicked_at: state.lastClickedAt,
        dismissed_at: state.dismissedAt,
        completed_at: state.completedAt,
        custom_data: JSON.stringify(state.customData),
        personalization_data: JSON.stringify(state.personalizationData),
        updated_at: new Date().toISOString()
      });

      if (error) {
        console.error('Error saving user announcement state:', error);
      }
    } catch (error) {
      console.error('Error saving user announcement state:', error);
    }
  }

  private isAnnouncementActive(announcement: PersonalizedAnnouncement, userProperties: UserProperties, context?: any): boolean {
    if (!announcement.isActive) return false;

    // Check scheduling
    const now = new Date();
    if (announcement.scheduling.startDate && new Date(announcement.scheduling.startDate) > now) {
      return false;
    }
    if (announcement.scheduling.endDate && new Date(announcement.scheduling.endDate) < now) {
      return false;
    }

    return true;
  }

  private matchesTargetAudience(targetAudience: any, userProperties: UserProperties): boolean {
    // Check segments
    if (targetAudience.segments && targetAudience.segments.length > 0) {
      const hasMatchingSegment = targetAudience.segments.some((segment: string) => 
        userProperties.segments.includes(segment)
      );
      if (!hasMatchingSegment) return false;
    }

    // Check plans
    if (targetAudience.plans && targetAudience.plans.length > 0) {
      if (!targetAudience.plans.includes(userProperties.plan)) return false;
    }

    // Check roles
    if (targetAudience.roles && targetAudience.roles.length > 0) {
      if (!targetAudience.roles.includes(userProperties.role)) return false;
    }

    // Check device types
    if (targetAudience.deviceTypes && targetAudience.deviceTypes.length > 0) {
      if (!targetAudience.deviceTypes.includes(userProperties.deviceType)) return false;
    }

    // Check countries
    if (targetAudience.countries && targetAudience.countries.length > 0) {
      if (!userProperties.country || !targetAudience.countries.includes(userProperties.country)) return false;
    }

    // Check custom properties
    if (targetAudience.customProperties) {
      for (const [key, value] of Object.entries(targetAudience.customProperties)) {
        const userValue = userProperties.customProperties[key];
        if (userValue !== value) return false;
      }
    }

    return true;
  }

  private shouldShowAnnouncement(announcement: PersonalizedAnnouncement, userState: UserAnnouncementState[], userProperties: UserProperties): boolean {
    const announcementState = userState.find(state => state.announcementId === announcement.id);

    // Check display frequency
    if (announcement.scheduling.displayFrequency === 'once' && announcementState) {
      return false;
    }

    // Check cooldown period
    if (announcementState && announcementState.lastViewedAt) {
      const lastViewed = new Date(announcementState.lastViewedAt);
      const cooldownEnd = new Date(lastViewed.getTime() + announcement.scheduling.cooldownPeriod * 60 * 60 * 1000);
      if (new Date() < cooldownEnd) {
        return false;
      }
    }

    // Check if user has completed the announcement
    if (announcementState && announcementState.status === 'completed') {
      return false;
    }

    return true;
  }

  private applyVariableSubstitutions(text: string, userProperties: UserProperties): string {
    let substitutedText = text;

    // Basic user variables
    const variables = {
      'user.firstName': userProperties.firstName || '',
      'user.lastName': userProperties.lastName || '',
      'user.email': userProperties.email || '',
      'user.fullName': `${userProperties.firstName || ''} ${userProperties.lastName || ''}`.trim() || 'User',
      'user.plan': userProperties.plan,
      'user.role': userProperties.role,
      'user.deviceType': userProperties.deviceType,
      'user.country': userProperties.country || 'Unknown'
    };

    // Apply substitutions
    for (const [variable, value] of Object.entries(variables)) {
      if (value) {
        substitutedText = substitutedText.replace(new RegExp(`\\{\\{${variable}\\}\\}`, 'g'), String(value));
      }
    }

    return substitutedText;
  }

  private applyConditionalContent(content: string, conditionalContent: any[], userProperties: UserProperties): string {
    let personalizedContent = content;

    for (const conditional of conditionalContent) {
      if (this.evaluateCondition(conditional.condition, userProperties)) {
        personalizedContent = conditional.content || personalizedContent;
        break; // Apply first matching condition
      }
    }

    return personalizedContent;
  }

  private updateDynamicCTAs(events: string[], dynamicCTAs: any[], userProperties: UserProperties): string[] {
    let updatedEvents = [...events];

    for (const dynamicCTA of dynamicCTAs) {
      if (this.evaluateCondition(dynamicCTA.condition, userProperties)) {
        // Replace or add the dynamic CTA
        const existingIndex = updatedEvents.findIndex(event => event.includes('cta:'));
        if (existingIndex >= 0) {
          updatedEvents[existingIndex] = `cta:${dynamicCTA.text}:${dynamicCTA.action}`;
        } else {
          updatedEvents.push(`cta:${dynamicCTA.text}:${dynamicCTA.action}`);
        }
        break; // Apply first matching condition
      }
    }

    return updatedEvents;
  }

  private personalizeAppearance(appearance: any, userProperties: UserProperties): any {
    const personalized = { ...appearance };

    // Auto theme based on user preference or system
    if (appearance.theme === 'auto') {
      const prefersDark = userProperties.customProperties.prefersDarkTheme;
      personalized.theme = prefersDark ? 'dark' : 'light';
    }

    // Adjust position based on device type
    if (userProperties.deviceType === 'mobile' && appearance.position === 'side') {
      personalized.position = 'bottom';
    }

    return personalized;
  }

  private getAppliedPersonalizations(announcement: PersonalizedAnnouncement, userProperties: UserProperties): string[] {
    const personalizations: string[] = [];

    if (userProperties.plan === 'enterprise') {
      personalizations.push('Enterprise priority');
    }

    if (userProperties.role === 'admin') {
      personalizations.push('Admin-specific content');
    }

    if (userProperties.deviceType === 'mobile') {
      personalizations.push('Mobile-optimized layout');
    }

    return personalizations;
  }

  private evaluateCondition(condition: string, userProperties: UserProperties): boolean {
    // Simple condition evaluation (can be enhanced)
    const conditions = condition.split(' AND ');
    
    return conditions.every(cond => {
      const [field, operator, value] = cond.trim().split(' ');
      const fieldValue = this.getFieldValue(field, userProperties);
      
      switch (operator) {
        case '==':
          return fieldValue === value;
        case '!=':
          return fieldValue !== value;
        case '>':
          return Number(fieldValue) > Number(value);
        case '<':
          return Number(fieldValue) < Number(value);
        case 'contains':
          return Array.isArray(fieldValue) && fieldValue.includes(value);
        default:
          return false;
      }
    });
  }

  private getFieldValue(field: string, userProperties: UserProperties): any {
    if (field.startsWith('user.')) {
      const userField = field.substring(5);
      return (userProperties as any)[userField];
    } else if (field.startsWith('custom.')) {
      const customField = field.substring(7);
      return userProperties.customProperties[customField];
    }
    return undefined;
  }

  private async trackPerformance(announcementId: string, interaction: string, userId: string, metadata?: any): Promise<void> {
    try {
      await this.supabaseService.insert('announcement_performance', {
        announcement_id: announcementId,
        user_id: userId,
        interaction,
        metadata: metadata || {},
        created_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error tracking announcement performance:', error);
    }
  }

  private async calculateAverageViewTime(announcementId: string): Promise<number> {
    // This would require tracking view start/end times
    // For now, return a placeholder
    return 30; // seconds
  }

  private async calculateSegmentPerformance(announcementId: string, states: UserAnnouncementState[]): Promise<Record<string, any>> {
    // This would require getting user segment information
    // For now, return a placeholder
    return {};
  }

  private async getTimeSeriesData(announcementId: string): Promise<any[]> {
    // This would require querying performance data over time
    // For now, return a placeholder
    return [];
  }

  private parsePersonalizedAnnouncement(data: any): PersonalizedAnnouncement {
    return {
      id: data.id,
      title: data.title,
      content: data.content,
      type: data.type,
      urgency: data.urgency,
      targetAudience: JSON.parse(data.target_audience || '{}'),
      personalization: JSON.parse(data.personalization || '{}'),
      scheduling: JSON.parse(data.scheduling || '{}'),
      appearance: JSON.parse(data.appearance || '{}'),
      interactions: JSON.parse(data.interactions || '{}'),
      isActive: data.is_active !== false,
      priority: data.priority || 1
    };
  }

  private parseUserAnnouncementState(data: any): UserAnnouncementState {
    return {
      userId: data.user_id,
      announcementId: data.announcement_id,
      status: data.status,
      viewCount: data.view_count,
      clickCount: data.click_count,
      lastViewedAt: data.last_viewed_at,
      lastClickedAt: data.last_clicked_at,
      dismissedAt: data.dismissed_at,
      completedAt: data.completed_at,
      customData: JSON.parse(data.custom_data || '{}'),
      personalizationData: JSON.parse(data.personalization_data || '{}')
    };
  }

  // Utility methods
  createAnnouncementTemplate(): PersonalizedAnnouncement {
    return {
      id: '',
      title: '',
      content: '',
      type: 'info',
      urgency: 'medium',
      targetAudience: {},
      personalization: {
        variables: {},
        conditionalContent: [],
        dynamicCTAs: []
      },
      scheduling: {
        timezone: 'UTC',
        displayFrequency: 'once',
        cooldownPeriod: 24
      },
      appearance: {
        position: 'top',
        animation: 'slide',
        theme: 'auto'
      },
      interactions: {
        allowDismiss: true,
        requireAction: false,
        trackViews: true,
        trackClicks: true,
        customEvents: []
      },
      isActive: true,
      priority: 1
    };
  }

  validateAnnouncement(announcement: PersonalizedAnnouncement): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!announcement.title.trim()) {
      errors.push('Title is required');
    }
    
    if (!announcement.content.trim()) {
      errors.push('Content is required');
    }
    
    if (!announcement.type || !['info', 'warning', 'success', 'error'].includes(announcement.type)) {
      errors.push('Valid type is required');
    }
    
    if (!announcement.urgency || !['low', 'medium', 'high', 'critical'].includes(announcement.urgency)) {
      errors.push('Valid urgency is required');
    }
    
    if (announcement.priority < 1 || announcement.priority > 10) {
      errors.push('Priority must be between 1 and 10');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  clearCache(announcementId?: string): void {
    if (announcementId) {
      this.announcementCache.delete(announcementId);
    } else {
      this.announcementCache.clear();
      this.userStateCache.clear();
    }
  }
}
