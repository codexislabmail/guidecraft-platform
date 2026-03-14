import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf],
  templateUrl: './projects.html',
  styleUrl: './projects.css',
})
export class Projects implements OnInit {
  projects: any[] = [];
  filteredProjects: any[] = [];
  searchTerm = '';
  statusFilter = '';
  loading = false;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  editingProject: any = null;
  projectToDelete: any = null;

  // Form data
  projectForm = {
    name: '',
    description: '',
    domain: ''
  };

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadProjects();
  }

  async loadProjects() {
    this.loading = true;
    try {
      const { data, error } = await this.supabaseService.select('projects');
      if (error) {
        console.error('Error loading projects:', error);
      } else {
        this.projects = data || [];
        this.filteredProjects = [...this.projects];
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    } finally {
      this.loading = false;
    }
  }

  filterProjects() {
    let filtered = [...this.projects];

    // Filter by search term
    if (this.searchTerm) {
      filtered = filtered.filter(project => 
        project.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        project.description?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        project.domain?.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (this.statusFilter) {
      filtered = filtered.filter(project => project.status === this.statusFilter);
    }

    this.filteredProjects = filtered;
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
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

  selectProject(project: any) {
    this.router.navigate(['/dashboard/projects', project.id]);
  }

  editProject(project: any) {
    this.editingProject = project;
    this.projectForm = {
      name: project.name,
      description: project.description || '',
      domain: project.domain || ''
    };
    this.showEditModal = true;
  }

  deleteProject(project: any) {
    this.projectToDelete = project;
    this.showDeleteModal = true;
  }

  async saveProject() {
    if (!this.projectForm.name.trim()) {
      return;
    }

    this.loading = true;

    try {
      const projectData = {
        name: this.projectForm.name.trim(),
        description: this.projectForm.description.trim(),
        domain: this.projectForm.domain.trim(),
        status: 'active'
      };

      if (this.editingProject) {
        // Update existing project
        const { error } = await this.supabaseService.update('projects', projectData, { id: this.editingProject.id });
        if (error) {
          console.error('Error updating project:', error);
        }
      } else {
        // Create new project
        const { error } = await this.supabaseService.insert('projects', projectData);
        if (error) {
          console.error('Error creating project:', error);
        }
      }

      await this.loadProjects();
      this.closeModal();
    } catch (error) {
      console.error('Error saving project:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.projectToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('projects', { id: this.projectToDelete.id });
      if (error) {
        console.error('Error deleting project:', error);
      } else {
        await this.loadProjects();
        this.showDeleteModal = false;
        this.projectToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting project:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.editingProject = null;
    this.projectForm = {
      name: '',
      description: '',
      domain: ''
    };
  }
}
