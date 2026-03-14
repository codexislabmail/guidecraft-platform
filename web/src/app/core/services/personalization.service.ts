import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';

export interface UserProperties {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  plan: string;
  role: string;
  segments: string[];
  deviceType: string;
  country?: string;
  customProperties: Record<string, any>;
}

export interface PersonalizedContent {
  original: any;
  personalized: any;
  variables: Record<string, any>;
  appliedPersonalizations: string[];
}

export interface PersonalizationRule {
  id: string;
  name: string;
  conditions: {
    segments?: string[];
    plans?: string[];
    roles?: string[];
    deviceTypes?: string[];
    countries?: string[];
    customProperties?: Record<string, any>;
  };
  variables: Record<string, any>;
  priority: number;
  isActive: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class PersonalizationService {
  private personalizationRules: PersonalizationRule[] = [];
  private userCache: Map<string, UserProperties> = new Map();

  constructor(private supabaseService: SupabaseService) {}

  async initializePersonalization(): Promise<void> {
    try {
      // Load personalization rules from database
      const { data, error } = await this.supabaseService.select('personalization_rules');
      if (error) {
        console.error('Error loading personalization rules:', error);
      } else {
        this.personalizationRules = (data || []).map(rule => ({
          id: rule.id,
          name: rule.name,
          conditions: rule.conditions,
          variables: rule.variables,
          priority: rule.priority || 1,
          isActive: rule.is_active !== false
        }));
        
        // Sort by priority (highest first)
        this.personalizationRules.sort((a, b) => b.priority - a.priority);
      }
    } catch (error) {
      console.error('Error initializing personalization:', error);
    }
  }

  async getUserProperties(userId: string): Promise<UserProperties> {
    // Check cache first
    if (this.userCache.has(userId)) {
      return this.userCache.get(userId)!;
    }

    try {
      // Get user data from database
      const { data: userData, error: userError } = await this.supabaseService.select('users', { id: userId });
      if (userError || !userData || userData.length === 0) {
        throw new Error('User not found');
      }

      const user = userData[0];

      // Get user's segments
      const { data: segmentData, error: segmentError } = await this.supabaseService.select('user_segment_memberships', { user_id: userId });
      const segmentIds = segmentError ? [] : (segmentData || []).map((membership: any) => membership.segment_id);

      // Get segment details
      let segments: string[] = [];
      if (segmentIds.length > 0) {
        const { data: segmentsData, error: segmentsError } = await this.supabaseService.select('user_segments', { id: segmentIds });
        segments = segmentsError ? [] : (segmentsData || []).map((segment: any) => segment.name);
      }

      // Build user properties
      const userProperties: UserProperties = {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        plan: user.plan || 'free',
        role: user.role || 'viewer',
        segments: segments,
        deviceType: this.detectDeviceType(),
        country: this.detectCountry(),
        customProperties: user.settings || {}
      };

      // Cache the result
      this.userCache.set(userId, userProperties);
      
      return userProperties;
    } catch (error) {
      console.error('Error getting user properties:', error);
      
      // Return default properties
      return {
        id: userId,
        email: '',
        plan: 'free',
        role: 'viewer',
        segments: [],
        deviceType: this.detectDeviceType(),
        country: this.detectCountry(),
        customProperties: {}
      };
    }
  }

  async personalizeContent(content: any, userId: string): Promise<PersonalizedContent> {
    const userProperties = await this.getUserProperties(userId);
    
    const personalizedContent: PersonalizedContent = {
      original: JSON.parse(JSON.stringify(content)), // Deep copy
      personalized: JSON.parse(JSON.stringify(content)), // Deep copy
      variables: {},
      appliedPersonalizations: []
    };

    // Apply personalization rules in priority order
    for (const rule of this.personalizationRules) {
      if (!rule.isActive) continue;
      
      if (this.matchesConditions(rule.conditions, userProperties)) {
        this.applyPersonalizationRule(rule, personalizedContent, userProperties);
        personalizedContent.appliedPersonalizations.push(rule.name);
      }
    }

    // Apply basic variable substitutions
    this.applyBasicPersonalizations(personalizedContent, userProperties);

    return personalizedContent;
  }

  private matchesConditions(conditions: any, userProperties: UserProperties): boolean {
    // Check segments
    if (conditions.segments && conditions.segments.length > 0) {
      const hasMatchingSegment = conditions.segments.some((segment: string) => 
        userProperties.segments.includes(segment)
      );
      if (!hasMatchingSegment) return false;
    }

    // Check plans
    if (conditions.plans && conditions.plans.length > 0) {
      if (!conditions.plans.includes(userProperties.plan)) return false;
    }

    // Check roles
    if (conditions.roles && conditions.roles.length > 0) {
      if (!conditions.roles.includes(userProperties.role)) return false;
    }

    // Check device types
    if (conditions.deviceTypes && conditions.deviceTypes.length > 0) {
      if (!conditions.deviceTypes.includes(userProperties.deviceType)) return false;
    }

    // Check countries
    if (conditions.countries && conditions.countries.length > 0) {
      if (!userProperties.country || !conditions.countries.includes(userProperties.country)) return false;
    }

    // Check custom properties
    if (conditions.customProperties) {
      for (const [key, value] of Object.entries(conditions.customProperties)) {
        const userValue = userProperties.customProperties[key];
        if (userValue !== value) return false;
      }
    }

    return true;
  }

  private applyPersonalizationRule(rule: PersonalizationRule, personalizedContent: PersonalizedContent, userProperties: UserProperties): void {
    const content = personalizedContent.personalized;
    
    // Apply variable substitutions
    for (const [variable, value] of Object.entries(rule.variables)) {
      const resolvedValue = this.resolveVariableValue(value, userProperties);
      personalizedContent.variables[variable] = resolvedValue;
      
      // Replace variables in content
      this.replaceVariableInContent(content, variable, resolvedValue);
    }
  }

  private applyBasicPersonalizations(personalizedContent: PersonalizedContent, userProperties: UserProperties): void {
    const content = personalizedContent.personalized;
    
    // Basic user variables
    const basicVariables = {
      'user.firstName': userProperties.firstName || '',
      'user.lastName': userProperties.lastName || '',
      'user.email': userProperties.email || '',
      'user.fullName': `${userProperties.firstName || ''} ${userProperties.lastName || ''}`.trim() || 'User',
      'user.plan': userProperties.plan,
      'user.role': userProperties.role,
      'user.deviceType': userProperties.deviceType,
      'user.country': userProperties.country || 'Unknown'
    };

    // Apply basic variables
    for (const [variable, value] of Object.entries(basicVariables)) {
      if (value) {
        this.replaceVariableInContent(content, variable, value);
        personalizedContent.variables[variable] = value;
      }
    }

    // Apply custom properties
    for (const [key, value] of Object.entries(userProperties.customProperties)) {
      const variable = `user.custom.${key}`;
      if (value !== undefined && value !== null) {
        this.replaceVariableInContent(content, variable, String(value));
        personalizedContent.variables[variable] = value;
      }
    }
  }

  private resolveVariableValue(value: any, userProperties: UserProperties): string {
    if (typeof value === 'string') {
      return value;
    }
    
    if (typeof value === 'object' && value !== null) {
      // Handle conditional values
      if (value.condition && value.values) {
        const condition = value.condition;
        const values = value.values;
        
        // Simple condition evaluation
        if (condition.field && condition.operator && condition.value) {
          const fieldValue = this.getFieldValue(condition.field, userProperties);
          
          switch (condition.operator) {
            case 'equals':
              return fieldValue === condition.value ? values.true : values.false;
            case 'not_equals':
              return fieldValue !== condition.value ? values.true : values.false;
            case 'contains':
              return Array.isArray(fieldValue) && fieldValue.includes(condition.value) ? values.true : values.false;
            case 'greater_than':
              return Number(fieldValue) > Number(condition.value) ? values.true : values.false;
            case 'less_than':
              return Number(fieldValue) < Number(condition.value) ? values.true : values.false;
          }
        }
      }
    }
    
    return String(value);
  }

  private getFieldValue(field: string, userProperties: UserProperties): any {
    const parts = field.split('.');
    let value: any = userProperties;
    
    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = value[part];
      } else {
        return undefined;
      }
    }
    
