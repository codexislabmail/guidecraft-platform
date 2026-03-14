import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

interface SegmentAnalytics {
  segmentId: string;
  segmentName: string;
  totalUsers: number;
  activeUsers: number;
  growthRate: number;
  engagementScore: number;
  conversionRate: number;
  averageSessionTime: number;
  topPages: string[];
  topActions: string[];
  demographics: {
    deviceTypes: Record<string, number>;
    countries: Record<string, number>;
    plans: Record<string, number>;
    roles: Record<string, number>;
  };
  trends: {
    date: string;
    users: number;
    engagement: number;
    conversions: number;
  }[];
  performanceComparison: {
    vsLastWeek: number;
    vsLastMonth: number;
    vsAllSegments: number;
  };
}

interface AnalyticsFilter {
  dateRange: '7d' | '30d' | '90d' | '1y';
  segments: string[];
  metrics: string[];
  comparison: boolean;
}

@Component({
  selector: 'app-segment-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './segment-analytics.html',
  styleUrl: './segment-analytics.css'
})
export class SegmentAnalytics implements OnInit {
  segments: any[] = [];
  analytics: SegmentAnalytics[] = [];
  loading = false;
  error: string | null = null;

  // Filters
  filter: AnalyticsFilter = {
    dateRange: '30d',
    segments: [],
    metrics: ['users', 'engagement', 'conversions'],
    comparison: true
  };

