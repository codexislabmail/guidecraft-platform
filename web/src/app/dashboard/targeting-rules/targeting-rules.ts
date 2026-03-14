import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

interface TargetingRuleForm {
  name: string;
  description: string;
  entity_type: 'tour' | 'announcement';
  entity_id: string;
  conditions: {
    segment_ids: string[];
    device_types: string[];
    geographic: {
      countries: string[];
      regions: string[];
      cities: string[];
    };
    user_properties: {
      plan: string[];
      role: string[];
      custom_properties: Record<string, any>;
    };
    schedule: {
      start_date?: string;
      end_date?: string;
      timezone: string;
    };
  };
  priority: number;
  is_active: boolean;
}

@Component({
  selector: 'app-targeting-rules',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './targeting-rules.html',
  styleUrl: './targeting-rules.css'
})
export class TargetingRules implements OnInit {
  rules: any[] = [];
  segments: any[] = [];
  tours: any[] = [];
  announcements: any[] = [];
  loading = false;
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  showPreviewModal = false;
  editingRule: any = null;
  ruleToDelete: any = null;
  previewingRule: any = null;

  // Form data
  ruleForm: TargetingRuleForm = {
    name: '',
    description: '',
    entity_type: 'tour',
    entity_id: '',
    conditions: {
      segment_ids: [],
      device_types: [],
      geographic: {
        countries: [],
        regions: [],
        cities: []
      },
      user_properties: {
        plan: [],
        role: [],
        custom_properties: {}
      },
      schedule: {
        timezone: 'UTC'
      }
    },
    priority: 1,
    is_active: true
  };

  // Available options
  entityTypes = [
    { value: 'tour', label: 'Tour' },
    { value: 'announcement', label: 'Announcement' }
  ];

  deviceTypes = [
    { value: 'mobile', label: 'Mobile' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'desktop', label: 'Desktop' }
  ];

  countries = [
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'CA', label: 'Canada' },
    { value: 'AU', label: 'Australia' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
    { value: 'JP', label: 'Japan' },
    { value: 'IN', label: 'India' }
  ];

  userPlans = [
    { value: 'free', label: 'Free' },
    { value: 'starter', label: 'Starter' },
    { value: 'growth', label: 'Growth' },
    { value: 'enterprise', label: 'Enterprise' }
  ];

  userRoles = [
    { value: 'owner', label: 'Owner' },
    { value: 'admin', label: 'Admin' },
    { value: 'editor', label: 'Editor' },
    { value: 'viewer', label: 'Viewer' }
  ];

