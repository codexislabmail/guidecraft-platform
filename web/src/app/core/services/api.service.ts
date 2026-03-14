import { Injectable } from '@angular/core';
import { SupabaseService } from '../services/supabase.service';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

export interface ApiKey {
  id: string;
  name: string;
  keyHash: string;
  permissions: string[];
  rateLimit: {
    requestsPerHour: number;
  };
  lastUsedAt?: string;
  expiresAt?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiUsageLog {
  id: string;
  apiKeyId: string;
  endpoint: string;
  method: string;
  responseCode: number;
  responseTimeMs?: number;
  requestSize?: number;
  responseSize?: number;
  userAgent?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface GraphQLSchema {
  id: string;
  version: string;
  schema: string;
  isActive: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = '/api/v1';
  private graphqlUrl = '/graphql';

  constructor(
    private supabaseService: SupabaseService,
    private http: HttpClient
  ) {}

  // API Key Management
  async getApiKeys(): Promise<ApiKey[]> {
    try {
      const { data, error } = await this.supabaseService.select('api_keys');
      if (error) throw error;
      
      return (data || []).map(this.parseApiKey);
    } catch (error) {
      console.error('Error fetching API keys:', error);
      return [];
    }
  }

  async createApiKey(name: string, permissions: string[], rateLimit?: { requestsPerHour: number }): Promise<ApiKey> {
    try {
      const apiKey = this.generateApiKey();
      const keyHash = this.hashApiKey(apiKey);
      
      const keyData = {
        name,
        key_hash: keyHash,
        permissions: permissions || [],
        rate_limit: rateLimit || { requests_per_hour: 1000 },
        active: true
      };

      const { data, error } = await this.supabaseService.insert('api_keys', keyData);
      if (error) throw error;
      
      const createdKey = this.parseApiKey((data as any)[0]);
      
      // Return the actual API key (only time it's shown)
      return {
        ...createdKey,
        keyHash: apiKey // Return actual key for display
      };
    } catch (error) {
      console.error('Error creating API key:', error);
      throw error;
    }
  }

  async updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey> {
    try {
      const updateData: any = {
        name: updates.name,
        permissions: updates.permissions,
        rate_limit: updates.rateLimit,
        active: updates.active,
        expires_at: updates.expiresAt
      };

      if (updates.expiresAt) {
        updateData.expires_at = updates.expiresAt;
      }

      const { data, error } = await this.supabaseService.update('api_keys', updateData, { id });
      if (error) throw error;
      
      return this.parseApiKey((data as any)[0]);
    } catch (error) {
      console.error('Error updating API key:', error);
      throw error;
    }
  }

  async deleteApiKey(id: string): Promise<void> {
    try {
      const { error } = await this.supabaseService.delete('api_keys', { id });
      if (error) throw error;
    } catch (error) {
      console.error('Error deleting API key:', error);
      throw error;
    }
  }

  async getApiKeyUsage(apiKeyId: string, startDate?: string, endDate?: string): Promise<ApiUsageLog[]> {
    try {
      let query = 'api_usage_logs';
      const filters: any = { api_key_id: apiKeyId };
      
      if (startDate) {
        filters.created_at = `gte.${startDate}`;
      }
      if (endDate) {
        filters.created_at = `lte.${endDate}`;
      }

      const { data, error } = await this.supabaseService.select(query, filters);
      if (error) throw error;
      
      return (data || []).map(this.parseApiUsageLog);
    } catch (error) {
      console.error('Error fetching API usage:', error);
      return [];
    }
  }

  // GraphQL Schema Management
  async getGraphQLSchemas(): Promise<GraphQLSchema[]> {
    try {
      const { data, error } = await this.supabaseService.select('graphql_schemas');
      if (error) throw error;
      
      return (data || []).map(this.parseGraphQLSchema);
    } catch (error) {
      console.error('Error fetching GraphQL schemas:', error);
      return [];
    }
  }

  async createGraphQLSchema(version: string, schema: string): Promise<GraphQLSchema> {
    try {
      const schemaData = {
        version,
        schema,
        is_active: false
      };

      const { data, error } = await this.supabaseService.insert('graphql_schemas', schemaData);
      if (error) throw error;
      
      return this.parseGraphQLSchema((data as any)[0]);
    } catch (error) {
      console.error('Error creating GraphQL schema:', error);
      throw error;
    }
  }

  async activateGraphQLSchema(id: string): Promise<void> {
    try {
      // First deactivate all schemas
      await this.supabaseService.update('graphql_schemas', { is_active: false }, {});
      
      // Then activate the selected schema
      const { error } = await this.supabaseService.update('graphql_schemas', { is_active: true }, { id });
      if (error) throw error;
    } catch (error) {
      console.error('Error activating GraphQL schema:', error);
      throw error;
    }
  }

  // REST API Methods
  getTours(apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', '/tours', apiKey);
  }

  getTour(id: string, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', `/tours/${id}`, apiKey);
  }

  createTour(tour: any, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('POST', '/tours', apiKey, tour);
  }

  updateTour(id: string, tour: any, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('PUT', `/tours/${id}`, apiKey, tour);
  }

  deleteTour(id: string, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('DELETE', `/tours/${id}`, apiKey);
  }

  getAnnouncements(apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', '/announcements', apiKey);
  }

  getAnnouncement(id: string, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', `/announcements/${id}`, apiKey);
  }

  createAnnouncement(announcement: any, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('POST', '/announcements', apiKey, announcement);
  }

  updateAnnouncement(id: string, announcement: any, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('PUT', `/announcements/${id}`, apiKey, announcement);
  }

  deleteAnnouncement(id: string, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('DELETE', `/announcements/${id}`, apiKey);
  }

  getSegments(apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', '/segments', apiKey);
  }

  getSegment(id: string, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', `/segments/${id}`, apiKey);
  }

  createSegment(segment: any, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('POST', '/segments', apiKey, segment);
  }

  updateSegment(id: string, segment: any, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('PUT', `/segments/${id}`, apiKey, segment);
  }

  deleteSegment(id: string, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('DELETE', `/segments/${id}`, apiKey);
  }

  getWebhooks(apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', '/webhooks', apiKey);
  }

  createWebhook(webhook: any, apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('POST', '/webhooks', apiKey, webhook);
  }

  getIntegrations(apiKey: string): Observable<any> {
    return this.makeAuthenticatedRequest('GET', '/integrations', apiKey);
  }

  getAnalytics(apiKey: string, params?: any): Observable<any> {
    const queryString = params ? `?${new URLSearchParams(params).toString()}` : '';
    return this.makeAuthenticatedRequest('GET', `/analytics${queryString}`, apiKey);
  }

  // GraphQL Methods
  queryGraphQL(query: string, variables?: any, apiKey?: string): Observable<any> {
    const headers = this.getAuthHeaders(apiKey);
    headers.set('Content-Type', 'application/json');

    return this.http.post(this.graphqlUrl, {
      query,
      variables
    }, { headers }).pipe(
      map(response => response),
      catchError(error => this.handleApiError(error))
    );
  }

  // API Documentation
  getApiDocumentation(): Observable<any> {
    return this.http.get(`${this.baseUrl}/docs`).pipe(
      map(response => response),
      catchError(error => this.handleApiError(error))
    );
  }

  getOpenApiSpec(): Observable<any> {
    return this.http.get(`${this.baseUrl}/openapi.json`).pipe(
      map(response => response),
      catchError(error => this.handleApiError(error))
    );
  }

  getGraphQLSchema(): Observable<any> {
    return this.http.get(`${this.graphqlUrl}/schema`).pipe(
      map(response => response),
      catchError(error => this.handleApiError(error))
    );
  }

  // Private helper methods
  private makeAuthenticatedRequest(method: string, endpoint: string, apiKey: string, body?: any): Observable<any> {
    const headers = this.getAuthHeaders(apiKey);
    const url = `${this.baseUrl}${endpoint}`;
    
    const options = {
      headers,
      body
    };

    switch (method) {
      case 'GET':
        return this.http.get(url, { headers }).pipe(
          map(response => response),
          catchError(error => this.handleApiError(error))
        );
      case 'POST':
        return this.http.post(url, body, { headers }).pipe(
          map(response => response),
          catchError(error => this.handleApiError(error))
        );
      case 'PUT':
        return this.http.put(url, body, { headers }).pipe(
          map(response => response),
          catchError(error => this.handleApiError(error))
        );
      case 'DELETE':
        return this.http.delete(url, { headers }).pipe(
          map(response => response),
          catchError(error => this.handleApiError(error))
        );
      default:
        return throwError('Unsupported HTTP method');
    }
  }

  private getAuthHeaders(apiKey?: string): HttpHeaders {
    if (apiKey) {
      return new HttpHeaders({
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      });
    }
    
    return new HttpHeaders({
      'Content-Type': 'application/json'
    });
  }

  private handleApiError(error: any): Observable<never> {
    console.error('API Error:', error);
    
    if (error.status === 401) {
      return throwError('Unauthorized: Invalid API key');
    } else if (error.status === 403) {
      return throwError('Forbidden: Insufficient permissions');
    } else if (error.status === 429) {
      return throwError('Rate limit exceeded');
    } else if (error.status >= 500) {
      return throwError('Server error: Please try again later');
    } else {
      return throwError(error.error?.message || 'An error occurred');
    }
  }

  private parseApiKey(data: any): ApiKey {
    return {
      id: data.id,
      name: data.name,
      keyHash: data.key_hash,
      permissions: data.permissions,
      rateLimit: data.rate_limit,
      lastUsedAt: data.last_used_at,
      expiresAt: data.expires_at,
      active: data.active,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  private parseApiUsageLog(data: any): ApiUsageLog {
    return {
      id: data.id,
      apiKeyId: data.api_key_id,
      endpoint: data.endpoint,
      method: data.method,
      responseCode: data.response_code,
      responseTimeMs: data.response_time_ms,
      requestSize: data.request_size,
      responseSize: data.response_size,
      userAgent: data.user_agent,
      ipAddress: data.ip_address,
      createdAt: data.created_at
    };
  }

  private parseGraphQLSchema(data: any): GraphQLSchema {
    return {
      id: data.id,
      version: data.version,
      schema: data.schema,
      isActive: data.is_active,
      createdAt: data.created_at
    };
  }

  private generateApiKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `gc_${result}`;
  }

  private hashApiKey(apiKey: string): string {
    // Simple hash function (in production, use proper crypto)
    let hash = 0;
    for (let i = 0; i < apiKey.length; i++) {
      const char = apiKey.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString();
  }

  // Rate limiting
  async checkRateLimit(apiKeyId: string): Promise<boolean> {
    try {
      // Get current hour usage
      const now = new Date();
      const hourStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0, 0);
      
      const usage = await this.getApiKeyUsage(apiKeyId, hourStart.toISOString());
      
      // Get API key to check rate limit
      const apiKeys = await this.getApiKeys();
      const apiKey = apiKeys.find(k => k.id === apiKeyId);
      
      if (!apiKey) return false;
      
      return usage.length < apiKey.rateLimit.requestsPerHour;
    } catch (error) {
      console.error('Error checking rate limit:', error);
      return false;
    }
  }

  // API Usage Statistics
  async getApiUsageStats(apiKeyId?: string, startDate?: string, endDate?: string): Promise<any> {
    try {
      let usage: ApiUsageLog[] = [];
      
      if (apiKeyId) {
        usage = await this.getApiKeyUsage(apiKeyId, startDate, endDate);
      } else {
        // Get usage for all keys (admin only)
        const apiKeys = await this.getApiKeys();
        const usagePromises = apiKeys.map(key => this.getApiKeyUsage(key.id, startDate, endDate));
        const usageArrays = await Promise.all(usagePromises);
        usage = usageArrays.flat();
      }

      const totalRequests = usage.length;
      const successfulRequests = usage.filter(u => u.responseCode >= 200 && u.responseCode < 300).length;
      const errorRequests = usage.filter(u => u.responseCode >= 400).length;
      
      const averageResponseTime = usage.reduce((sum, u) => sum + (u.responseTimeMs || 0), 0) / usage.length;
      
      const endpointStats = usage.reduce((stats, u) => {
        if (!stats[u.endpoint]) {
          stats[u.endpoint] = { count: 0, errors: 0, avgTime: 0 };
        }
        stats[u.endpoint].count++;
        if (u.responseCode >= 400) {
          stats[u.endpoint].errors++;
        }
        return stats;
      }, {} as any);

      const hourlyStats = usage.reduce((stats, u) => {
        const hour = new Date(u.createdAt).getHours();
        if (!stats[hour]) {
          stats[hour] = 0;
        }
        stats[hour]++;
        return stats;
      }, {} as any);

      return {
        totalRequests,
        successfulRequests,
        errorRequests,
        successRate: totalRequests > 0 ? (successfulRequests / totalRequests) * 100 : 0,
        averageResponseTime,
        endpointStats,
        hourlyStats,
        topEndpoints: Object.entries(endpointStats)
          .sort(([,a]: any, [,b]: any) => b.count - a.count)
          .slice(0, 10)
          .map(([endpoint, stats]: any) => ({ endpoint, ...stats }))
      };
    } catch (error) {
      console.error('Error getting API usage stats:', error);
      return null;
    }
  }

  // API Key Validation
  async validateApiKey(apiKey: string): Promise<ApiKey | null> {
    try {
      const keyHash = this.hashApiKey(apiKey);
      const apiKeys = await this.getApiKeys();
      const foundKey = apiKeys.find(k => k.keyHash === keyHash && k.active);
      
      if (!foundKey) return null;
      
      // Check if key is expired
      if (foundKey.expiresAt && new Date(foundKey.expiresAt) < new Date()) {
        return null;
      }
      
      // Update last used time
      await this.updateApiKey(foundKey.id, { lastUsedAt: new Date().toISOString() });
      
      return foundKey;
    } catch (error) {
      console.error('Error validating API key:', error);
      return null;
    }
  }

  // Permission checking
  hasPermission(apiKey: ApiKey, permission: string): boolean {
    return apiKey.permissions.includes(permission) || apiKey.permissions.includes('*');
  }

  // API Health Check
  getApiHealth(): Observable<any> {
    return this.http.get(`${this.baseUrl}/health`).pipe(
      map(response => response),
      catchError(error => this.handleApiError(error))
    );
  }

  // API Metrics
  getApiMetrics(): Observable<any> {
    return this.http.get(`${this.baseUrl}/metrics`).pipe(
      map(response => response),
      catchError(error => this.handleApiError(error))
    );
  }
}
