import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, ApiKey, ApiUsageLog } from '../../core/services/api.service';

@Component({
  selector: 'app-api-docs',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './api-docs.html',
  styleUrl: './api-docs.css'
})
export class ApiDocsComponent implements OnInit {
  apiKeys: ApiKey[] = [];
  usageLogs: ApiUsageLog[] = [];
  loading = false;
  error: string | null = null;

  // Modal states
  showCreateKeyModal = false;
  showEditKeyModal = false;
  showDeleteModal = false;
  showUsageModal = false;

  // Current items being edited/viewed
  editingKey: ApiKey | null = null;
  keyToDelete: ApiKey | null = null;
  viewingUsage: ApiKey | null = null;

  // Form data
  keyForm: Partial<ApiKey> = {
    name: '',
    permissions: ['read'],
    rateLimit: {
      requestsPerHour: 1000
    },
    active: true
  };

  // Documentation data
  openApiSpec: any = null;
  graphqlSchema: any = null;
  apiHealth: any = null;
  apiMetrics: any = null;

  // Available permissions
  availablePermissions = [
    { value: 'read', label: 'Read (GET requests)' },
    { value: 'write', label: 'Write (POST/PUT/DELETE requests)' },
    { value: 'tours', label: 'Tour Management' },
    { value: 'announcements', label: 'Announcement Management' },
    { value: 'segments', label: 'Segment Management' },
    { value: 'analytics', label: 'Analytics Access' },
    { value: 'webhooks', label: 'Webhook Management' },
    { value: 'integrations', label: 'Integration Management' },
    { value: 'admin', label: 'Admin Access' }
  ];

  // Rate limit presets
  rateLimitPresets = [
    { label: 'Basic (100/hour)', value: 100 },
    { label: 'Standard (1,000/hour)', value: 1000 },
    { label: 'Premium (5,000/hour)', value: 5000 },
    { label: 'Enterprise (10,000/hour)', value: 10000 }
  ];

  // API endpoints for documentation
  apiEndpoints = [
    {
      method: 'GET',
      path: '/tours',
      description: 'Get all tours',
      parameters: [],
      responses: {
        200: 'List of tours',
        401: 'Unauthorized',
        403: 'Forbidden'
      }
    },
    {
      method: 'POST',
      path: '/tours',
      description: 'Create a new tour',
      parameters: [
        { name: 'name', type: 'string', required: true, description: 'Tour name' },
        { name: 'description', type: 'string', required: false, description: 'Tour description' },
        { name: 'steps', type: 'array', required: true, description: 'Tour steps' }
      ],
      responses: {
        201: 'Tour created',
        400: 'Bad request',
        401: 'Unauthorized'
      }
    },
    {
      method: 'GET',
      path: '/tours/{id}',
      description: 'Get a specific tour',
      parameters: [
        { name: 'id', type: 'string', required: true, description: 'Tour ID' }
      ],
      responses: {
        200: 'Tour details',
        404: 'Tour not found'
      }
    },
    {
      method: 'PUT',
      path: '/tours/{id}',
      description: 'Update a tour',
      parameters: [
        { name: 'id', type: 'string', required: true, description: 'Tour ID' },
        { name: 'name', type: 'string', required: false, description: 'Tour name' },
        { name: 'description', type: 'string', required: false, description: 'Tour description' }
      ],
      responses: {
        200: 'Tour updated',
        404: 'Tour not found'
      }
    },
    {
      method: 'DELETE',
      path: '/tours/{id}',
      description: 'Delete a tour',
      parameters: [
        { name: 'id', type: 'string', required: true, description: 'Tour ID' }
      ],
      responses: {
        204: 'Tour deleted',
        404: 'Tour not found'
      }
    },
    {
      method: 'GET',
      path: '/announcements',
      description: 'Get all announcements',
      parameters: [],
      responses: {
        200: 'List of announcements',
        401: 'Unauthorized'
      }
    },
    {
      method: 'POST',
      path: '/announcements',
      description: 'Create a new announcement',
      parameters: [
        { name: 'title', type: 'string', required: true, description: 'Announcement title' },
        { name: 'content', type: 'string', required: true, description: 'Announcement content' },
        { name: 'type', type: 'string', required: true, description: 'Announcement type' }
      ],
      responses: {
        201: 'Announcement created',
        400: 'Bad request'
      }
    },
    {
      method: 'GET',
      path: '/segments',
      description: 'Get all segments',
      parameters: [],
      responses: {
        200: 'List of segments',
        401: 'Unauthorized'
      }
    },
    {
      method: 'GET',
      path: '/analytics',
      description: 'Get analytics data',
      parameters: [
        { name: 'startDate', type: 'string', required: false, description: 'Start date (ISO format)' },
        { name: 'endDate', type: 'string', required: false, description: 'End date (ISO format)' },
        { name: 'metrics', type: 'array', required: false, description: 'Specific metrics to include' }
      ],
      responses: {
        200: 'Analytics data',
        401: 'Unauthorized'
      }
    }
  ];

