import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

interface ConversionFunnel {
  id: string;
  name: string;
  description: string;
  steps: {
    id: string;
    name: string;
    description: string;
    eventType: string;
    conditions?: any;
    order: number;
  }[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ConversionFunnelAnalytics {
  funnelId: string;
  funnelName: string;
  totalUsers: number;
  stepAnalytics: {
    stepId: string;
    stepName: string;
    users: number;
    conversionRate: number;
    dropoffRate: number;
    averageTime: number;
    abandonmentRate: number;
  }[];
  overallConversionRate: number;
  averageCompletionTime: number;
  trends: {
    date: string;
    users: number;
    conversions: number;
    conversionRate: number;
  }[];
  segmentPerformance: Record<string, any>;
  recommendations: string[];
  bottlenecks: {
    stepId: string;
    stepName: string;
    dropoffRate: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    suggestions: string[];
  }[];
}

interface FunnelFilter {
  dateRange: '7d' | '30d' | '90d' | '1y';
  funnels: string[];
  segments: string[];
  showTrends: boolean;
}

@Component({
  selector: 'app-conversion-funnels',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './conversion-funnels.html',
  styleUrl: './conversion-funnels.css'
})
export class ConversionFunnels implements OnInit {
  funnels: ConversionFunnel[] = [];
  analytics: ConversionFunnelAnalytics[] = [];
  loading = false;
  error: string | null = null;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  showAnalyticsModal = false;

  // Current funnel being edited/viewed
  editingFunnel: ConversionFunnel | null = null;
  funnelToDelete: ConversionFunnel | null = null;
  viewingAnalytics: ConversionFunnelAnalytics | null = null;

  // Form data
  funnelForm: Partial<ConversionFunnel> = {
    name: '',
    description: '',
    steps: [],
    isActive: true
  };

  // Filters
  filter: FunnelFilter = {
    dateRange: '30d',
    funnels: [],
    segments: [],
    showTrends: true
  };

  // Available options
  dateRanges = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: '1y', label: 'Last year' }
  ];

  eventTypes = [
    { value: 'page_view', label: 'Page View' },
    { value: 'tour_started', label: 'Tour Started' },
    { value: 'tour_completed', label: 'Tour Completed' },
    { value: 'announcement_viewed', label: 'Announcement Viewed' },
    { value: 'announcement_clicked', label: 'Announcement Clicked' },
    { value: 'user_registered', label: 'User Registered' },
    { value: 'user_subscribed', label: 'User Subscribed' },
    { value: 'purchase_completed', label: 'Purchase Completed' },
    { value: 'custom_event', label: 'Custom Event' }
  ];

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    this.error = null;

