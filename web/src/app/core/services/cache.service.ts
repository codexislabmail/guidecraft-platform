import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of, throwError } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';

export interface CacheEntry {
  key: string;
  value: any;
  ttl?: number;
  created_at: number;
  access_count: number;
  last_accessed: number;
}

export interface CacheStats {
  total_entries: number;
  cache_size_bytes: number;
  hit_rate: number;
  miss_rate: number;
  eviction_rate: number;
  average_response_time: number;
  cache_type: string;
}

export interface CacheConfiguration {
  cache_type: 'redis' | 'memory' | 'hybrid';
  ttl_seconds: number;
  max_size_mb: number;
  eviction_policy: 'lru' | 'lfu' | 'ttl';
  compression_enabled: boolean;
  serialization_format: 'json' | 'binary';
}

export interface CacheInvalidationRule {
  id: string;
  pattern: string;
  cache_type: string;
  ttl_seconds?: number;
  auto_refresh: boolean;
  created_at: string;
  last_triggered?: string;
}

export interface DistributedCacheNode {
  id: string;
  address: string;
  port: number;
  status: 'active' | 'inactive' | 'maintenance';
  memory_usage_mb: number;
  cpu_usage_percentage: number;
  connections_count: number;
  last_heartbeat: string;
}

@Injectable({
  providedIn: 'root'
})
export class CacheService {
  private readonly apiUrl = '/api/cache';
  private memoryCache = new Map<string, CacheEntry>();
  private cacheStats = new BehaviorSubject<CacheStats | null>(null);
  private cacheConfiguration = new BehaviorSubject<CacheConfiguration | null>(null);

  constructor(
    private http: HttpClient,
    private supabase: SupabaseService
  ) {
    this.initializeMemoryCache();
  }

  // Cache Operations
  get<T>(key: string, useRedis: boolean = true): Observable<T | null> {
    // Try memory cache first
    const memoryEntry = this.memoryCache.get(key);
    if (memoryEntry && !this.isExpired(memoryEntry)) {
      this.updateAccessStats(memoryEntry);
      return of(memoryEntry.value as T);
    }

    if (useRedis) {
      // Try Redis cache
      return this.http.get<T>(`${this.apiUrl}/get/${key}`).pipe(
        map(response => {
          if (response) {
            // Cache in memory for faster access
            this.setMemoryCache(key, response);
          }
          return response;
        }),
        catchError(() => of(null))
      );
    }

    return of(null);
  }

  set<T>(key: string, value: T, ttl?: number, useRedis: boolean = true): Observable<boolean> {
    // Set in memory cache
    this.setMemoryCache(key, value, ttl);

    if (useRedis) {
      return this.http.post<boolean>(`${this.apiUrl}/set`, {
        key,
        value,
        ttl: ttl || this.getDefaultTTL()
      }).pipe(
        catchError(() => of(false))
      );
    }

    return of(true);
  }

  delete(key: string, useRedis: boolean = true): Observable<boolean> {
    // Delete from memory cache
    this.memoryCache.delete(key);

    if (useRedis) {
      return this.http.delete<boolean>(`${this.apiUrl}/delete/${key}`).pipe(
        catchError(() => of(false))
      );
    }

    return of(true);
  }

  clear(pattern?: string, useRedis: boolean = true): Observable<boolean> {
    if (pattern) {
      // Clear matching keys from memory
      const regex = new RegExp(pattern);
      for (const key of this.memoryCache.keys()) {
        if (regex.test(key)) {
          this.memoryCache.delete(key);
        }
      }

      if (useRedis) {
        return this.http.post<boolean>(`${this.apiUrl}/clear`, { pattern }).pipe(
          catchError(() => of(false))
        );
      }
    } else {
      // Clear all
      this.memoryCache.clear();

      if (useRedis) {
        return this.http.delete<boolean>(`${this.apiUrl}/clear`).pipe(
          catchError(() => of(false))
        );
      }
    }

    return of(true);
  }

  exists(key: string, useRedis: boolean = true): Observable<boolean> {
    // Check memory cache first
    const memoryEntry = this.memoryCache.get(key);
    if (memoryEntry && !this.isExpired(memoryEntry)) {
      return of(true);
    }

    if (useRedis) {
      return this.http.get<boolean>(`${this.apiUrl}/exists/${key}`).pipe(
        catchError(() => of(false))
      );
    }

    return of(false);
  }

  // Cache Statistics
  getCacheStats(cacheType?: string): Observable<CacheStats[]> {
    const params: any = {};
    if (cacheType) params.cache_type = cacheType;

    return this.http.get<CacheStats[]>(`${this.apiUrl}/stats`, { params }).pipe(
      tap(stats => {
        if (stats.length > 0) {
          this.cacheStats.next(stats[0]);
        }
      }),
      catchError(this.handleError)
    );
  }

  getCacheStatsStream(): Observable<CacheStats | null> {
    return this.cacheStats.asObservable();
  }