  constructor(private apiService: ApiService) {}

  async ngOnInit() {
    await this.loadData();
    await this.loadDocumentation();
  }

  async loadData() {
    this.loading = true;
    this.error = null;

    try {
      await Promise.all([
        this.loadApiKeys(),
        this.loadApiHealth(),
        this.loadApiMetrics()
      ]);
    } catch (error) {
      console.error('Error loading API data:', error);
      this.error = 'Failed to load API data';
    } finally {
      this.loading = false;
    }
  }

  async loadApiKeys() {
    try {
      this.apiKeys = await this.apiService.getApiKeys();
    } catch (error) {
      console.error('Error loading API keys:', error);
      throw error;
    }
  }

  async loadDocumentation() {
    try {
      await Promise.all([
        this.loadOpenApiSpec(),
        this.loadGraphQLSchema()
      ]);
    } catch (error) {
      console.error('Error loading documentation:', error);
      // Don't throw here, documentation failures shouldn't break the main functionality
    }
  }

  async loadOpenApiSpec() {
    try {
      this.openApiSpec = await this.apiService.getOpenApiSpec().toPromise();
    } catch (error) {
      console.error('Error loading OpenAPI spec:', error);
    }
  }

  async loadGraphQLSchema() {
    try {
      this.graphqlSchema = await this.apiService.getGraphQLSchema().toPromise();
    } catch (error) {
      console.error('Error loading GraphQL schema:', error);
    }
  }

  async loadApiHealth() {
    try {
      this.apiHealth = await this.apiService.getApiHealth().toPromise();
    } catch (error) {
      console.error('Error loading API health:', error);
    }
  }

  async loadApiMetrics() {
    try {
      this.apiMetrics = await this.apiService.getApiMetrics().toPromise();
    } catch (error) {
      console.error('Error loading API metrics:', error);
    }
  }

  // API Key Management
  createApiKey() {
    this.resetKeyForm();
    this.editingKey = null;
    this.showCreateKeyModal = true;
  }

  editApiKey(key: ApiKey) {
    this.editingKey = key;
    this.keyForm = { ...key };
    this.showEditKeyModal = true;
  }

  deleteApiKey(key: ApiKey) {
    this.keyToDelete = key;
    this.showDeleteModal = true;
  }

  viewUsage(key: ApiKey) {
    this.viewingUsage = key;
    this.loadUsageLogs(key.id);
    this.showUsageModal = true;
  }

