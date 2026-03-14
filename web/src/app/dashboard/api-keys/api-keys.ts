import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-api-keys',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf],
  templateUrl: './api-keys.html',
  styleUrl: './api-keys.css',
})
export class ApiKeys implements OnInit {
  apiKeys: any[] = [];
  projects: any[] = [];
  filteredApiKeys: any[] = [];
  selectedProjectId = '';
  activeEnvironment = 'production';
  searchTerm = '';
  statusFilter = '';
  
  environments = ['production', 'staging', 'development'];
  
  showCreateModal = false;
  showNewKeyModal = false;
  loading = false;
  
  apiKeyForm = {
    name: '',
    environment: 'production'
  };
  
  newApiKey = '';

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadData();
    this.filteredApiKeys = this.apiKeys;
  }

  async loadData() {
    await Promise.all([
      this.loadProjects(),
      this.loadApiKeys()
    ]);
  }

  async loadProjects() {
    try {
      const { data, error } = await this.supabaseService.select('projects');
      if (error) {
        console.error('Error loading projects:', error);
      } else {
        this.projects = data || [];
        if (this.projects.length > 0 && !this.selectedProjectId) {
          this.selectedProjectId = this.projects[0].id;
        }
      }
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  }

  async loadApiKeys() {
    try {
      const { data, error } = await this.supabaseService.select('api_keys');
      if (error) {
        console.error('Error loading API keys:', error);
      } else {
        this.apiKeys = data || [];
        this.filteredApiKeys = this.apiKeys;
      }
    } catch (error) {
      console.error('Error loading API keys:', error);
    }
  }

  filterApiKeys() {
    this.filteredApiKeys = this.apiKeys.filter(apiKey => {
      const matchesSearch = !this.searchTerm || 
        apiKey.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        apiKey.key.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      const matchesStatus = !this.statusFilter || apiKey.status === this.statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  }

  copyApiKey(apiKey: any) {
    navigator.clipboard.writeText(apiKey.key);
    alert('API key copied to clipboard!');
  }

  getEnvironmentClass(environment: string): string {
    switch (environment) {
      case 'production':
        return 'bg-red-100 text-red-800';
      case 'staging':
        return 'bg-yellow-100 text-yellow-800';
      case 'development':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'revoked':
        return 'bg-red-100 text-red-800';
      case 'expired':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  async revokeApiKey(apiKey: any) {
    if (confirm('Are you sure you want to revoke this API key?')) {
      try {
        const { error } = await this.supabaseService.update('api_keys', { status: 'revoked' }, { id: apiKey.id });
        if (error) {
          console.error('Error revoking API key:', error);
        } else {
          await this.loadApiKeys();
        }
      } catch (error) {
        console.error('Error revoking API key:', error);
      }
    }
  }

  async deleteApiKey(apiKey: any) {
    if (confirm('Are you sure you want to delete this API key?')) {
      try {
        const { error } = await this.supabaseService.delete('api_keys', { id: apiKey.id });
        if (error) {
          console.error('Error deleting API key:', error);
        } else {
          await this.loadApiKeys();
        }
      } catch (error) {
        console.error('Error deleting API key:', error);
      }
    }
  }

  async generateApiKey() {
    if (!this.apiKeyForm.name.trim()) return;

    this.loading = true;

    try {
      const keyData = {
        name: this.apiKeyForm.name.trim(),
        project_id: this.selectedProjectId,
        environment: this.apiKeyForm.environment,
        key: this.generateRandomKey(),
        status: 'active'
      };

      const { data, error } = await this.supabaseService.insert('api_keys', keyData);
      
      if (error) {
        console.error('Error generating API key:', error);
        alert('Error generating API key');
      } else {
        this.newApiKey = keyData.key;
        this.showCreateModal = false;
        this.showNewKeyModal = true;
        await this.loadApiKeys();
      }
    } catch (error) {
      console.error('Error generating API key:', error);
      alert('Error generating API key');
    } finally {
      this.loading = false;
    }
  }

  generateRandomKey(): string {
    return 'gc_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }

  copyNewKey() {
    navigator.clipboard.writeText(this.newApiKey);
    alert('API key copied to clipboard!');
  }

  closeNewKeyModal() {
    this.showNewKeyModal = false;
    this.newApiKey = '';
    this.apiKeyForm = {
      name: '',
      environment: 'production'
    };
  }

  setActiveEnvironment(env: string) {
    this.activeEnvironment = env;
  }
}