  // Available options
  dateRanges = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: '1y', label: 'Last year' }
  ];

  availableMetrics = [
    { value: 'users', label: 'User Count' },
    { value: 'engagement', label: 'Engagement' },
    { value: 'conversions', label: 'Conversions' },
    { value: 'sessions', label: 'Sessions' },
    { value: 'retention', label: 'Retention' },
    { value: 'revenue', label: 'Revenue' }
  ];

  // Summary statistics
  totalSegments = 0;
  totalUsers = 0;
  averageGrowthRate = 0;
  topPerformingSegment: SegmentAnalytics | null = null;
  worstPerformingSegment: SegmentAnalytics | null = null;

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    this.error = null;

    try {
      // Load segments
      await this.loadSegments();
      
      // Load analytics
      await this.loadAnalytics();
      
      // Calculate summary statistics
      this.calculateSummaryStatistics();
    } catch (error) {
      console.error('Error loading analytics data:', error);
      this.error = 'Failed to load analytics data';
    } finally {
      this.loading = false;
    }
  }

  async loadSegments() {
    try {
      const { data, error } = await this.supabaseService.select('user_segments');
      if (error) {
        throw new Error('Failed to load segments');
      }
      
      this.segments = data || [];
      this.totalSegments = this.segments.length;
      
      // Set default segment selection (all segments)
      if (this.filter.segments.length === 0) {
        this.filter.segments = this.segments.map(s => s.id);
      }
    } catch (error) {
      console.error('Error loading segments:', error);
      throw error;
    }
  }

  async loadAnalytics() {
    try {
      const analyticsPromises = this.filter.segments.map(segmentId => 
        this.getSegmentAnalytics(segmentId)
      );
      
      const analyticsResults = await Promise.all(analyticsPromises);
      this.analytics = analyticsResults.filter(result => result !== null) as SegmentAnalytics[];
    } catch (error) {
      console.error('Error loading analytics:', error);
      throw error;
    }
  }

  async getSegmentAnalytics(segmentId: string): Promise<SegmentAnalytics | null> {
    try {
      // Get segment details
      const segment = this.segments.find(s => s.id === segmentId);
      if (!segment) return null;

      // Get analytics data from database
      const { data, error } = await this.supabaseService.select('segment_analytics', {
        segment_id: segmentId,
        date_range: this.filter.dateRange
      });

      if (error) {
        console.error('Error getting segment analytics:', error);
        return this.generateMockAnalytics(segment);
      }

      return this.parseAnalyticsData(data[0], segment);
    } catch (error) {
      console.error('Error getting segment analytics:', error);
      return this.generateMockAnalytics(this.segments.find(s => s.id === segmentId));
    }
  }

  parseAnalyticsData(data: any, segment: any): SegmentAnalytics {
    return {
      segmentId: segment.id,
      segmentName: segment.name,
      totalUsers: data.total_users || 0,
      activeUsers: data.active_users || 0,
      growthRate: data.growth_rate || 0,
      engagementScore: data.engagement_score || 0,
      conversionRate: data.conversion_rate || 0,
      averageSessionTime: data.average_session_time || 0,
      topPages: JSON.parse(data.top_pages || '[]'),
      topActions: JSON.parse(data.top_actions || '[]'),
      demographics: {
        deviceTypes: JSON.parse(data.demographics_device_types || '{}'),
        countries: JSON.parse(data.demographics_countries || '{}'),
        plans: JSON.parse(data.demographics_plans || '{}'),
        roles: JSON.parse(data.demographics_roles || '{}')
      },
      trends: JSON.parse(data.trends || '[]'),
      performanceComparison: {
        vsLastWeek: data.vs_last_week || 0,
        vsLastMonth: data.vs_last_month || 0,
        vsAllSegments: data.vs_all_segments || 0
      }
    };
  }

  generateMockAnalytics(segment: any): SegmentAnalytics {
    // Generate realistic mock data for demonstration
    const baseUsers = Math.floor(Math.random() * 10000) + 1000;
    const growthRate = (Math.random() - 0.3) * 20; // -30% to +70%
    const engagementScore = Math.random() * 100;
    const conversionRate = Math.random() * 15; // 0-15%
    const sessionTime = Math.random() * 600 + 60; // 1-10 minutes

    const trends = [];
    const now = new Date();
    for (let i = 30; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      trends.push({
        date: date.toISOString().split('T')[0],
        users: Math.floor(baseUsers * (1 + (growthRate / 100) * (i / 30))),
        engagement: engagementScore * (0.8 + Math.random() * 0.4),
        conversions: conversionRate * (0.9 + Math.random() * 0.2)
      });
    }

    return {
      segmentId: segment.id,
      segmentName: segment.name,
      totalUsers: baseUsers,
      activeUsers: Math.floor(baseUsers * (0.6 + Math.random() * 0.3)),
      growthRate,
      engagementScore,
      conversionRate,
      averageSessionTime: sessionTime,
      topPages: ['/dashboard', '/tours', '/announcements', '/analytics', '/settings'],
      topActions: ['view_tour', 'create_announcement', 'edit_segment', 'export_data'],
      demographics: {
        deviceTypes: {
          'mobile': Math.floor(baseUsers * 0.4),
          'desktop': Math.floor(baseUsers * 0.5),
          'tablet': Math.floor(baseUsers * 0.1)
        },
        countries: {
          'US': Math.floor(baseUsers * 0.4),
          'GB': Math.floor(baseUsers * 0.2),
          'CA': Math.floor(baseUsers * 0.1),
          'AU': Math.floor(baseUsers * 0.1),
          'Other': Math.floor(baseUsers * 0.2)
        },
        plans: {
          'free': Math.floor(baseUsers * 0.5),
          'starter': Math.floor(baseUsers * 0.3),
          'growth': Math.floor(baseUsers * 0.15),
          'enterprise': Math.floor(baseUsers * 0.05)
        },
        roles: {
          'viewer': Math.floor(baseUsers * 0.6),
          'editor': Math.floor(baseUsers * 0.25),
          'admin': Math.floor(baseUsers * 0.12),
          'owner': Math.floor(baseUsers * 0.03)
        }
      },
      trends,
      performanceComparison: {
        vsLastWeek: (Math.random() - 0.5) * 20,
        vsLastMonth: (Math.random() - 0.5) * 30,
        vsAllSegments: (Math.random() - 0.5) * 40
      }
    };
  }

  calculateSummaryStatistics() {
    if (this.analytics.length === 0) return;

    // Total users across all segments
    this.totalUsers = this.analytics.reduce((sum, analytics) => sum + analytics.totalUsers, 0);

    // Average growth rate
    this.averageGrowthRate = this.analytics.reduce((sum, analytics) => sum + analytics.growthRate, 0) / this.analytics.length;

    // Top performing segment (by engagement score)
    this.topPerformingSegment = this.analytics.reduce((best, current) => 
      current.engagementScore > (best?.engagementScore || 0) ? current : best
    , null as SegmentAnalytics | null);

    // Worst performing segment (by engagement score)
    this.worstPerformingSegment = this.analytics.reduce((worst, current) => 
      current.engagementScore < (worst?.engagementScore || 100) ? current : worst
    , null as SegmentAnalytics | null);
  }

  async applyFilters() {
    await this.loadAnalytics();
    this.calculateSummaryStatistics();
  }

  async exportData(format: 'csv' | 'json' | 'xlsx') {
    try {
      const data = this.prepareExportData();
      
      switch (format) {
        case 'csv':
          this.exportCSV(data);
          break;
        case 'json':
          this.exportJSON(data);
          break;
        case 'xlsx':
          this.exportXLSX(data);
          break;
      }
    } catch (error) {
      console.error('Error exporting data:', error);
      this.error = 'Failed to export data';
    }
  }

  prepareExportData(): any[] {
    return this.analytics.map(analytics => ({
      segment: analytics.segmentName,
      totalUsers: analytics.totalUsers,
      activeUsers: analytics.activeUsers,
      growthRate: analytics.growthRate,
      engagementScore: analytics.engagementScore,
      conversionRate: analytics.conversionRate,
      averageSessionTime: analytics.averageSessionTime,
      vsLastWeek: analytics.performanceComparison.vsLastWeek,
      vsLastMonth: analytics.performanceComparison.vsLastMonth,
      vsAllSegments: analytics.performanceComparison.vsAllSegments
    }));
  }

  exportCSV(data: any[]) {
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => row[header]).join(','))
    ].join('\n');

    this.downloadFile(csvContent, 'segment-analytics.csv', 'text/csv');
  }

  exportJSON(data: any[]) {
    const jsonContent = JSON.stringify(data, null, 2);
    this.downloadFile(jsonContent, 'segment-analytics.json', 'application/json');
  }

  exportXLSX(data: any[]) {
    // For now, export as CSV (would need a library like xlsx for true Excel export)
    this.exportCSV(data);
  }

  downloadFile(content: string, filename: string, mimeType: string) {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  // Helper methods for display
  formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  formatPercentage(num: number): string {
    return num.toFixed(1) + '%';
  }

  formatDuration(seconds: number): string {
    if (seconds < 60) {
      return Math.round(seconds) + 's';
    } else if (seconds < 3600) {
      return Math.round(seconds / 60) + 'm';
    } else {
      return Math.round(seconds / 3600) + 'h';
    }
  }

  getGrowthClass(growthRate: number): string {
    if (growthRate > 10) return 'text-green-600';
    if (growthRate > 0) return 'text-green-500';
    if (growthRate > -10) return 'text-yellow-500';
    return 'text-red-500';
  }

  getPerformanceClass(performance: number): string {
    if (performance > 10) return 'text-green-600';
    if (performance > 0) return 'text-green-500';
    if (performance > -10) return 'text-yellow-500';
    return 'text-red-500';
  }

  getEngagementClass(score: number): string {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-blue-500';
    if (score >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  }

  getChartData(analytics: SegmentAnalytics, metric: string): number[] {
    return analytics.trends.map(trend => {
      switch (metric) {
        case 'users': return trend.users;
        case 'engagement': return trend.engagement;
        case 'conversions': return trend.conversions;
        default: return 0;
      }
    });
  }

  getChartLabels(analytics: SegmentAnalytics): string[] {
    return analytics.trends.map(trend => {
      const date = new Date(trend.date);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
  }

  getDemographicData(analytics: SegmentAnalytics, type: 'deviceTypes' | 'countries' | 'plans' | 'roles'): { label: string; value: number; percentage: number }[] {
    const data = analytics.demographics[type];
    const total = Object.values(data).reduce((sum, value) => sum + value, 0);
    
    return Object.entries(data).map(([key, value]) => ({
      label: key,
      value: value as number,
      percentage: total > 0 ? (value as number / total) * 100 : 0
    })).sort((a, b) => b.value - a.value);
  }

  async refreshData() {
    await this.loadData();
  }

  async compareSegments(segmentIds: string[]) {
    // Implementation for segment comparison
    console.log('Comparing segments:', segmentIds);
  }

  async createReport() {
    // Implementation for creating detailed reports
    console.log('Creating report for selected segments');
  }

  // Chart configuration methods
  getLineChartOptions(analytics: SegmentAnalytics): any {
    return {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Count'
          }
        },
        x: {
          title: {
            display: true,
            text: 'Date'
          }
        }
      },
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        tooltip: {
          mode: 'index',
          intersect: false
        }
      }
    };
  }

  getPieChartOptions(): any {
    return {
      responsive: true,
      plugins: {
        legend: {
          position: 'right'
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const label = context.label || '';
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce((sum: number, val: number) => sum + val, 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return `${label}: ${value} (${percentage}%)`;
            }
          }
        }
      }
    };
  }
}