  async saveApiKey() {
    if (!this.keyForm.name?.trim()) {
      return;
    }

    this.loading = true;

    try {
      if (this.editingKey) {
        await this.apiService.updateApiKey(this.editingKey.id, this.keyForm);
      } else {
        const newKey = await this.apiService.createApiKey(
          this.keyForm.name!,
          this.keyForm.permissions || [],
          this.keyForm.rateLimit
        );
        
        // Show the new API key
        this.error = `API Key created: ${newKey.keyHash}`;
        setTimeout(() => {
          this.error = null;
        }, 5000);
      }

      await this.loadApiKeys();
      this.closeModal();
    } catch (error) {
      console.error('Error saving API key:', error);
      this.error = 'Failed to save API key';
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.keyToDelete) return;

    this.loading = true;

    try {
      await this.apiService.deleteApiKey(this.keyToDelete.id);
      await this.loadApiKeys();
      this.showDeleteModal = false;
      this.keyToDelete = null;
    } catch (error) {
      console.error('Error deleting API key:', error);
      this.error = 'Failed to delete API key';
    } finally {
      this.loading = false;
    }
  }

  async loadUsageLogs(apiKeyId: string) {
    try {
      const endDate = new Date().toISOString();
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days ago
      
      this.usageLogs = await this.apiService.getApiKeyUsage(apiKeyId, startDate, endDate);
    } catch (error) {
      console.error('Error loading usage logs:', error);
      this.usageLogs = [];
    }
  }

  async toggleKeyStatus(key: ApiKey) {
    this.loading = true;
    try {
      await this.apiService.updateApiKey(key.id, { active: !key.active });
      await this.loadApiKeys();
    } catch (error) {
      console.error('Error toggling key status:', error);
      this.error = 'Failed to update key status';
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateKeyModal = false;
    this.showEditKeyModal = false;
    this.showDeleteModal = false;
    this.showUsageModal = false;
    this.editingKey = null;
    this.keyToDelete = null;
    this.viewingUsage = null;
    this.resetKeyForm();
  }

  resetKeyForm() {
    this.keyForm = {
      name: '',
      permissions: ['read'],
      rateLimit: {
        requestsPerHour: 1000
      },
      active: true
    };
  }

  onPermissionChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const permission = target.value;
    const checked = target.checked;
    
    if (checked) {
      if (!this.keyForm.permissions) {
        this.keyForm.permissions = [];
      }
      this.keyForm.permissions.push(permission);
    } else {
      if (this.keyForm.permissions) {
        const index = this.keyForm.permissions.indexOf(permission);
        if (index > -1) {
          this.keyForm.permissions.splice(index, 1);
        }
      }
    }
  }

  onRateLimitChange(value: number) {
    if (!this.keyForm.rateLimit) {
      this.keyForm.rateLimit = { requestsPerHour: 1000 };
    }
    this.keyForm.rateLimit.requestsPerHour = value;
  }

  // Helper methods for display
  getPermissionLabel(permission: string): string {
    const found = this.availablePermissions.find(p => p.value === permission);
    return found ? found.label : permission;
  }

  getSelectedPermissionsLabel(): string {
    if (!this.keyForm.permissions || this.keyForm.permissions.length === 0) {
      return 'Select permissions';
    }
    
    if (this.keyForm.permissions.length === 1) {
      return this.getPermissionLabel(this.keyForm.permissions[0]);
    }
    
    return `${this.keyForm.permissions.length} permissions selected`;
  }

  getStatusClass(active: boolean): string {
    return active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  }

  getResponseCodeClass(code: number): string {
    if (code >= 200 && code < 300) return 'text-green-600';
    if (code >= 300 && code < 400) return 'text-yellow-600';
    if (code >= 400 && code < 500) return 'text-orange-600';
    if (code >= 500) return 'text-red-600';
    return 'text-gray-600';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  }

  formatDuration(milliseconds?: number): string {
    if (!milliseconds) return 'N/A';
    
    if (milliseconds < 1000) {
      return `${milliseconds}ms`;
    } else if (milliseconds < 60000) {
      return `${(milliseconds / 1000).toFixed(2)}s`;
    } else {
      return `${(milliseconds / 60000).toFixed(2)}m`;
    }
  }