    return value;
  }

  private replaceVariableInContent(content: any, variable: string, value: string): void {
    if (typeof content === 'string') {
      content = content.replace(new RegExp(`\\{\\{${variable}\\}\\}`, 'g'), value);
    } else if (typeof content === 'object' && content !== null) {
      for (const [key, val] of Object.entries(content)) {
        this.replaceVariableInContent(val, variable, value);
      }
    }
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

  private detectCountry(): string {
    // In a real implementation, this would use geolocation API or IP-based detection
    // For now, return a default or use browser language
    const language = navigator.language || (navigator as any).userLanguage;
    
    // Simple mapping from language to country
    const languageCountryMap: Record<string, string> = {
      'en-US': 'US',
      'en-GB': 'GB',
      'en-CA': 'CA',
      'en-AU': 'AU',
      'fr-FR': 'FR',
      'de-DE': 'DE',
      'ja-JP': 'JP',
      'zh-CN': 'CN',
      'es-ES': 'ES',
      'it-IT': 'IT'
    };
    
    return languageCountryMap[language] || 'US';
  }

  // Tour-specific personalization methods
  async personalizeTour(tour: any, userId: string): Promise<any> {
    const personalized = await this.personalizeContent(tour, userId);
    
    // Apply tour-specific personalizations
    const userProperties = await this.getUserProperties(userId);
    
    // Personalize tour steps based on user experience level
    if (userProperties.plan === 'free' && personalized.personalized.steps) {
      // Limit steps for free users
      personalized.personalized.steps = personalized.personalized.steps.slice(0, 3);
      personalized.appliedPersonalizations.push('Free user step limit');
    }
    
    // Reorder steps based on user role
    if (userProperties.role === 'admin' && personalized.personalized.steps) {
      // Move admin-specific steps to the beginning
      const adminSteps = personalized.personalized.steps.filter((step: any) => 
        step.targetAudience && step.targetAudience.includes('admin')
      );
      const otherSteps = personalized.personalized.steps.filter((step: any) => 
        !step.targetAudience || !step.targetAudience.includes('admin')
      );
      personalized.personalized.steps = [...adminSteps, ...otherSteps];
      personalized.appliedPersonalizations.push('Admin step prioritization');
    }
    
    return personalized.personalized;
  }

  // Announcement-specific personalization methods
  async personalizeAnnouncement(announcement: any, userId: string): Promise<any> {
    const personalized = await this.personalizeContent(announcement, userId);
    
    // Apply announcement-specific personalizations
    const userProperties = await this.getUserProperties(userId);
    
    // Personalize urgency based on user plan
    if (userProperties.plan === 'enterprise' && personalized.personalized.content) {
      personalized.personalized.content.urgency = 'high';
      personalized.appliedPersonalizations.push('Enterprise urgency boost');
    }
    
    // Personalize CTAs based on user role
    if (userProperties.role === 'owner' && personalized.personalized.actions) {
      personalized.personalized.actions = personalized.personalized.actions.map((action: any) => ({
        ...action,
        text: action.text?.replace('Get Started', 'Manage Settings') || action.text
      }));
      personalized.appliedPersonalizations.push('Owner-specific CTA');
    }
    
    return personalized.personalized;
  }

  // Analytics methods
  async trackPersonalizationPerformance(personalizationId: string, userId: string, action: string, metadata?: any): Promise<void> {
    try {
      await this.supabaseService.insert('personalization_analytics', {
        personalization_id: personalizationId,
        user_id: userId,
        action: action,
        metadata: metadata || {},
        created_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error tracking personalization performance:', error);
    }
  }

  async getPersonalizationAnalytics(personalizationId?: string): Promise<any[]> {
    try {
      let query = 'personalization_analytics';
      if (personalizationId) {
        query += '?personalization_id=eq.' + personalizationId;
      }
      
      const { data, error } = await this.supabaseService.select(query);
      if (error) {
        console.error('Error getting personalization analytics:', error);
        return [];
      }
      
      return data || [];
    } catch (error) {
      console.error('Error getting personalization analytics:', error);
      return [];
    }
  }

  // Cache management
  clearUserCache(userId?: string): void {
    if (userId) {
      this.userCache.delete(userId);
    } else {
      this.userCache.clear();
    }
  }

  // Utility methods
  createPersonalizationTemplate(): PersonalizationRule {
    return {
      id: '',
      name: '',
      conditions: {
        segments: [],
        plans: [],
        roles: [],
        deviceTypes: [],
        countries: [],
        customProperties: {}
      },
      variables: {},
      priority: 1,
      isActive: true
    };
  }

  validatePersonalizationRule(rule: PersonalizationRule): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!rule.name.trim()) {
      errors.push('Rule name is required');
    }
    
    if (!rule.conditions || Object.keys(rule.conditions).length === 0) {
      errors.push('At least one condition is required');
    }
    
    if (!rule.variables || Object.keys(rule.variables).length === 0) {
      errors.push('At least one variable is required');
    }
    
    if (rule.priority < 1 || rule.priority > 10) {
      errors.push('Priority must be between 1 and 10');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}
