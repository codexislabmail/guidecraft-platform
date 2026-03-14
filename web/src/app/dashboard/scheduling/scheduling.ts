import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

interface ScheduledContentForm {
  content_type: 'tour' | 'announcement';
  content_id: string;
  schedule_type: 'immediate' | 'scheduled' | 'recurring';
  schedule_config: {
    start_date?: string;
    start_time?: string;
    end_date?: string;
    end_time?: string;
    recurring_pattern?: {
      type: 'daily' | 'weekly' | 'monthly';
      interval: number;
      days_of_week?: number[];
      day_of_month?: number;
    };
    timezone?: string;
  };
  timezone: string;
  status: 'pending' | 'active' | 'paused' | 'completed' | 'failed';
}

@Component({
  selector: 'app-scheduling',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './scheduling.html',
  styleUrl: './scheduling.css'
})
export class Scheduling implements OnInit {
  scheduledContent: any[] = [];
  tours: any[] = [];
  announcements: any[] = [];
  loading = false;
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  editingContent: any = null;
  contentToDelete: any = null;

  // Form data
  contentForm: ScheduledContentForm = {
    content_type: 'tour',
    content_id: '',
    schedule_type: 'immediate',
    schedule_config: {
      timezone: 'UTC'
    },
    timezone: 'UTC',
    status: 'pending'
  };

  // Available options
  contentTypes = [
    { value: 'tour', label: 'Tour' },
    { value: 'announcement', label: 'Announcement' }
  ];

  scheduleTypes = [
    { value: 'immediate', label: 'Immediate' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'recurring', label: 'Recurring' }
  ];

  recurringPatterns = [
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' }
  ];