  // Cache Configuration
  getCacheConfiguration(): Observable<CacheConfiguration> {
    return this.http.get<CacheConfiguration>(`${this.apiUrl}/configuration`).pipe(
      tap(config => this.cacheConfiguration.next(config)),
      catchError(this.handleError)
    );
  }

  updateCacheConfiguration(config: Partial<CacheConfiguration>): Observable<CacheConfiguration> {
    return this.http.put<CacheConfiguration>(`${this.apiUrl}/configuration`, config).pipe(
      tap(updatedConfig => this.cacheConfiguration.next(updatedConfig)),
      catchError(this.handleError)
    );
  }

  getCacheConfigurationStream(): Observable<CacheConfiguration | null> {
    return this.cacheConfiguration.asObservable();
  }

  // Cache Invalidation
  getInvalidationRules(): Observable<CacheInvalidationRule[]> {
    return this.http.get<CacheInvalidationRule[]>(`${this.apiUrl}/invalidation-rules`).pipe(
      catchError(this.handleError)
    );
  }

  createInvalidationRule(rule: Partial<CacheInvalidationRule>): Observable<CacheInvalidationRule> {
    return this.http.post<CacheInvalidationRule>(`${this.apiUrl}/invalidation-rules`, rule).pipe(
      catchError(this.handleError)
    );
  }