  formatBytes(bytes?: number): string {
    if (!bytes) return 'N/A';
    
    if (bytes < 1024) {
      return `${bytes}B`;
    } else if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)}KB`;
    } else {
      return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
    }
  }

  // Usage statistics
  getUsageStats(): any {
    if (!this.usageLogs || this.usageLogs.length === 0) {
      return {
        totalRequests: 0,
        successRate: 0,
        averageResponseTime: 0,
        errorRate: 0,
        topEndpoints: []
      };
    }

    const totalRequests = this.usageLogs.length;
    const successfulRequests = this.usageLogs.filter(log => log.responseCode >= 200 && log.responseCode < 300).length;
    const errorRequests = this.usageLogs.filter(log => log.responseCode >= 400).length;
    
    const averageResponseTime = this.usageLogs.reduce((sum, log) => sum + (log.responseTimeMs || 0), 0) / totalRequests;
    
    const endpointStats = this.usageLogs.reduce((stats, log) => {
      if (!stats[log.endpoint]) {
        stats[log.endpoint] = { count: 0, errors: 0 };
      }
      stats[log.endpoint].count++;
      if (log.responseCode >= 400) {
        stats[log.endpoint].errors++;
      }
      return stats;
    }, {} as any);

    const topEndpoints = Object.entries(endpointStats)
      .sort(([,a]: any, [,b]: any) => b.count - a.count)
      .slice(0, 5)
      .map(([endpoint, stats]: any) => ({ endpoint, ...stats }));

    return {
      totalRequests,
      successRate: totalRequests > 0 ? (successfulRequests / totalRequests) * 100 : 0,
      averageResponseTime,
      errorRate: totalRequests > 0 ? (errorRequests / totalRequests) * 100 : 0,
      topEndpoints
    };
  }

  // API Testing
  testEndpoint(endpoint: any) {
    // This would open a test interface for the endpoint
    console.log('Test endpoint:', endpoint);
  }

  // Code examples
  getCodeExample(language: string, endpoint: any): string {
    switch (language) {
      case 'curl':
        return this.getCurlExample(endpoint);
      case 'javascript':
        return this.getJavaScriptExample(endpoint);
      case 'python':
        return this.getPythonExample(endpoint);
      case 'php':
        return this.getPhpExample(endpoint);
      default:
        return '';
    }
  }

  getCurlExample(endpoint: any): string {
    const baseUrl = 'https://api.guidecraft.com/v1';
    const url = `${baseUrl}${endpoint.path}`;
    
    switch (endpoint.method) {
      case 'GET':
        return `curl -X GET "${url}" \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json"`;
      case 'POST':
        return `curl -X POST "${url}" \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"name": "Example Tour", "description": "API test tour"}'`;
      case 'PUT':
        return `curl -X PUT "${url}" \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"name": "Updated Tour"}'`;
      case 'DELETE':
        return `curl -X DELETE "${url}" \\\n  -H "Authorization: Bearer YOUR_API_KEY"`;
      default:
        return '';
    }
  }

  getJavaScriptExample(endpoint: any): string {
    const baseUrl = 'https://api.guidecraft.com/v1';
    const url = `${baseUrl}${endpoint.path}`;
    
    switch (endpoint.method) {
      case 'GET':
        return `const response = await fetch('${url}', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
  }
});

const data = await response.json();`;
      case 'POST':
        return `const response = await fetch('${url}', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    name: 'Example Tour',
    description: 'API test tour'
  })
});

const data = await response.json();`;
      default:
        return '';
    }
  }

  getPythonExample(endpoint: any): string {
    const baseUrl = 'https://api.guidecraft.com/v1';
    const url = `${baseUrl}${endpoint.path}`;
    
    switch (endpoint.method) {
      case 'GET':
        return `import requests

response = requests.get('${url}', 
  headers={
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
  })

data = response.json()`;
      case 'POST':
        return `import requests

response = requests.post('${url}', 
  headers={
    'Authorization': 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json'
  },
  json={
    'name': 'Example Tour',
    'description': 'API test tour'
  })

data = response.json()`;
      default:
        return '';
    }
  }

  getPhpExample(endpoint: any): string {
    const baseUrl = 'https://api.guidecraft.com/v1';
    const url = `${baseUrl}${endpoint.path}`;
    
    switch (endpoint.method) {
      case 'GET':
        return `<?php
$curl = curl_init();
curl_setopt_array($curl, array(
  CURLOPT_URL => '${url}',
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => array(
    'Authorization: Bearer YOUR_API_KEY',
    'Content-Type: application/json'
  ),
));

$response = curl_exec($curl);
curl_close($curl);
$data = json_decode($response, true);
?>`;
      case 'POST':
        return `<?php
$curl = curl_init();
curl_setopt_array($curl, array(
  CURLOPT_URL => '${url}',
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_POST => true,
  CURLOPT_POSTFIELDS => json_encode(array(
    'name' => 'Example Tour',
    'description' => 'API test tour'
  )),
  CURLOPT_HTTPHEADER => array(
    'Authorization: Bearer YOUR_API_KEY',
    'Content-Type: application/json'
  ),
));

$response = curl_exec($curl);
curl_close($curl);
$data = json_decode($response, true);
?>`;
      default:
        return '';
    }
  }

  // GraphQL examples
  getGraphQLExample(): string {
    return `query GetTours {
  tours {
    id
    name
    description
    isActive
    createdAt
  }
}

mutation CreateTour($input: TourInput!) {
  createTour(input: $input) {
    id
    name
    description
    isActive
  }
}

subscription TourCreated {
  tourCreated {
    id
    name
    description
    createdAt
  }
}`;
  }

  // Export documentation
  exportDocumentation(format: 'json' | 'yaml') {
    if (format === 'json' && this.openApiSpec) {
      const blob = new Blob([JSON.stringify(this.openApiSpec, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'guidecraft-api.json';
      link.click();
      window.URL.revokeObjectURL(url);
    } else if (format === 'yaml' && this.openApiSpec) {
      // Convert JSON to YAML (simplified)
      const yaml = this.jsonToYaml(this.openApiSpec);
      const blob = new Blob([yaml], { type: 'text/yaml' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'guidecraft-api.yaml';
      link.click();
      window.URL.revokeObjectURL(url);
    }
  }

  private jsonToYaml(obj: any, indent = 0): string {
    const spaces = '  '.repeat(indent);
    let yaml = '';
    
    if (typeof obj === 'object' && obj !== null) {
      for (const [key, value] of Object.entries(obj)) {
        yaml += `${spaces}${key}:\n`;
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          yaml += this.jsonToYaml(value, indent + 1);
        } else if (Array.isArray(value)) {
          value.forEach(item => {
            yaml += `${spaces}  - `;
            if (typeof item === 'object') {
              yaml += '\n' + this.jsonToYaml(item, indent + 2);
            } else {
              yaml += `${item}\n`;
            }
          });
        } else {
          yaml += `${spaces}  ${value}\n`;
        }
      }
    }
    
    return yaml;
  }

  // Health check status
  getHealthStatus(): { status: string; class: string } {
    if (!this.apiHealth) {
      return { status: 'Unknown', class: 'bg-gray-100 text-gray-800' };
    }
    
    if (this.apiHealth.status === 'healthy') {
      return { status: 'Healthy', class: 'bg-green-100 text-green-800' };
    } else if (this.apiHealth.status === 'degraded') {
      return { status: 'Degraded', class: 'bg-yellow-100 text-yellow-800' };
    } else {
      return { status: 'Unhealthy', class: 'bg-red-100 text-red-800' };
    }
  }
}