  timezones = [
    { value: 'UTC', label: 'UTC' },
    { value: 'America/New_York', label: 'Eastern Time (ET)' },
    { value: 'America/Chicago', label: 'Central Time (CT)' },
    { value: 'America/Denver', label: 'Mountain Time (MT)' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
    { value: 'Europe/London', label: 'London (GMT)' },
    { value: 'Europe/Paris', label: 'Paris (CET)' },
    { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
    { value: 'Asia/Shanghai', label: 'Shanghai (CST)' }
  ];

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    try {
      // Load targeting rules
      const { data: rulesData, error: rulesError } = await this.supabaseService.select('targeting_rules');
      if (rulesError) {
        console.error('Error loading rules:', rulesError);
      } else {
        this.rules = rulesData || [];
      }

      // Load segments for targeting
      const { data: segmentsData, error: segmentsError } = await this.supabaseService.select('user_segments');
      if (segmentsError) {
        console.error('Error loading segments:', segmentsError);
      } else {
        this.segments = segmentsData || [];
      }

      // Load tours for entity selection
      const { data: toursData, error: toursError } = await this.supabaseService.select('tours');
      if (toursError) {
        console.error('Error loading tours:', toursError);
      } else {
        this.tours = toursData || [];
      }

      // Load announcements for entity selection
      const { data: announcementsData, error: announcementsError } = await this.supabaseService.select('announcements');
      if (announcementsError) {
        console.error('Error loading announcements:', announcementsError);
      } else {
        this.announcements = announcementsData || [];
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      this.loading = false;
    }
  }

  createRule() {
    this.resetForm();
    this.showCreateModal = true;
  }

  editRule(rule: any) {
    this.editingRule = rule;
    this.ruleForm = {
      name: rule.name,
      description: rule.description || '',
      entity_type: rule.entity_type,
      entity_id: rule.entity_id,
      conditions: { ...rule.conditions },
      priority: rule.priority || 1,
      is_active: rule.is_active !== false
    };
    this.showEditModal = true;
  }

  deleteRule(rule: any) {
    this.ruleToDelete = rule;
    this.showDeleteModal = true;
  }

  previewRule(rule: any) {
    this.previewingRule = rule;
    this.showPreviewModal = true;
  }

  async saveRule() {
    if (!this.ruleForm.name.trim() || !this.ruleForm.entity_id) {
      return;
    }

    this.loading = true;

    try {
      const ruleData = {
        name: this.ruleForm.name.trim(),
        description: this.ruleForm.description.trim(),
        entity_type: this.ruleForm.entity_type,
        entity_id: this.ruleForm.entity_id,
        conditions: this.ruleForm.conditions,
        priority: this.ruleForm.priority,
        is_active: this.ruleForm.is_active
      };

      if (this.editingRule) {
        // Update existing rule
        const { error } = await this.supabaseService.update('targeting_rules', ruleData, { id: this.editingRule.id });
        if (error) {
          console.error('Error updating rule:', error);
        }
      } else {
        // Create new rule
        const { error } = await this.supabaseService.insert('targeting_rules', ruleData);
        if (error) {
          console.error('Error creating rule:', error);
        }
      }

      await this.loadData();
      this.closeModal();
    } catch (error) {
      console.error('Error saving rule:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.ruleToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('targeting_rules', { id: this.ruleToDelete.id });
      if (error) {
        console.error('Error deleting rule:', error);
      } else {
        await this.loadData();
        this.showDeleteModal = false;
        this.ruleToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting rule:', error);
    } finally {
      this.loading = false;
    }
  }

  async toggleRuleStatus(rule: any) {
    this.loading = true;
    try {
      const { error } = await this.supabaseService.update('targeting_rules', 
        { is_active: !rule.is_active }, 
        { id: rule.id }
      );
      
      if (error) {
        console.error('Error updating rule status:', error);
      } else {
        await this.loadData();
      }
    } catch (error) {
      console.error('Error updating rule status:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDeleteModal = false;
    this.showPreviewModal = false;
    this.editingRule = null;
    this.ruleToDelete = null;
    this.previewingRule = null;
    this.resetForm();
  }

  resetForm() {
    this.ruleForm = {
      name: '',
      description: '',
      entity_type: 'tour',
      entity_id: '',
      conditions: {
        segment_ids: [],
        device_types: [],
        geographic: {
          countries: [],
          regions: [],
          cities: []
        },
        user_properties: {
          plan: [],
          role: [],
          custom_properties: {}
        },
        schedule: {
          timezone: 'UTC'
        }
      },
      priority: 1,
      is_active: true
    };

    this.ruleToDelete = null;
    this.previewingRule = null;
  }

  onEntityTypeChange() {
    this.ruleForm.entity_id = '';
  }

  onSegmentChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.ruleForm.conditions.segment_ids.push(value);
    } else {
      const index = this.ruleForm.conditions.segment_ids.indexOf(value);
      if (index > -1) {
        this.ruleForm.conditions.segment_ids.splice(index, 1);
      }
    }
  }

  onDeviceTypeChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.ruleForm.conditions.device_types.push(value);
    } else {
      const index = this.ruleForm.conditions.device_types.indexOf(value);
      if (index > -1) {
        this.ruleForm.conditions.device_types.splice(index, 1);
      }
    }
  }

  onCountryChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.ruleForm.conditions.geographic.countries.push(value);
    } else {
      const index = this.ruleForm.conditions.geographic.countries.indexOf(value);
      if (index > -1) {
        this.ruleForm.conditions.geographic.countries.splice(index, 1);
      }
    }
  }

  onPlanChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.ruleForm.conditions.user_properties.plan.push(value);
    } else {
      const index = this.ruleForm.conditions.user_properties.plan.indexOf(value);
      if (index > -1) {
        this.ruleForm.conditions.user_properties.plan.splice(index, 1);
      }
    }
  }

  onRoleChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.ruleForm.conditions.user_properties.role.push(value);
    } else {
      const index = this.ruleForm.conditions.user_properties.role.indexOf(value);
      if (index > -1) {
        this.ruleForm.conditions.user_properties.role.splice(index, 1);
      }
    }
  }

  // Helper methods for display
  getEntityTypeLabel(type: string): string {
    const entityType = this.entityTypes.find(et => et.value === type);
    return entityType ? entityType.label : type;
  }

  getEntityName(rule: any): string {
    if (rule.entity_type === 'tour') {
      const tour = this.tours.find(t => t.id === rule.entity_id);
      return tour ? tour.name : 'Unknown Tour';
    } else {
      const announcement = this.announcements.find(a => a.id === rule.entity_id);
      return announcement ? announcement.title : 'Unknown Announcement';
    }
  }

  getSegmentNames(segmentIds: string[]): string {
    const names = segmentIds.map(id => {
      const segment = this.segments.find(s => s.id === id);
      return segment ? segment.name : 'Unknown';
    });
    return names.join(', ');
  }

  getDeviceTypesLabel(types: string[]): string {
    return types.map(type => this.deviceTypes.find(dt => dt.value === type)?.label || type).join(', ');
  }

  getCountriesLabel(countries: string[]): string {
    return countries.map(country => this.countries.find(c => c.value === country)?.label || country).join(', ');
  }

  getPlansLabel(plans: string[]): string {
    return plans.map(plan => this.userPlans.find(p => p.value === plan)?.label || plan).join(', ');
  }

  getRolesLabel(roles: string[]): string {
    return roles.map(role => this.userRoles.find(r => r.value === role)?.label || role).join(', ');
  }

  getStatusClass(status: boolean): string {
    return status ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  }

  getPriorityClass(priority: number): string {
    if (priority >= 8) return 'bg-red-100 text-red-800';
    if (priority >= 5) return 'bg-yellow-100 text-yellow-800';
    return 'bg-blue-100 text-blue-800';
  }

  getPriorityLabel(priority: number): string {
    if (priority >= 8) return 'High';
    if (priority >= 5) return 'Medium';
    return 'Low';
  }

  getRuleDescription(rule: any): string {
    const conditions = rule.conditions;
    const parts: string[] = [];

    // Segments
    if (conditions.segment_ids && conditions.segment_ids.length > 0) {
      parts.push(`Segments: ${this.getSegmentNames(conditions.segment_ids)}`);
    }

    // Device types
    if (conditions.device_types && conditions.device_types.length > 0) {
      parts.push(`Devices: ${this.getDeviceTypesLabel(conditions.device_types)}`);
    }

    // Geographic
    if (conditions.geographic && conditions.geographic.countries && conditions.geographic.countries.length > 0) {
      parts.push(`Countries: ${this.getCountriesLabel(conditions.geographic.countries)}`);
    }

    // User properties
    const userProps = [];
    if (conditions.user_properties && conditions.user_properties.plan && conditions.user_properties.plan.length > 0) {
      userProps.push(`Plans: ${this.getPlansLabel(conditions.user_properties.plan)}`);
    }
    if (conditions.user_properties && conditions.user_properties.role && conditions.user_properties.role.length > 0) {
      userProps.push(`Roles: ${this.getRolesLabel(conditions.user_properties.role)}`);
    }
    if (userProps.length > 0) {
      parts.push(`User: ${userProps.join(', ')}`);
    }

    // Schedule
    if (conditions.schedule) {
      const schedule = [];
      if (conditions.schedule.start_date) {
        schedule.push(`From: ${conditions.schedule.start_date}`);
      }
      if (conditions.schedule.end_date) {
        schedule.push(`To: ${conditions.schedule.end_date}`);
      }
      if (schedule.length > 0) {
        parts.push(`Schedule: ${schedule.join(' ')}`);
      }
    }

    return parts.length > 0 ? parts.join(' | ') : 'No conditions set';
  }

  getAvailableEntities() {
    if (this.ruleForm.entity_type === 'tour') {
      return this.tours;
    } else {
      return this.announcements;
    }
  }

  // Rule evaluation simulation
  simulateRule(rule: any): any {
    // Simulate rule evaluation with mock user data
    const mockUser = {
      id: 'mock-user-id',
      segments: ['premium-users', 'mobile-users'],
      device_type: 'mobile',
      country: 'US',
      plan: 'growth',
      role: 'admin',
      custom_properties: {
        last_login: '2023-01-01',
        feature_flags: ['beta_features']
      }
    };

    const evaluation = {
      rule: rule.name,
      user: mockUser,
      matches: false,
      reasons: [] as string[]
    };

    // Check segments
    if (rule.conditions.segment_ids && rule.conditions.segment_ids.length > 0) {
      const userSegments = mockUser.segments || [];
      const hasMatchingSegment = rule.conditions.segment_ids.some((segmentId: string) => 
        userSegments.includes(segmentId)
      );
      if (!hasMatchingSegment) {
        evaluation.reasons.push('User does not match any target segments');
      }
    }

    // Check device types
    if (rule.conditions.device_types && rule.conditions.device_types.length > 0) {
      if (!rule.conditions.device_types.includes(mockUser.device_type)) {
        evaluation.reasons.push(`Device type ${mockUser.device_type} not in target devices`);
      }
    }

    // Check geographic
    if (rule.conditions.geographic && rule.conditions.geographic.countries && rule.conditions.geographic.countries.length > 0) {
      if (!rule.conditions.geographic.countries.includes(mockUser.country)) {
        evaluation.reasons.push(`Country ${mockUser.country} not in target countries`);
      }
    }

    // Check user properties
    if (rule.conditions.user_properties) {
      if (rule.conditions.user_properties.plan && rule.conditions.user_properties.plan.length > 0) {
        if (!rule.conditions.user_properties.plan.includes(mockUser.plan)) {
          evaluation.reasons.push(`Plan ${mockUser.plan} not in target plans`);
        }
      }
      if (rule.conditions.user_properties.role && rule.conditions.user_properties.role.length > 0) {
        if (!rule.conditions.user_properties.role.includes(mockUser.role)) {
          evaluation.reasons.push(`Role ${mockUser.role} not in target roles`);
        }
      }
    }

    // Check schedule
    if (rule.conditions.schedule) {
      const now = new Date();
      if (rule.conditions.schedule.start_date && new Date(rule.conditions.schedule.start_date) > now) {
        evaluation.reasons.push('Rule has not started yet');
      }
      if (rule.conditions.schedule.end_date && new Date(rule.conditions.schedule.end_date) < now) {
        evaluation.reasons.push('Rule has ended');
      }
    }

    // Determine if rule matches
    evaluation.matches = evaluation.reasons.length === 0;

    return evaluation;
  }

  testRule(rule: any) {
    const evaluation = this.simulateRule(rule);
    console.log('Rule Evaluation Result:', evaluation);
    
    const message = evaluation.matches 
      ? `✅ Rule "${rule.name}" would match this user!`
      : `❌ Rule "${rule.name}" would not match this user.\n\nReasons:\n${evaluation.reasons.join('\n')}`;
    
    alert(message);
  }
}