  triggerInvalidation(ruleId: string): Observable<{ success: boolean; keys_affected: number }> {
    return this.http.post<{ success: boolean; keys_affected: number }>(`${this.apiUrl}/invalidation-rules/${ruleId}/trigger`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Distributed Cache Management
  getCacheNodes(): Observable<DistributedCacheNode[]> {
    return this.http.get<DistributedCacheNode[]>(`${this.apiUrl}/nodes`).pipe(
      catchError(this.handleError)
    );
  }

  addCacheNode(node: Partial<DistributedCacheNode>): Observable<DistributedCacheNode> {
    return this.http.post<DistributedCacheNode>(`${this.apiUrl}/nodes`, node).pipe(
      catchError(this.handleError)
    );
  }

  removeCacheNode(nodeId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/nodes/${nodeId}`).pipe(
      catchError(this.handleError)
    );
  }

  // Cache Warming
  warmCache(keys: string[]): Observable<{ success: boolean; warmed_keys: string[]; failed_keys: string[] }> {
    return this.http.post<{ success: boolean; warmed_keys: string[]; failed_keys: string[] }>(`${this.apiUrl}/warm`, { keys }).pipe(
      catchError(this.handleError)
    );
  }

  warmCacheByPattern(pattern: string): Observable<{ success: boolean; warmed_keys: string[] }> {
    return this.http.post<{ success: boolean; warmed_keys: string[] }>(`${this.apiUrl}/warm/pattern`, { pattern }).pipe(
      catchError(this.handleError)
    );
  }

  // Cache Analytics
  getCacheAnalytics(period?: 'hour' | 'day' | 'week'): Observable<{
    hit_rate_trend: Array<{ timestamp: string; rate: number }>;
    memory_usage_trend: Array<{ timestamp: string; usage_mb: number }>;
    top_keys: Array<{ key: string; access_count: number; size_bytes: number }>;
    eviction_events: Array<{ timestamp: string; key: string; reason: string }>;
  }> {
    const params: any = {};
    if (period) params.period = period;

    return this.http.get<any>(`${this.apiUrl}/analytics`, { params }).pipe(
      catchError(this.handleError)
    );
  }

  // Advanced Cache Operations
  increment(key: string, amount: number = 1, ttl?: number): Observable<number> {
    return this.http.post<number>(`${this.apiUrl}/increment`, { key, amount, ttl }).pipe(
      catchError(this.handleError)
    );
  }

  decrement(key: string, amount: number = 1, ttl?: number): Observable<number> {
    return this.http.post<number>(`${this.apiUrl}/decrement`, { key, amount, ttl }).pipe(
      catchError(this.handleError)
    );
  }

  getMultiple(keys: string[], useRedis: boolean = true): Observable<Record<string, any>> {
    const result: Record<string, any> = {};
    const missingKeys: string[] = [];

    // Check memory cache first
    keys.forEach(key => {
      const memoryEntry = this.memoryCache.get(key);
      if (memoryEntry && !this.isExpired(memoryEntry)) {
        result[key] = memoryEntry.value;
        this.updateAccessStats(memoryEntry);
      } else {
        missingKeys.push(key);
      }
    });

    if (missingKeys.length === 0) {
      return of(result);
    }

    if (useRedis) {
      return this.http.post<Record<string, any>>(`${this.apiUrl}/mget`, { keys: missingKeys }).pipe(
        map(redisResult => {
          Object.assign(result, redisResult);
          
          // Cache missing results in memory
          Object.entries(redisResult).forEach(([key, value]) => {
            if (value) {
              this.setMemoryCache(key, value);
            }
          });
          
          return result;
        }),
        catchError(() => of(result))
      );
    }

    return of(result);
  }

  setMultiple(entries: Record<string, any>, ttl?: number, useRedis: boolean = true): Observable<boolean> {
    // Set in memory cache
    Object.entries(entries).forEach(([key, value]) => {
      this.setMemoryCache(key, value, ttl);
    });

    if (useRedis) {
      return this.http.post<boolean>(`${this.apiUrl}/mset`, { entries, ttl: ttl || this.getDefaultTTL() }).pipe(
        catchError(() => of(false))
      );
    }

    return of(true);
  }

  // Cache Health and Monitoring
  getCacheHealth(): Observable<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    issues: string[];
    recommendations: string[];
    performance_score: number;
  }> {
    return this.http.get<any>(`${this.apiUrl}/health`).pipe(
      catchError(this.handleError)
    );
  }

  optimizeCache(): Observable<{
    optimizations: Array<{
      type: string;
      description: string;
      impact: string;
    }>;
    performance_improvement: number;
  }> {
    return this.http.post<any>(`${this.apiUrl}/optimize`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Memory Cache Management
  private initializeMemoryCache(): void {
    // Set up periodic cleanup
    setInterval(() => {
      this.cleanupMemoryCache();
    }, 60000); // Every minute

    // Load cache configuration
    this.getCacheConfiguration().subscribe();
  }

  private setMemoryCache<T>(key: string, value: T, ttl?: number): void {
    const entry: CacheEntry = {
      key,
      value,
      ttl: ttl || this.getDefaultTTL(),
      created_at: Date.now(),
      access_count: 1,
      last_accessed: Date.now()
    };

    this.memoryCache.set(key, entry);

    // Check memory usage and evict if necessary
    this.checkMemoryUsage();
  }

  private updateAccessStats(entry: CacheEntry): void {
    entry.access_count++;
    entry.last_accessed = Date.now();
  }

  private isExpired(entry: CacheEntry): boolean {
    if (!entry.ttl) return false;
    return Date.now() - entry.created_at > entry.ttl * 1000;
  }

  private cleanupMemoryCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.memoryCache.entries()) {
      if (this.isExpired(entry)) {
        this.memoryCache.delete(key);
      }
    }
  }

  private checkMemoryUsage(): void {
    const config = this.cacheConfiguration.getValue();
    if (!config) return;

    const maxSizeBytes = config.max_size_mb * 1024 * 1024;
    let currentSize = 0;

    // Estimate current memory usage
    for (const entry of this.memoryCache.values()) {
      currentSize += JSON.stringify(entry.value).length * 2; // Rough estimate
    }

    if (currentSize > maxSizeBytes) {
      this.evictLRUEntries();
    }
  }

  private evictLRUEntries(): void {
    const entries = Array.from(this.memoryCache.entries())
      .sort(([, a], [, b]) => a.last_accessed - b.last_accessed);

    // Remove 25% of entries
    const entriesToRemove = Math.ceil(entries.length * 0.25);
    for (let i = 0; i < entriesToRemove; i++) {
      this.memoryCache.delete(entries[i][0]);
    }
  }

  private getDefaultTTL(): number {
    const config = this.cacheConfiguration.getValue();
    return config?.ttl_seconds || 3600; // 1 hour default
  }

  // Utility Methods
  generateKey(prefix: string, identifier: string, version?: string): string {
    const parts = [prefix, identifier];
    if (version) parts.push(version);
    return parts.join(':');
  }

  parseKey(key: string): { prefix: string; identifier: string; version?: string } {
    const parts = key.split(':');
    return {
      prefix: parts[0],
      identifier: parts[1],
      version: parts[2]
    };
  }

  // Cache Busting
  bustCache(key: string): Observable<void> {
    return this.delete(key).pipe(
      switchMap(() => this.warmCache([key]))
    );
  }

  bustCacheByPattern(pattern: string): Observable<void> {
    return this.clear(pattern).pipe(
      switchMap(() => this.warmCacheByPattern(pattern))
    );
  }

  // Cache Prefetching
  prefetchData(keys: string[]): Observable<{ success: boolean; prefetched_keys: string[] }> {
    return this.warmCache(keys).pipe(
      map(result => ({
        success: result.success,
        prefetched_keys: result.warmed_keys
      }))
    );
  }

  // Cache Compression
  compressData(data: any): string {
    // Simple compression simulation
    return JSON.stringify(data);
  }

  decompressData(compressed: string): any {
    // Simple decompression simulation
    return JSON.parse(compressed);
  }

  // Cache Serialization
  serialize<T>(data: T): string {
    return JSON.stringify(data);
  }

  deserialize<T>(serialized: string): T {
    return JSON.parse(serialized) as T;
  }

  // Streams
  getMemoryCacheSize(): number {
    let size = 0;
    for (const entry of this.memoryCache.values()) {
      size += JSON.stringify(entry).length * 2;
    }
    return size;
  }

  getMemoryCacheEntries(): CacheEntry[] {
    return Array.from(this.memoryCache.values());
  }

  private handleError(error: any): Observable<never> {
    console.error('Cache Service Error:', error);
    return throwError(() => error);
  }
}
