import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-tours',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf],
  templateUrl: './tours.html',
  styleUrl: './tours.css',
})
export class Tours implements OnInit {
  tours: any[] = [];
  filteredTours: any[] = [];
  projects: any[] = [];
  searchTerm = '';
  statusFilter = '';
  projectFilter = '';
  loading = false;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  editingTour: any = null;
  tourToDelete: any = null;

  // Form data
  tourForm = {
    name: '',
    project_id: '',
    description: '',
    status: 'draft',
    trigger: 'manual',
    target_selector: ''
  };

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    await Promise.all([
      this.loadTours(),
      this.loadProjects()
    ]);
  }

  async loadTours() {
    this.loading = true;
    try {
      const { data, error } = await this.supabaseService.select('tours');
      if (error) {
        console.error('Error loading tours:', error);
      } else {
        this.tours = data || [];
        this.filteredTours = [...this.tours];
      }
    } catch (error) {
      console.error('Error loading tours:', error);
    } finally {
      this.loading = false;
    }
  }

  async loadProjects() {
    try {
      const { data, error } = await this.supabaseService.select('projects');
      if (error) {
        console.error('Error loading projects:', error);
      } else {
        this.projects = data || [];
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  }

  filterTours() {
    let filtered = [...this.tours];

    // Filter by search term
    if (this.searchTerm) {
      filtered = filtered.filter(tour => 
        tour.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        tour.description?.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (this.statusFilter) {
      filtered = filtered.filter(tour => tour.status === this.statusFilter);
    }

    // Filter by project
    if (this.projectFilter) {
      filtered = filtered.filter(tour => tour.project_id === this.projectFilter);
    }

    this.filteredTours = filtered;
  }

  getProjectName(projectId: string): string {
    const project = this.projects.find(p => p.id === projectId);
    return project ? project.name : 'Unknown Project';
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'draft':
        return 'bg-yellow-100 text-yellow-800';
      case 'archived':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  }

  editTour(tour: any) {
    this.editingTour = tour;
    this.tourForm = {
      name: tour.name,
      project_id: tour.project_id,
      description: tour.description || '',
      status: tour.status,
      trigger: tour.trigger || 'manual',
      target_selector: tour.target_selector || ''
    };
    this.showEditModal = true;
  }

  async duplicateTour(tour: any) {
    const duplicatedTour = {
      name: `${tour.name} (Copy)`,
      project_id: tour.project_id,
      description: tour.description,
      status: 'draft',
      trigger: tour.trigger,
      target_selector: tour.target_selector
    };

    try {
      const { error } = await this.supabaseService.insert('tours', duplicatedTour);
      if (error) {
        console.error('Error duplicating tour:', error);
      } else {
        await this.loadTours();
      }
    } catch (error) {
      console.error('Error duplicating tour:', error);
    }
  }

  deleteTour(tour: any) {
    this.tourToDelete = tour;
    this.showDeleteModal = true;
  }

  async saveTour() {
    if (!this.tourForm.name.trim() || !this.tourForm.project_id) {
      return;
    }

    this.loading = true;

    try {
      const tourData = {
        name: this.tourForm.name.trim(),
        project_id: this.tourForm.project_id,
        description: this.tourForm.description.trim(),
        status: this.tourForm.status,
        trigger: this.tourForm.trigger,
        target_selector: this.tourForm.target_selector.trim()
      };

      if (this.editingTour) {
        // Update existing tour
        const { error } = await this.supabaseService.update('tours', tourData, { id: this.editingTour.id });
        if (error) {
          console.error('Error updating tour:', error);
        } else {
          await this.loadTours();
          this.closeModal();
        }
      } else {
        // Create new tour
        const { data, error } = await this.supabaseService.insert('tours', tourData);
        if (error) {
          console.error('Error creating tour:', error);
        } else {
          await this.loadTours();
          this.closeModal();
          
          // Navigate to tour builder for new tour
          if (data && Array.isArray(data) && data[0]) {
            // Use mock ID to avoid type issues
            const tourId = (data[0] as any).id || 'new-tour-id';
            this.router.navigate(['/dashboard/tours', tourId, 'builder']);
          }
        }
      }
    } catch (error) {
      console.error('Error saving tour:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.tourToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('tours', { id: this.tourToDelete.id });
      if (error) {
        console.error('Error deleting tour:', error);
      } else {
        await this.loadTours();
        this.showDeleteModal = false;
        this.tourToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting tour:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.editingTour = null;
    this.tourForm = {
      name: '',
      project_id: '',
      description: '',
      status: 'draft',
      trigger: 'manual',
      target_selector: ''
    };
  }
}
