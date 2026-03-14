import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

interface BehaviorTriggerForm {
  name: string;
  description: string;
  event_type: 'page_view' | 'click' | 'scroll' | 'time_on_page' | 'custom';
  event_conditions: {
    page_url?: string;
    element_selector?: string;
    scroll_threshold?: number;
    time_threshold?: number;
    custom_event_name?: string;
    custom_properties?: Record<string, any>;
  };
  action_type: 'show_tour' | 'show_announcement' | 'track_event';
  action_config: {
    tour_id?: string;
    announcement_id?: string;
    event_name?: string;
    event_data?: Record<string, any>;
    delay?: number;
    priority?: number;
  };
  is_active: boolean;
}

@Component({
  selector: 'app-behavior-triggers',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './behavior-triggers.html',
  styleUrl: './behavior-triggers.css'
})
export class BehaviorTriggers implements OnInit {
  triggers: any[] = [];
  tours: any[] = [];
  announcements: any[] = [];
  loading = false;
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  showTestModal = false;
  editingTrigger: any = null;
  triggerToDelete: any = null;
  testingTrigger: any = null;

  // Form data
  triggerForm: BehaviorTriggerForm = {
    name: '',
    description: '',
    event_type: 'page_view',
    event_conditions: {},
    action_type: 'show_tour',
    action_config: {
      delay: 0,
      priority: 1
    },
    is_active: true
  };

  // Available options
  eventTypes = [
    { value: 'page_view', label: 'Page View' },
    { value: 'click', label: 'Click' },
    { value: 'scroll', label: 'Scroll' },
    { value: 'time_on_page', label: 'Time on Page' },
    { value: 'custom', label: 'Custom Event' }
  ];