  daysOfWeek = [
    { value: 0, label: 'Sunday' },
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' }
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
      // Load scheduled content
      const { data: scheduledData, error: scheduledError } = await this.supabaseService.select('scheduled_content');
      if (scheduledError) {
        console.error('Error loading scheduled content:', scheduledError);
      } else {
        this.scheduledContent = scheduledData || [];
      }

      // Load tours for selection
      const { data: toursData, error: toursError } = await this.supabaseService.select('tours');
      if (toursError) {
        console.error('Error loading tours:', toursError);
      } else {
        this.tours = toursData || [];
      }

      // Load announcements for selection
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

  createSchedule() {
    this.resetForm();
    this.showCreateModal = true;
  }

  editSchedule(content: any) {
    this.editingContent = content;
    this.contentForm = {
      content_type: content.content_type,
      content_id: content.content_id,
      schedule_type: content.schedule_type,
      schedule_config: { ...content.schedule_config },
      timezone: content.timezone,
      status: content.status
    };
    this.showEditModal = true;
  }

  deleteSchedule(content: any) {
    this.contentToDelete = content;
    this.showDeleteModal = true;
  }

  async saveSchedule() {
    if (!this.contentForm.content_id) {
      return;
    }

    this.loading = true;

    try {
      const scheduleData = {
        content_type: this.contentForm.content_type,
        content_id: this.contentForm.content_id,
        schedule_type: this.contentForm.schedule_type,
        schedule_config: this.contentForm.schedule_config,
        timezone: this.contentForm.timezone,
        status: this.contentForm.status
      };

      // Calculate next run time for scheduled/recurring content
      if (this.contentForm.schedule_type === 'scheduled' && this.contentForm.schedule_config.start_date && this.contentForm.schedule_config.start_time) {
        const startDateTime = new Date(`${this.contentForm.schedule_config.start_date}T${this.contentForm.schedule_config.start_time}:00`);
        (scheduleData as any).next_run_at = startDateTime.toISOString();
      } else if (this.contentForm.schedule_type === 'immediate') {
        (scheduleData as any).next_run_at = new Date().toISOString();
      }

      if (this.editingContent) {
        // Update existing schedule
        const { error } = await this.supabaseService.update('scheduled_content', scheduleData, { id: this.editingContent.id });
        if (error) {
          console.error('Error updating schedule:', error);
        }
      } else {
        // Create new schedule
        const { error } = await this.supabaseService.insert('scheduled_content', scheduleData);
        if (error) {
          console.error('Error creating schedule:', error);
        }
      }

      await this.loadData();
      this.closeModal();
    } catch (error) {
      console.error('Error saving schedule:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.contentToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('scheduled_content', { id: this.contentToDelete.id });
      if (error) {
        console.error('Error deleting schedule:', error);
      } else {
        await this.loadData();
        this.showDeleteModal = false;
        this.contentToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting schedule:', error);
    } finally {
      this.loading = false;
    }
  }

  async toggleScheduleStatus(content: any) {
    this.loading = true;
    try {
      const newStatus = content.status === 'active' ? 'paused' : 'active';
      const { error } = await this.supabaseService.update('scheduled_content', 
        { status: newStatus }, 
        { id: content.id }
      );
      
      if (error) {
        console.error('Error updating schedule status:', error);
      } else {
        await this.loadData();
      }
    } catch (error) {
      console.error('Error updating schedule status:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.editingContent = null;
    this.resetForm();
  }

  resetForm() {
    this.contentForm = {
      content_type: 'tour',
      content_id: '',
      schedule_type: 'immediate',
      schedule_config: {
        timezone: 'UTC'
      },
      timezone: 'UTC',
      status: 'pending'
    };

    this.contentToDelete = null;
  }

  onScheduleTypeChange() {
    // Reset schedule config based on type
    if (this.contentForm.schedule_type === 'immediate') {
      this.contentForm.schedule_config = {
        timezone: this.contentForm.timezone
      };
    } else if (this.contentForm.schedule_type === 'scheduled') {
      this.contentForm.schedule_config = {
        start_date: '',
        start_time: '',
        end_date: '',
        end_time: '',
        timezone: this.contentForm.timezone
      };
    } else if (this.contentForm.schedule_type === 'recurring') {
      this.contentForm.schedule_config = {
        recurring_pattern: {
          type: 'daily',
          interval: 1,
          days_of_week: [],
          day_of_month: 1
        },
        start_date: '',
        start_time: '',
        end_date: '',
        end_time: '',
        timezone: this.contentForm.timezone
      };
    }
  }

  onRecurringPatternChange() {
    // Reset pattern-specific fields
    if (this.contentForm.schedule_config.recurring_pattern) {
      this.contentForm.schedule_config.recurring_pattern.days_of_week = [];
      this.contentForm.schedule_config.recurring_pattern.day_of_month = 1;
    }
  }

  onDayOfWeekChange(event: Event, dayValue: number) {
    const target = event.target as HTMLInputElement;
    const checked = target.checked;
    
    if (checked) {
      this.contentForm.schedule_config.recurring_pattern?.days_of_week?.push(dayValue);
    } else {
      const index = this.contentForm.schedule_config.recurring_pattern?.days_of_week?.indexOf(dayValue);
      if (index !== undefined && index > -1) {
        this.contentForm.schedule_config.recurring_pattern?.days_of_week?.splice(index, 1);
      }
    }
  }

  // Helper methods for display
  getContentTypeLabel(type: string): string {
    const contentType = this.contentTypes.find(ct => ct.value === type);
    return contentType ? contentType.label : type;
  }

  getScheduleTypeLabel(type: string): string {
    const scheduleType = this.scheduleTypes.find(st => st.value === type);
    return scheduleType ? scheduleType.label : type;
  }

  getTimezoneLabel(timezone: string): string {
    const tz = this.timezones.find(t => t.value === timezone);
    return tz ? tz.label : timezone;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'paused':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  }

  getContentName(content: any): string {
    if (content.content_type === 'tour') {
      const tour = this.tours.find(t => t.id === content.content_id);
      return tour ? tour.name : 'Unknown Tour';
    } else {
      const announcement = this.announcements.find(a => a.id === content.content_id);
      return announcement ? announcement.title : 'Unknown Announcement';
    }
  }

  getScheduleDescription(content: any): string {
    const config = content.schedule_config;
    
    if (content.schedule_type === 'immediate') {
      return 'Runs immediately';
    } else if (content.schedule_type === 'scheduled') {
      return `Runs on ${this.formatDate(config.start_date + 'T' + config.start_time)}`;
    } else if (content.schedule_type === 'recurring') {
      const pattern = config.recurring_pattern;
      let description = `Runs ${pattern.type} every ${pattern.interval}`;
      
      if (pattern.type === 'weekly' && pattern.days_of_week && pattern.days_of_week.length > 0) {
        const dayNames = pattern.days_of_week.map((day: number) => this.daysOfWeek.find(d => d.value === day)?.label).join(', ');
        description += ` on ${dayNames}`;
      } else if (pattern.type === 'monthly') {
        description += ` on day ${pattern.day_of_month}`;
      }
      
      if (config.start_date && config.start_time) {
        description += ` starting ${this.formatDate(config.start_date + 'T' + config.start_time)}`;
      }
      
      return description;
    }
    
    return 'Unknown schedule';
  }

  getAvailableContent() {
    if (this.contentForm.content_type === 'tour') {
      return this.tours;
    } else {
      return this.announcements;
    }
  }
}
