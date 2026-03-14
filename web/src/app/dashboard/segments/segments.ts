import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

interface SegmentForm {
  name: string;
  description: string;
  conditions: {
    device_types: string[];
    geographic: {
      countries: string[];
      regions: string[];
      cities: string[];
    };
    user_properties: {
      plan: string[];
      role: string[];
      signup_date_range: {
        start: string;
        end: string;
      };
      custom_properties: Record<string, any>;
    };
    behavior: {
      pages_visited: string[];
      actions_taken: string[];
      time_on_site: {
        min: number;
        max: number;
      };
      last_seen: {
        start: string;
        end: string;
      };
    };
  };
}

interface DeviceType {
  value: string;
  label: string;
}

interface Country {
  value: string;
  label: string;
}

interface UserPlan {
  value: string;
  label: string;
}

interface UserRole {
  value: string;
  label: string;
}

@Component({
  selector: 'app-segments',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './segments.html',
  styleUrl: './segments.css'
})
export class Segments implements OnInit {
  segments: any[] = [];
  loading = false;
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  editingSegment: any = null;
  segmentToDelete: any = null;

  // Form data
  segmentForm: SegmentForm = {
    name: '',
    description: '',
    conditions: {
      device_types: [],
      geographic: {
        countries: [],
        regions: [],
        cities: []
      },
      user_properties: {
        plan: [],
        role: [],
        signup_date_range: {
          start: '',
          end: ''
        },
        custom_properties: {}
      },
      behavior: {
        pages_visited: [],
        actions_taken: [],
        time_on_site: {
          min: 0,
          max: 0
        },
        last_seen: {
          start: '',
          end: ''
        }
      }
    }
  };

  // Available options
  deviceTypes: DeviceType[] = [
    { value: 'mobile', label: 'Mobile' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'desktop', label: 'Desktop' }
  ];

  countries: Country[] = [
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'CA', label: 'Canada' },
    { value: 'AU', label: 'Australia' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
    { value: 'JP', label: 'Japan' },
    { value: 'IN', label: 'India' }
  ];

  userPlans: UserPlan[] = [
    { value: 'free', label: 'Free' },
    { value: 'starter', label: 'Starter' },
    { value: 'growth', label: 'Growth' },
    { value: 'enterprise', label: 'Enterprise' }
  ];

  userRoles: UserRole[] = [
    { value: 'owner', label: 'Owner' },
    { value: 'admin', label: 'Admin' },
    { value: 'editor', label: 'Editor' },
    { value: 'viewer', label: 'Viewer' }
  ];

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadSegments();
  }

  async loadSegments() {
    this.loading = true;
    try {
      const { data, error } = await this.supabaseService.select('user_segments');
      if (error) {
        console.error('Error loading segments:', error);
      } else {
        this.segments = data || [];
      }
    } catch (error) {
      console.error('Error loading segments:', error);
    } finally {
      this.loading = false;
    }
  }

  createSegment() {
    this.resetForm();
    this.showCreateModal = true;
  }

  editSegment(segment: any) {
    this.editingSegment = segment;
    this.segmentForm = {
      name: segment.name,
      description: segment.description || '',
      conditions: { ...segment.conditions }
    };
    this.showEditModal = true;
  }

  deleteSegment(segment: any) {
    this.segmentToDelete = segment;
    this.showDeleteModal = true;
  }

  async saveSegment() {
    if (!this.segmentForm.name.trim()) {
      return;
    }

    this.loading = true;

    try {
      const segmentData = {
        name: this.segmentForm.name.trim(),
        description: this.segmentForm.description.trim(),
        conditions: this.segmentForm.conditions
      };

      if (this.editingSegment) {
        // Update existing segment
        const { error } = await this.supabaseService.update('user_segments', segmentData, { id: this.editingSegment.id });
        if (error) {
          console.error('Error updating segment:', error);
        }
      } else {
        // Create new segment
        const { error } = await this.supabaseService.insert('user_segments', segmentData);
        if (error) {
          console.error('Error creating segment:', error);
        }
      }

      await this.loadSegments();
      this.closeModal();
    } catch (error) {
      console.error('Error saving segment:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.segmentToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('user_segments', { id: this.segmentToDelete.id });
      if (error) {
        console.error('Error deleting segment:', error);
      } else {
        await this.loadSegments();
        this.showDeleteModal = false;
        this.segmentToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting segment:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.editingSegment = null;
    this.resetForm();
  }

  resetForm() {
    this.segmentForm = {
      name: '',
      description: '',
      conditions: {
        device_types: [],
        geographic: {
          countries: [],
          regions: [],
          cities: []
        },
        user_properties: {
          plan: [],
          role: [],
          signup_date_range: {
            start: '',
            end: ''
          },
          custom_properties: {}
        },
        behavior: {
          pages_visited: [],
          actions_taken: [],
          time_on_site: {
            min: 0,
            max: 0
          },
          last_seen: {
            start: '',
            end: ''
          }
        }
      }
    };

    this.segmentToDelete = null;
  }

  // Helper methods for form handling
  onDeviceTypeChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.segmentForm.conditions.device_types.push(value);
    } else {
      const index = this.segmentForm.conditions.device_types.indexOf(value);
      if (index > -1) {
        this.segmentForm.conditions.device_types.splice(index, 1);
      }
    }
  }

  onCountryChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.segmentForm.conditions.geographic.countries.push(value);
    } else {
      const index = this.segmentForm.conditions.geographic.countries.indexOf(value);
      if (index > -1) {
        this.segmentForm.conditions.geographic.countries.splice(index, 1);
      }
    }
  }

  onPlanChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.segmentForm.conditions.user_properties.plan.push(value);
    } else {
      const index = this.segmentForm.conditions.user_properties.plan.indexOf(value);
      if (index > -1) {
        this.segmentForm.conditions.user_properties.plan.splice(index, 1);
      }
    }
  }

  onRoleChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    const checked = target.checked;
    
    if (checked) {
      this.segmentForm.conditions.user_properties.role.push(value);
    } else {
      const index = this.segmentForm.conditions.user_properties.role.indexOf(value);
      if (index > -1) {
        this.segmentForm.conditions.user_properties.role.splice(index, 1);
      }
    }
  }

  // Helper methods for display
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

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  }

  getSegmentSize(segment: any): string {
    const size = segment.user_count || 0;
    if (size === 0) return 'No users';
    if (size === 1) return '1 user';
    return `${size.toLocaleString()} users`;
  }

  isActive(segment: any): boolean {
    return segment.is_active !== false;
  }

  async toggleSegmentStatus(segment: any) {
    this.loading = true;
    try {
      const { error } = await this.supabaseService.update('user_segments', 
        { is_active: !segment.is_active }, 
        { id: segment.id }
      );
      
      if (error) {
        console.error('Error updating segment status:', error);
      } else {
        await this.loadSegments();
      }
    } catch (error) {
      console.error('Error updating segment status:', error);
    } finally {
      this.loading = false;
    }
  }
}