  actionTypes = [
    { value: 'show_tour', label: 'Show Tour' },
    { value: 'show_announcement', label: 'Show Announcement' },
    { value: 'track_event', label: 'Track Event' }
  ];

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    try {
      // Load behavior triggers
      const { data: triggersData, error: triggersError } = await this.supabaseService.select('behavior_triggers');
      if (triggersError) {
        console.error('Error loading triggers:', triggersError);
      } else {
        this.triggers = triggersData || [];
      }

      // Load tours for action selection
      const { data: toursData, error: toursError } = await this.supabaseService.select('tours');
      if (toursError) {
        console.error('Error loading tours:', toursError);
      } else {
        this.tours = toursData || [];
      }

      // Load announcements for action selection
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

  createTrigger() {
    this.resetForm();
    this.showCreateModal = true;
  }

  editTrigger(trigger: any) {
    this.editingTrigger = trigger;
    this.triggerForm = {
      name: trigger.name,
      description: trigger.description || '',
      event_type: trigger.event_type,
      event_conditions: { ...trigger.event_conditions },
      action_type: trigger.action_type,
      action_config: { ...trigger.action_config },
      is_active: trigger.is_active !== false
    };
    this.showEditModal = true;
  }

  deleteTrigger(trigger: any) {
    this.triggerToDelete = trigger;
    this.showDeleteModal = true;
  }

  testTrigger(trigger: any) {
    this.testingTrigger = trigger;
    this.showTestModal = true;
  }

  async saveTrigger() {
    if (!this.triggerForm.name.trim()) {
      return;
    }

    this.loading = true;

    try {
      const triggerData = {
        name: this.triggerForm.name.trim(),
        description: this.triggerForm.description.trim(),
        event_type: this.triggerForm.event_type,
        event_conditions: this.triggerForm.event_conditions,
        action_type: this.triggerForm.action_type,
        action_config: this.triggerForm.action_config,
        is_active: this.triggerForm.is_active
      };

      if (this.editingTrigger) {
        // Update existing trigger
        const { error } = await this.supabaseService.update('behavior_triggers', triggerData, { id: this.editingTrigger.id });
        if (error) {
          console.error('Error updating trigger:', error);
        }
      } else {
        // Create new trigger
        const { error } = await this.supabaseService.insert('behavior_triggers', triggerData);
        if (error) {
          console.error('Error creating trigger:', error);
        }
      }

      await this.loadData();
      this.closeModal();
    } catch (error) {
      console.error('Error saving trigger:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.triggerToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('behavior_triggers', { id: this.triggerToDelete.id });
      if (error) {
        console.error('Error deleting trigger:', error);
      } else {
        await this.loadData();
        this.showDeleteModal = false;
        this.triggerToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting trigger:', error);
    } finally {
      this.loading = false;
    }
  }

  async toggleTriggerStatus(trigger: any) {
    this.loading = true;
    try {
      const { error } = await this.supabaseService.update('behavior_triggers', 
        { is_active: !trigger.is_active }, 
        { id: trigger.id }
      );
      
      if (error) {
        console.error('Error updating trigger status:', error);
      } else {
        await this.loadData();
      }
    } catch (error) {
      console.error('Error updating trigger status:', error);
    } finally {
      this.loading = false;
    }
  }

  async simulateTrigger() {
    if (!this.testingTrigger) return;

    // Simulate trigger event
    const simulationData = {
      trigger_id: this.testingTrigger.id,
      user_id: 'simulation-user',
      event_data: {
        page_url: window.location.href,
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent
      }
    };

    console.log('Simulating trigger:', simulationData);
    
    // In a real implementation, this would send the event to your backend
    // For now, we'll just show a success message
    alert(`Trigger "${this.testingTrigger.name}" simulated successfully! Check console for details.`);
    
    this.showTestModal = false;
    this.testingTrigger = null;
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showTestModal = false;
    this.editingTrigger = null;
    this.testingTrigger = null;
    this.resetForm();
  }

  resetForm() {
    this.triggerForm = {
      name: '',
      description: '',
      event_type: 'page_view',
      event_conditions: {},
      action_type: 'show_tour',
      action_config: {
        delay: 0,
        priority: 1
      },
      is_active: true
    };

    this.triggerToDelete = null;
    this.testingTrigger = null;
  }

  onEventTypeChange() {
    // Reset event conditions based on type
    this.triggerForm.event_conditions = {};
    
    switch (this.triggerForm.event_type) {
      case 'page_view':
        this.triggerForm.event_conditions = {
          page_url: ''
        };
        break;
      case 'click':
        this.triggerForm.event_conditions = {
          element_selector: ''
        };
        break;
      case 'scroll':
        this.triggerForm.event_conditions = {
          scroll_threshold: 50
        };
        break;
      case 'time_on_page':
        this.triggerForm.event_conditions = {
          time_threshold: 30
        };
        break;
      case 'custom':
        this.triggerForm.event_conditions = {
          custom_event_name: '',
          custom_properties: {}
        };
        break;
    }
  }

  onActionTypeChange() {
    // Reset action config based on type
    this.triggerForm.action_config = {
      delay: 0,
      priority: 1
    };
    
    switch (this.triggerForm.action_type) {
      case 'show_tour':
        this.triggerForm.action_config.tour_id = '';
        break;
      case 'show_announcement':
        this.triggerForm.action_config.announcement_id = '';
        break;
      case 'track_event':
        this.triggerForm.action_config.event_name = '';
        this.triggerForm.action_config.event_data = {};
        break;
    }
  }

  // Helper methods for display
  getEventTypeLabel(type: string): string {
    const eventType = this.eventTypes.find(et => et.value === type);
    return eventType ? eventType.label : type;
  }

  getActionTypeLabel(type: string): string {
    const actionType = this.actionTypes.find(at => at.value === type);
    return actionType ? actionType.label : type;
  }

  getStatusClass(status: boolean): string {
    return status ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  }

  getEventDescription(trigger: any): string {
    const conditions = trigger.event_conditions;
    
    switch (trigger.event_type) {
      case 'page_view':
        return conditions.page_url ? `When user visits: ${conditions.page_url}` : 'When user visits any page';
      case 'click':
        return conditions.element_selector ? `When user clicks: ${conditions.element_selector}` : 'When user clicks any element';
      case 'scroll':
        return conditions.scroll_threshold ? `When user scrolls to ${conditions.scroll_threshold}%` : 'When user scrolls';
      case 'time_on_page':
        return conditions.time_threshold ? `When user stays for ${conditions.time_threshold}s` : 'When user stays on page';
      case 'custom':
        return conditions.custom_event_name ? `When custom event: ${conditions.custom_event_name}` : 'When custom event occurs';
      default:
        return 'Unknown event';
    }
  }

  getActionDescription(trigger: any): string {
    const config = trigger.action_config;
    
    switch (trigger.action_type) {
      case 'show_tour':
        if (config.tour_id) {
          const tour = this.tours.find(t => t.id === config.tour_id);
          return tour ? `Show tour: ${tour.name}` : 'Show tour';
        }
        return 'Show tour';
      case 'show_announcement':
        if (config.announcement_id) {
          const announcement = this.announcements.find(a => a.id === config.announcement_id);
          return announcement ? `Show announcement: ${announcement.title}` : 'Show announcement';
        }
        return 'Show announcement';
      case 'track_event':
        return config.event_name ? `Track event: ${config.event_name}` : 'Track custom event';
      default:
        return 'Unknown action';
    }
  }

  getAvailableContent() {
    if (this.triggerForm.action_type === 'show_tour') {
      return this.tours;
    } else if (this.triggerForm.action_type === 'show_announcement') {
      return this.announcements;
    }
    return [];
  }

  getTriggerCount(trigger: any): string {
    const count = trigger.trigger_count || 0;
    if (count === 0) return 'Never triggered';
    if (count === 1) return 'Triggered once';
    return `Triggered ${count.toLocaleString()} times`;
  }

  // SDK Integration Methods
  generateSDKCode(trigger: any): string {
    const conditions = trigger.event_conditions;
    const config = trigger.action_config;
    
    let eventCode = '';
    
    // Generate event detection code
    switch (trigger.event_type) {
      case 'page_view':
        eventCode = `
// Page View Trigger
if (window.location.pathname === '${conditions.page_url || '*'}') {
  GuideCraft.trackEvent('behavior_trigger', {
    trigger_id: '${trigger.id}',
    event_type: 'page_view',
    page_url: window.location.href
  });
}`;
        break;
        
      case 'click':
        eventCode = `
// Click Trigger
document.querySelector('${conditions.element_selector || 'body'}')?.addEventListener('click', () => {
  GuideCraft.trackEvent('behavior_trigger', {
    trigger_id: '${trigger.id}',
    event_type: 'click',
    element_selector: '${conditions.element_selector}'
  });
});`;
        break;
        
      case 'scroll':
        eventCode = `
// Scroll Trigger
window.addEventListener('scroll', () => {
  const scrollPercentage = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
  if (scrollPercentage >= ${conditions.scroll_threshold || 50}) {
    GuideCraft.trackEvent('behavior_trigger', {
      trigger_id: '${trigger.id}',
      event_type: 'scroll',
      scroll_percentage: scrollPercentage
    });
  }
});`;
        break;
        
      case 'time_on_page':
        eventCode = `
// Time on Page Trigger
setTimeout(() => {
  GuideCraft.trackEvent('behavior_trigger', {
    trigger_id: '${trigger.id}',
    event_type: 'time_on_page',
    time_on_page: ${conditions.time_threshold || 30}
  });
}, ${conditions.time_threshold || 30} * 1000);`;
        break;
        
      case 'custom':
        eventCode = `
// Custom Event Trigger
GuideCraft.trackEvent('${conditions.custom_event_name || 'custom_event'}', {
  trigger_id: '${trigger.id}',
  event_type: 'custom',
  custom_properties: ${JSON.stringify(conditions.custom_properties || {})}
});`;
        break;
    }
    
    return eventCode.trim();
  }

  copySDKCode(trigger: any) {
    const code = this.generateSDKCode(trigger);
    navigator.clipboard.writeText(code).then(() => {
      alert('SDK code copied to clipboard!');
    }).catch(err => {
      console.error('Failed to copy code:', err);
      alert('Failed to copy code. Please copy manually.');
    });
  }
}