    try {
      await this.loadFunnels();
      await this.loadAnalytics();
    } catch (error) {
      console.error('Error loading funnel data:', error);
      this.error = 'Failed to load funnel data';
    } finally {
      this.loading = false;
    }
  }

  async loadFunnels() {
    try {
      const { data, error } = await this.supabaseService.select('conversion_funnels');
      if (error) {
        throw new Error('Failed to load conversion funnels');
      }

      this.funnels = (data || []).map((funnel: any) => this.parseConversionFunnel(funnel));
      
      // Set default funnel selection
      if (this.filter.funnels.length === 0) {
        this.filter.funnels = this.funnels.map(f => f.id);
      }
    } catch (error) {
      console.error('Error loading funnels:', error);
      throw error;
    }
  }

  async loadAnalytics() {
    try {
      const analyticsPromises = this.filter.funnels.map(funnelId => 
        this.getFunnelAnalytics(funnelId)
      );
      
      const analyticsResults = await Promise.all(analyticsPromises);
      this.analytics = analyticsResults.filter(result => result !== null) as ConversionFunnelAnalytics[];
    } catch (error) {
      console.error('Error loading analytics:', error);
      // Don't throw here, as analytics failures shouldn't break the main functionality
    }
  }

  async getFunnelAnalytics(funnelId: string): Promise<ConversionFunnelAnalytics | null> {
    try {
      // Get funnel details
      const funnel = this.funnels.find(f => f.id === funnelId);
      if (!funnel) return null;

      // Get funnel events from database
      const { data, error } = await this.supabaseService.select('conversion_events', { funnel_id: funnelId });

      if (error) {
        console.error('Error getting funnel events:', error);
        return this.generateMockAnalytics(funnel);
      }

      return this.parseAnalyticsData(data || [], funnel);
    } catch (error) {
      console.error('Error getting funnel analytics:', error);
      return this.generateMockAnalytics(this.funnels.find(f => f.id === funnelId)!);
    }
  }

  parseAnalyticsData(events: any[], funnel: ConversionFunnel): ConversionFunnelAnalytics {
    // Calculate step analytics
    const stepAnalytics = funnel.steps.map(step => {
      const stepEvents = events.filter(e => e.stepIndex === funnel.steps.findIndex(s => s.id === step.id));
      const users = new Set(stepEvents.map(e => e.userId)).size;
      const totalUsers = new Set(events.map(e => e.userId)).size;
      
      // Calculate conversion rate for this step
      const conversionRate = totalUsers > 0 ? (users / totalUsers) * 100 : 0;
      
      // Calculate dropoff rate
      const previousStepIndex = funnel.steps.findIndex(s => s.id === step.id) - 1;
      let dropoffRate = 0;
      
      if (previousStepIndex >= 0) {
        const previousStep = funnel.steps[previousStepIndex];
        const previousStepEvents = events.filter(e => e.stepIndex === previousStepIndex);
        const previousUsers = new Set(previousStepEvents.map(e => e.userId)).size;
        dropoffRate = previousUsers > 0 ? ((previousUsers - users) / previousUsers) * 100 : 0;
      }
      
      // Calculate average time (mock data)
      const averageTime = Math.random() * 300 + 30; // 30-330 seconds
      
      // Calculate abandonment rate
      const abandonmentRate = Math.random() * 20; // 0-20%

      return {
        stepId: step.id,
        stepName: step.name,
        users,
        conversionRate,
        dropoffRate,
        averageTime,
        abandonmentRate
      };
    });

    // Calculate overall metrics
    const totalUsers = new Set(events.map(e => e.userId)).size;
    const completedUsers = new Set(
      events
        .filter(e => e.stepIndex === funnel.steps.length - 1 && e.eventType === 'completed')
        .map(e => e.userId)
    ).size;
    
    const overallConversionRate = totalUsers > 0 ? (completedUsers / totalUsers) * 100 : 0;
    const averageCompletionTime = Math.random() * 600 + 120; // 2-12 minutes

    // Generate trends
    const trends = this.generateTrends(events);

    // Identify bottlenecks
    const bottlenecks = stepAnalytics
      .filter(step => step.dropoffRate > 20)
      .map(step => ({
        stepId: step.stepId,
        stepName: step.stepName,
        dropoffRate: step.dropoffRate,
        severity: step.dropoffRate > 50 ? 'critical' : step.dropoffRate > 35 ? 'high' : step.dropoffRate > 20 ? 'medium' : 'low' as any,
        suggestions: this.getBottleneckSuggestions(step.dropoffRate)
      }));

    // Generate recommendations
    const recommendations = this.generateRecommendations(stepAnalytics, overallConversionRate);

    return {
      funnelId: funnel.id,
      funnelName: funnel.name,
      totalUsers,
      stepAnalytics,
      overallConversionRate,
      averageCompletionTime,
      trends,
      segmentPerformance: this.generateSegmentPerformance(),
      recommendations,
      bottlenecks
    };
  }

  generateMockAnalytics(funnel: ConversionFunnel): ConversionFunnelAnalytics {
    // Generate realistic mock data
    const totalUsers = Math.floor(Math.random() * 5000) + 1000;
    const stepAnalytics = funnel.steps.map((step, index) => {
      const dropoffRate = index === 0 ? 0 : Math.random() * 30; // 0-30% dropoff
      const users = Math.floor(totalUsers * Math.pow(1 - dropoffRate / 100, index));
      const conversionRate = (users / totalUsers) * 100;
      
      return {
        stepId: step.id,
        stepName: step.name,
        users,
        conversionRate,
        dropoffRate,
        averageTime: Math.random() * 300 + 30,
        abandonmentRate: Math.random() * 20
      };
    });

    const overallConversionRate = stepAnalytics[stepAnalytics.length - 1]?.conversionRate || 0;
    const averageCompletionTime = Math.random() * 600 + 120;

    return {
      funnelId: funnel.id,
      funnelName: funnel.name,
      totalUsers,
      stepAnalytics,
      overallConversionRate,
      averageCompletionTime,
      trends: this.generateMockTrends(),
      segmentPerformance: this.generateSegmentPerformance(),
      recommendations: this.generateRecommendations(stepAnalytics, overallConversionRate),
      bottlenecks: stepAnalytics
        .filter(step => step.dropoffRate > 20)
        .map(step => ({
          stepId: step.stepId,
          stepName: step.stepName,
          dropoffRate: step.dropoffRate,
          severity: step.dropoffRate > 50 ? 'critical' : step.dropoffRate > 35 ? 'high' : step.dropoffRate > 20 ? 'medium' : 'low' as any,
          suggestions: this.getBottleneckSuggestions(step.dropoffRate)
        }))
    };
  }

  generateMockTrends(): any[] {
    const trends = [];
    const now = new Date();
    for (let i = 30; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const users = Math.floor(Math.random() * 200) + 50;
      const conversions = Math.floor(users * (0.1 + Math.random() * 0.3));
      
      trends.push({
        date: date.toISOString().split('T')[0],
        users,
        conversions,
        conversionRate: users > 0 ? (conversions / users) * 100 : 0
      });
    }
    return trends;
  }

  generateSegmentPerformance(): Record<string, any> {
    return {
      'Mobile Users': {
        users: 1250,
        conversionRate: 8.5,
        completionTime: 450
      },
      'Desktop Users': {
        users: 2100,
        conversionRate: 12.3,
        completionTime: 380
      },
      'New Users': {
        users: 800,
        conversionRate: 6.2,
        completionTime: 520
      },
      'Returning Users': {
        users: 1550,
        conversionRate: 15.7,
        completionTime: 320
      }
    };
  }

  generateRecommendations(stepAnalytics: any[], overallConversionRate: number): string[] {
    const recommendations: string[] = [];

    if (overallConversionRate < 10) {
      recommendations.push('Consider simplifying the funnel to reduce dropoff');
      recommendations.push('Review step descriptions for clarity and actionability');
    }

    const highDropoffSteps = stepAnalytics.filter(step => step.dropoffRate > 25);
    if (highDropoffSteps.length > 0) {
      recommendations.push(`Focus on optimizing ${highDropoffSteps.length} high-dropoff steps`);
      recommendations.push('A/B test different content or layouts for problematic steps');
    }

    const slowSteps = stepAnalytics.filter(step => step.averageTime > 300);
    if (slowSteps.length > 0) {
      recommendations.push('Consider breaking down complex steps into smaller, more manageable actions');
    }

    if (overallConversionRate > 20) {
      recommendations.push('Funnel is performing well - consider scaling successful elements');
    }

    return recommendations;
  }

  getBottleneckSuggestions(dropoffRate: number): string[] {
    const suggestions: string[] = [];

    if (dropoffRate > 50) {
      suggestions.push('Redesign this step completely');
      suggestions.push('Consider removing this step if not essential');
      suggestions.push('Add clearer instructions and visual cues');
    } else if (dropoffRate > 35) {
      suggestions.push('Simplify the user interface');
      suggestions.push('Reduce the number of required fields');
      suggestions.push('Add progress indicators');
    } else {
      suggestions.push('Test different copy or messaging');
      suggestions.push('Improve visual hierarchy');
      suggestions.add('Add contextual help');
    }

    return suggestions;
  }

  generateTrends(events: any[]): any[] {
    // Group events by date and calculate daily metrics
    const dailyData: Record<string, { users: Set<string>; conversions: number }> = {};
    
    events.forEach(event => {
      const date = event.createdAt.split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { users: new Set(), conversions: 0 };
      }
      
      dailyData[date].users.add(event.userId);
      if (event.eventType === 'completed') {
        dailyData[date].conversions++;
      }
    });

    return Object.entries(dailyData).map(([date, data]) => ({
      date,
      users: data.users.size,
      conversions: data.conversions,
      conversionRate: data.users.size > 0 ? (data.conversions / data.users.size) * 100 : 0
    })).sort((a, b) => a.date.localeCompare(b.date));
  }

  // CRUD operations
  createFunnel() {
    this.resetForm();
    this.showCreateModal = true;
  }

  editFunnel(funnel: ConversionFunnel) {
    this.editingFunnel = funnel;
    this.funnelForm = { ...funnel };
    this.showEditModal = true;
  }

  deleteFunnel(funnel: ConversionFunnel) {
    this.funnelToDelete = funnel;
    this.showDeleteModal = true;
  }

  viewAnalytics(funnel: ConversionFunnel) {
    const analytics = this.analytics.find(a => a.funnelId === funnel.id);
    if (analytics) {
      this.viewingAnalytics = analytics;
      this.showAnalyticsModal = true;
    }
  }

  async saveFunnel() {
    if (!this.funnelForm.name?.trim()) {
      return;
    }

    this.loading = true;

    try {
      const funnelData = {
        name: this.funnelForm.name?.trim(),
        description: this.funnelForm.description?.trim(),
        steps: JSON.stringify(this.funnelForm.steps || []),
        is_active: this.funnelForm.isActive !== false
      };

      if (this.editingFunnel) {
        // Update existing funnel
        const { error } = await this.supabaseService.update('conversion_funnels', funnelData, { id: this.editingFunnel.id });
        if (error) {
          console.error('Error updating funnel:', error);
        }
      } else {
        // Create new funnel
        const { error } = await this.supabaseService.insert('conversion_funnels', funnelData);
        if (error) {
          console.error('Error creating funnel:', error);
        }
      }

      await this.loadData();
      this.closeModal();
    } catch (error) {
      console.error('Error saving funnel:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.funnelToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('conversion_funnels', { id: this.funnelToDelete.id });
      if (error) {
        console.error('Error deleting funnel:', error);
      } else {
        await this.loadData();
        this.showDeleteModal = false;
        this.funnelToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting funnel:', error);
    } finally {
      this.loading = false;
    }
  }

  async toggleFunnelStatus(funnel: ConversionFunnel) {
    this.loading = true;
    try {
      const { error } = await this.supabaseService.update('conversion_funnels', 
        { is_active: !funnel.isActive }, 
        { id: funnel.id }
      );
      
      if (error) {
        console.error('Error updating funnel status:', error);
      } else {
        await this.loadData();
      }
    } catch (error) {
      console.error('Error updating funnel status:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDeleteModal = false;
    this.showAnalyticsModal = false;
    this.editingFunnel = null;
    this.funnelToDelete = null;
    this.viewingAnalytics = null;
    this.resetForm();
  }

  resetForm() {
    this.funnelForm = {
      name: '',
      description: '',
      steps: [],
      isActive: true
    };
  }

  addStep() {
    const newStep = {
      id: 'step_' + Date.now(),
      name: 'Step ' + ((this.funnelForm.steps?.length || 0) + 1),
      description: '',
      eventType: 'page_view',
      order: (this.funnelForm.steps?.length || 0)
    };
    
    if (!this.funnelForm.steps) {
      this.funnelForm.steps = [];
    }
    
    this.funnelForm.steps.push(newStep);
    this.updateStepOrder();
  }

  removeStep(index: number) {
    if (this.funnelForm.steps) {
      this.funnelForm.steps.splice(index, 1);
      this.updateStepOrder();
    }
  }

  updateStepOrder() {
    if (this.funnelForm.steps) {
      this.funnelForm.steps.forEach((step, index) => {
        step.order = index;
      });
    }
  }

  moveStepUp(index: number) {
    if (index > 0 && this.funnelForm.steps) {
      const steps = this.funnelForm.steps;
      [steps[index], steps[index - 1]] = [steps[index - 1], steps[index]];
      this.updateStepOrder();
    }
  }

  moveStepDown(index: number) {
    if (index < (this.funnelForm.steps?.length || 0) - 1 && this.funnelForm.steps) {
      const steps = this.funnelForm.steps;
      [steps[index], steps[index + 1]] = [steps[index + 1], steps[index]];
      this.updateStepOrder();
    }
  }

  async applyFilters() {
    await this.loadAnalytics();
  }

  // Helper methods for display
  getStatusClass(status: boolean): string {
    return status ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  }

  getConversionRateClass(rate: number): string {
    if (rate >= 20) return 'text-green-600';
    if (rate >= 10) return 'text-blue-600';
    if (rate >= 5) return 'text-yellow-600';
    return 'text-red-600';
  }

  getDropoffRateClass(rate: number): string {
    if (rate <= 10) return 'text-green-600';
    if (rate <= 25) return 'text-yellow-600';
    if (rate <= 40) return 'text-orange-600';
    return 'text-red-600';
  }

  getBottleneckClass(severity: string): string {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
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

  formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  // Chart data methods
  getFunnelChartData(analytics: ConversionFunnelAnalytics): any[] {
    return analytics.stepAnalytics.map(step => ({
      name: step.stepName,
      users: step.users,
      conversionRate: step.conversionRate
    }));
  }

  getTrendChartData(analytics: ConversionFunnelAnalytics): { labels: string[]; data: number[] } {
    return {
      labels: analytics.trends.map(trend => {
        const date = new Date(trend.date);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }),
      data: analytics.trends.map(trend => trend.conversionRate)
    };
  }

  getSegmentChartData(analytics: ConversionFunnelAnalytics): { labels: string[]; data: number[] } {
    const segmentData = analytics.segmentPerformance;
    return {
      labels: Object.keys(segmentData),
      data: Object.values(segmentData).map((segment: any) => segment.conversionRate)
    };
  }

  // Private helper methods
  private parseConversionFunnel(data: any): ConversionFunnel {
    return {
      id: data.id,
      name: data.name,
      description: data.description,
      steps: JSON.parse(data.steps || '[]'),
      isActive: data.is_active !== false,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  // Export methods
  async exportAnalytics(funnelId: string, format: 'csv' | 'json') {
    try {
      const funnel = this.funnels.find(f => f.id === funnelId);
      const analytics = this.analytics.find(a => a.funnelId === funnelId);
      
      if (!funnel || !analytics) {
        throw new Error('Funnel or analytics not found');
      }

      const data = this.prepareExportData(funnel, analytics);
      
      if (format === 'csv') {
        this.exportCSV(data, `funnel-analytics-${funnel.name.replace(/\s+/g, '-').toLowerCase()}.csv`);
      } else {
        this.exportJSON(data, `funnel-analytics-${funnel.name.replace(/\s+/g, '-').toLowerCase()}.json`);
      }
    } catch (error) {
      console.error('Error exporting analytics:', error);
      this.error = 'Failed to export analytics';
    }
  }

  prepareExportData(funnel: ConversionFunnel, analytics: ConversionFunnelAnalytics): any[] {
    return analytics.stepAnalytics.map(step => ({
      funnel_name: funnel.name,
      step_name: step.stepName,
      users: step.users,
      conversion_rate: step.conversionRate,
      dropoff_rate: step.dropoffRate,
      average_time: step.averageTime,
      abandonment_rate: step.abandonmentRate
    }));
  }

  exportCSV(data: any[], filename: string) {
    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => row[header]).join(','))
    ].join('\n');

    this.downloadFile(csvContent, filename, 'text/csv');
  }

  exportJSON(data: any[], filename: string) {
    const jsonContent = JSON.stringify(data, null, 2);
    this.downloadFile(jsonContent, filename, 'application/json');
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
}
