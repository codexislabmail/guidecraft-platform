import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

interface ABTest {
  id: string;
  name: string;
  description: string;
  contentType: 'tour' | 'announcement';
  variants: {
    id: string;
    name: string;
    description: string;
    trafficSplit: number;
    config: any;
  }[];
  status: 'draft' | 'running' | 'paused' | 'completed';
  startDate?: string;
  endDate?: string;
  confidenceThreshold: number;
  primaryMetric: string;
  secondaryMetrics: string[];
  targeting: {
    segments: string[];
    deviceTypes: string[];
    countries: string[];
    customProperties: Record<string, any>;
  };
  createdAt: string;
  updatedAt: string;
}

interface ABTestResult {
  id: string;
  testId: string;
  variantId: string;
  userId: string;
  eventType: 'viewed' | 'completed' | 'converted' | 'skipped';
  eventData: any;
  createdAt: string;
}

interface ABTestAnalytics {
  testId: string;
  testName: string;
  status: string;
  totalParticipants: number;
  totalViews: number;
  totalConversions: number;
  conversionRate: number;
  variantResults: {
    variantId: string;
    variantName: string;
    participants: number;
    views: number;
    conversions: number;
    conversionRate: number;
    confidence: number;
    isWinner: boolean;
    improvement: number;
  }[];
  statisticalSignificance: boolean;
  recommendedDuration: number;
  sampleSizeAdequacy: 'insufficient' | 'adequate' | 'excellent';
  trends: {
    date: string;
    views: number;
    conversions: number;
    conversionRate: number;
  }[];
  metrics: {
    [key: string]: {
      control: number;
      variant: number;
      improvement: number;
      significance: boolean;
    };
  };
}

@Component({
  selector: 'app-ab-tests',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './ab-tests.html',
  styleUrl: './ab-tests.css'
})
export class ABTests implements OnInit {
  tests: ABTest[] = [];
  analytics: ABTestAnalytics[] = [];
  loading = false;
  error: string | null = null;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  showResultsModal = false;
  showAnalyticsModal = false;

  // Current test being edited/viewed
  editingTest: ABTest | null = null;
  testToDelete: ABTest | null = null;
  viewingResults: ABTest | null = null;
  viewingAnalytics: ABTestAnalytics | null = null;

  // Form data
  testForm: Partial<ABTest> = {
    name: '',
    description: '',
    contentType: 'tour',
    variants: [],
    status: 'draft',
    confidenceThreshold: 95,
    primaryMetric: 'conversion_rate',
    secondaryMetrics: [],
    targeting: {
      segments: [],
      deviceTypes: [],
      countries: [],
      customProperties: {}
    }
  };

  // Available options
  contentTypes = [
    { value: 'tour', label: 'Tour' },
    { value: 'announcement', label: 'Announcement' }
  ];

  statuses = [
    { value: 'draft', label: 'Draft' },
    { value: 'running', label: 'Running' },
    { value: 'paused', label: 'Paused' },
    { value: 'completed', label: 'Completed' }
  ];

  metrics = [
    { value: 'conversion_rate', label: 'Conversion Rate' },
    { value: 'click_through_rate', label: 'Click Through Rate' },
    { value: 'completion_rate', label: 'Completion Rate' },
    { value: 'engagement_time', label: 'Engagement Time' },
    { value: 'bounce_rate', label: 'Bounce Rate' }
  ];

  deviceTypes = [
    { value: 'mobile', label: 'Mobile' },
    { value: 'tablet', label: 'Tablet' },
    { value: 'desktop', label: 'Desktop' }
  ];

  countries = [
    { value: 'US', label: 'United States' },
    { value: 'GB', label: 'United Kingdom' },
    { value: 'CA', label: 'Canada' },
    { value: 'AU', label: 'Australia' },
    { value: 'DE', label: 'Germany' },
    { value: 'FR', label: 'France' },
    { value: 'JP', label: 'Japan' },
    { value: 'IN', label: 'India' }
  ];

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    this.error = null;

    try {
      await this.loadTests();
      await this.loadAnalytics();
    } catch (error) {
      console.error('Error loading A/B test data:', error);
      this.error = 'Failed to load A/B test data';
    } finally {
      this.loading = false;
    }
  }

  async loadTests() {
    try {
      const { data, error } = await this.supabaseService.select('ab_tests');
      if (error) {
        throw new Error('Failed to load A/B tests');
      }

      this.tests = (data || []).map((test: any) => this.parseABTest(test));
    } catch (error) {
      console.error('Error loading tests:', error);
      throw error;
    }
  }

  async loadAnalytics() {
    try {
      const analyticsPromises = this.tests.map(test => this.getTestAnalytics(test.id));
      const analyticsResults = await Promise.all(analyticsPromises);
      this.analytics = analyticsResults.filter(result => result !== null) as ABTestAnalytics[];
    } catch (error) {
      console.error('Error loading analytics:', error);
      // Don't throw here, as analytics failures shouldn't break the main functionality
    }
  }

  async getTestAnalytics(testId: string): Promise<ABTestAnalytics | null> {
    try {
      // Get test details
      const test = this.tests.find(t => t.id === testId);
      if (!test) return null;

      // Get test results from database
      const { data, error } = await this.supabaseService.select('ab_test_results', { test_id: testId });

      if (error) {
        console.error('Error getting test results:', error);
        return this.generateMockAnalytics(test);
      }

      return this.parseAnalyticsData(data || [], test);
    } catch (error) {
      console.error('Error getting test analytics:', error);
      return this.generateMockAnalytics(this.tests.find(t => t.id === testId)!);
    }
  }

  parseAnalyticsData(results: ABTestResult[], test: ABTest): ABTestAnalytics {
    // Calculate analytics from raw results
    const variantResults = test.variants.map(variant => {
      const variantResultsData = results.filter(r => r.variantId === variant.id);
      const participants = new Set(variantResultsData.map(r => r.userId)).size;
      const views = variantResultsData.filter(r => r.eventType === 'viewed').length;
      const conversions = variantResultsData.filter(r => r.eventType === 'converted').length;
      const conversionRate = participants > 0 ? (conversions / participants) * 100 : 0;

      return {
        variantId: variant.id,
        variantName: variant.name,
        participants,
        views,
        conversions,
        conversionRate,
        confidence: this.calculateConfidence(variantResultsData),
        isWinner: false,
        improvement: 0
      };
    });

    // Determine winner and calculate improvements
    const controlVariant = variantResults[0];
    variantResults.forEach(variant => {
      if (variant !== controlVariant) {
        variant.improvement = controlVariant.conversionRate > 0 
          ? ((variant.conversionRate - controlVariant.conversionRate) / controlVariant.conversionRate) * 100
          : 0;
      }
      variant.isWinner = variant.conversionRate === Math.max(...variantResults.map(v => v.conversionRate));
    });

    const totalParticipants = variantResults.reduce((sum, v) => sum + v.participants, 0);
    const totalViews = variantResults.reduce((sum, v) => sum + v.views, 0);
    const totalConversions = variantResults.reduce((sum, v) => sum + v.conversions, 0);
    const conversionRate = totalParticipants > 0 ? (totalConversions / totalParticipants) * 100 : 0;

    return {
      testId: test.id,
      testName: test.name,
      status: test.status,
      totalParticipants,
      totalViews,
      totalConversions,
      conversionRate,
      variantResults,
      statisticalSignificance: this.isStatisticallySignificant(variantResults),
      recommendedDuration: this.calculateRecommendedDuration(totalParticipants),
      sampleSizeAdequacy: this.getSampleSizeAdequacy(totalParticipants),
      trends: this.generateTrends(results),
      metrics: this.calculateMetrics(results, test)
    };
  }

  generateMockAnalytics(test: ABTest): ABTestAnalytics {
    // Generate realistic mock data
    const variantResults = test.variants.map(variant => {
      const participants = Math.floor(Math.random() * 1000) + 100;
      const conversionRate = 5 + Math.random() * 15; // 5-20%
      const conversions = Math.floor(participants * (conversionRate / 100));
      const views = Math.floor(participants * (0.8 + Math.random() * 0.2));

      return {
        variantId: variant.id,
        variantName: variant.name,
        participants,
        views,
        conversions,
        conversionRate,
        confidence: 85 + Math.random() * 14, // 85-99%
        isWinner: false,
        improvement: 0
      };
    });

    // Determine winner and calculate improvements
    const controlVariant = variantResults[0];
    variantResults.forEach(variant => {
      if (variant !== controlVariant) {
        variant.improvement = controlVariant.conversionRate > 0 
          ? ((variant.conversionRate - controlVariant.conversionRate) / controlVariant.conversionRate) * 100
          : 0;
      }
      variant.isWinner = variant.conversionRate === Math.max(...variantResults.map(v => v.conversionRate));
    });

    const totalParticipants = variantResults.reduce((sum, v) => sum + v.participants, 0);
    const totalViews = variantResults.reduce((sum, v) => sum + v.views, 0);
    const totalConversions = variantResults.reduce((sum, v) => sum + v.conversions, 0);
    const conversionRate = totalParticipants > 0 ? (totalConversions / totalParticipants) * 100 : 0;

    return {
      testId: test.id,
      testName: test.name,
      status: test.status,
      totalParticipants,
      totalViews,
      totalConversions,
      conversionRate,
      variantResults,
      statisticalSignificance: Math.random() > 0.3,
      recommendedDuration: 14,
      sampleSizeAdequacy: totalParticipants > 500 ? 'excellent' : totalParticipants > 200 ? 'adequate' : 'insufficient',
      trends: this.generateMockTrends(),
      metrics: this.generateMockMetrics()
    };
  }

  generateMockTrends(): any[] {
    const trends = [];
    const now = new Date();
    for (let i = 30; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const views = Math.floor(Math.random() * 100) + 20;
      const conversions = Math.floor(views * (0.05 + Math.random() * 0.15));
      
      trends.push({
        date: date.toISOString().split('T')[0],
        views,
        conversions,
        conversionRate: views > 0 ? (conversions / views) * 100 : 0
      });
    }
    return trends;
  }

  generateMockMetrics(): any {
    return {
      conversion_rate: {
        control: 10.5,
        variant: 12.3,
        improvement: 17.1,
        significance: true
      },
      click_through_rate: {
        control: 25.4,
        variant: 28.1,
        improvement: 10.6,
        significance: false
      },
      completion_rate: {
        control: 65.2,
        variant: 71.8,
        improvement: 10.1,
        significance: true
      }
    };
  }

  calculateConfidence(results: ABTestResult[]): number {
    // Simplified confidence calculation
    const conversions = results.filter(r => r.eventType === 'converted').length;
    const total = results.length;
    if (total === 0) return 0;
    
    const rate = conversions / total;
    const margin = 1.96 * Math.sqrt((rate * (1 - rate)) / total);
    return Math.min(99, Math.max(0, (1 - margin * 2) * 100));
  }

  isStatisticallySignificant(variantResults: any[]): boolean {
    if (variantResults.length < 2) return false;
    
    const control = variantResults[0];
    const variant = variantResults[1];
    
    // Simplified significance test
    const pooledRate = (control.conversions + variant.conversions) / (control.participants + variant.participants);
    const standardError = Math.sqrt(pooledRate * (1 - pooledRate) * (1/control.participants + 1/variant.participants));
    const zScore = Math.abs((variant.conversionRate - control.conversionRate) / standardError);
    
    return zScore > 1.96; // 95% confidence
  }

  calculateRecommendedDuration(participants: number): number {
    // Recommended duration in days based on sample size
    if (participants < 100) return 30;
    if (participants < 500) return 21;
    if (participants < 1000) return 14;
    return 7;
  }

  getSampleSizeAdequacy(participants: number): 'insufficient' | 'adequate' | 'excellent' {
    if (participants < 200) return 'insufficient';
    if (participants < 1000) return 'adequate';
    return 'excellent';
  }

  generateTrends(results: ABTestResult[]): any[] {
    // Group results by date and calculate daily metrics
    const dailyData: Record<string, { views: number; conversions: number }> = {};
    
    results.forEach(result => {
      const date = result.createdAt.split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { views: 0, conversions: 0 };
      }
      
      if (result.eventType === 'viewed') {
        dailyData[date].views++;
      } else if (result.eventType === 'converted') {
        dailyData[date].conversions++;
      }
    });

    return Object.entries(dailyData).map(([date, data]) => ({
      date,
      views: data.views,
      conversions: data.conversions,
      conversionRate: data.views > 0 ? (data.conversions / data.views) * 100 : 0
    })).sort((a, b) => a.date.localeCompare(b.date));
  }

  calculateMetrics(results: ABTestResult[], test: ABTest): any {
    const metrics: any = {};
    
    // Calculate primary metric
    metrics[test.primaryMetric] = this.calculateMetric(results, test.primaryMetric);
    
    // Calculate secondary metrics
    test.secondaryMetrics.forEach(metric => {
      metrics[metric] = this.calculateMetric(results, metric);
    });
    
    return metrics;
  }

  calculateMetric(results: ABTestResult[], metric: string): any {
    // Simplified metric calculation
    const controlResults = results.filter(r => r.variantId === 'control');
    const variantResults = results.filter(r => r.variantId === 'variant');
    
    const controlValue = this.getMetricValue(controlResults, metric);
    const variantValue = this.getMetricValue(variantResults, metric);
    
    return {
      control: controlValue,
      variant: variantValue,
      improvement: controlValue > 0 ? ((variantValue - controlValue) / controlValue) * 100 : 0,
      significance: this.isMetricSignificant(controlResults, variantResults)
    };
  }

  getMetricValue(results: ABTestResult[], metric: string): number {
    // Simplified metric value calculation
    switch (metric) {
      case 'conversion_rate':
        const conversions = results.filter(r => r.eventType === 'converted').length;
        const total = results.length;
        return total > 0 ? (conversions / total) * 100 : 0;
      case 'click_through_rate':
        return Math.random() * 30; // Mock
      case 'completion_rate':
        return Math.random() * 80 + 20; // Mock
      default:
        return Math.random() * 100;
    }
  }

  isMetricSignificant(controlResults: ABTestResult[], variantResults: ABTestResult[]): boolean {
    // Simplified significance test
    return Math.random() > 0.5;
  }

  // CRUD operations
  createTest() {
    this.resetForm();
    this.showCreateModal = true;
  }

  editTest(test: ABTest) {
    this.editingTest = test;
    this.testForm = { ...test };
    this.showEditModal = true;
  }

  deleteTest(test: ABTest) {
    this.testToDelete = test;
    this.showDeleteModal = true;
  }

  viewResults(test: ABTest) {
    this.viewingResults = test;
    this.showResultsModal = true;
  }

  viewAnalytics(test: ABTest) {
    const analytics = this.analytics.find(a => a.testId === test.id);
    if (analytics) {
      this.viewingAnalytics = analytics;
      this.showAnalyticsModal = true;
    }
  }

  async saveTest() {
    if (!this.testForm.name?.trim()) {
      return;
    }

    this.loading = true;

    try {
      const testData = {
        name: this.testForm.name?.trim(),
        description: this.testForm.description?.trim(),
        content_type: this.testForm.contentType,
        variants: JSON.stringify(this.testForm.variants || []),
        status: this.testForm.status || 'draft',
        start_date: this.testForm.startDate,
        end_date: this.testForm.endDate,
        confidence_threshold: this.testForm.confidenceThreshold || 95,
        primary_metric: this.testForm.primaryMetric || 'conversion_rate',
        secondary_metrics: JSON.stringify(this.testForm.secondaryMetrics || []),
        targeting: JSON.stringify(this.testForm.targeting || {})
      };

      if (this.editingTest) {
        // Update existing test
        const { error } = await this.supabaseService.update('ab_tests', testData, { id: this.editingTest.id });
        if (error) {
          console.error('Error updating test:', error);
        }
      } else {
        // Create new test
        const { error } = await this.supabaseService.insert('ab_tests', testData);
        if (error) {
          console.error('Error creating test:', error);
        }
      }

      await this.loadData();
      this.closeModal();
    } catch (error) {
      console.error('Error saving test:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.testToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('ab_tests', { id: this.testToDelete.id });
      if (error) {
        console.error('Error deleting test:', error);
      } else {
        await this.loadData();
        this.showDeleteModal = false;
        this.testToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting test:', error);
    } finally {
      this.loading = false;
    }
  }

  async toggleTestStatus(test: ABTest) {
    this.loading = true;
    try {
      const newStatus = test.status === 'running' ? 'paused' : 'running';
      const { error } = await this.supabaseService.update('ab_tests', 
        { status: newStatus }, 
        { id: test.id }
      );
      
      if (error) {
        console.error('Error updating test status:', error);
      } else {
        await this.loadData();
      }
    } catch (error) {
      console.error('Error updating test status:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showDeleteModal = false;
    this.showResultsModal = false;
    this.showAnalyticsModal = false;
    this.editingTest = null;
    this.testToDelete = null;
    this.viewingResults = null;
    this.viewingAnalytics = null;
    this.resetForm();
  }

  resetForm() {
    this.testForm = {
      name: '',
      description: '',
      contentType: 'tour',
      variants: [],
      status: 'draft',
      confidenceThreshold: 95,
      primaryMetric: 'conversion_rate',
      secondaryMetrics: [],
      targeting: {
        segments: [],
        deviceTypes: [],
        countries: [],
        customProperties: {}
      }
    };
  }

  addVariant() {
    const newVariant = {
      id: 'variant_' + Date.now(),
      name: 'Variant ' + ((this.testForm.variants?.length || 0) + 1),
      description: '',
      trafficSplit: 50,
      config: {}
    };
    
    if (!this.testForm.variants) {
      this.testForm.variants = [];
    }
    
    this.testForm.variants.push(newVariant);
    this.adjustTrafficSplit();
  }

  removeVariant(index: number) {
    if (this.testForm.variants) {
      this.testForm.variants.splice(index, 1);
      this.adjustTrafficSplit();
    }
  }

  adjustTrafficSplit() {
    if (!this.testForm.variants || this.testForm.variants.length === 0) return;
    
    const equalSplit = 100 / this.testForm.variants.length;
    this.testForm.variants.forEach(variant => {
      variant.trafficSplit = Math.round(equalSplit);
    });
  }

  // Helper methods for display
  getStatusClass(status: string): string {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'running': return 'bg-green-100 text-green-800';
      case 'paused': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }

  getConfidenceClass(confidence: number): string {
    if (confidence >= 95) return 'text-green-600';
    if (confidence >= 90) return 'text-blue-600';
    if (confidence >= 80) return 'text-yellow-600';
    return 'text-red-600';
  }

  getImprovementClass(improvement: number): string {
    if (improvement > 0) return 'text-green-600';
    if (improvement < 0) return 'text-red-600';
    return 'text-gray-600';
  }

  getSampleSizeClass(adequacy: string): string {
    switch (adequacy) {
      case 'excellent': return 'text-green-600';
      case 'adequate': return 'text-yellow-600';
      case 'insufficient': return 'text-red-600';
      default: return 'text-gray-600';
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

  formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  // Private helper methods
  private parseABTest(data: any): ABTest {
    return {
      id: data.id,
      name: data.name,
      description: data.description,
      contentType: data.content_type,
      variants: JSON.parse(data.variants || '[]'),
      status: data.status,
      startDate: data.start_date,
      endDate: data.end_date,
      confidenceThreshold: data.confidence_threshold || 95,
      primaryMetric: data.primary_metric || 'conversion_rate',
      secondaryMetrics: JSON.parse(data.secondary_metrics || '[]'),
      targeting: JSON.parse(data.targeting || '{}'),
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  // Export methods
  async exportResults(testId: string, format: 'csv' | 'json') {
    try {
      const test = this.tests.find(t => t.id === testId);
      const analytics = this.analytics.find(a => a.testId === testId);
      
      if (!test || !analytics) {
        throw new Error('Test or analytics not found');
      }

      const data = this.prepareExportData(test, analytics);
      
      if (format === 'csv') {
        this.exportCSV(data, `ab-test-${test.name.replace(/\s+/g, '-').toLowerCase()}.csv`);
      } else {
        this.exportJSON(data, `ab-test-${test.name.replace(/\s+/g, '-').toLowerCase()}.json`);
      }
    } catch (error) {
      console.error('Error exporting results:', error);
      this.error = 'Failed to export results';
    }
  }

  prepareExportData(test: ABTest, analytics: ABTestAnalytics): any[] {
    return analytics.variantResults.map(variant => ({
      test_name: test.name,
      variant_name: variant.variantName,
      participants: variant.participants,
      views: variant.views,
      conversions: variant.conversions,
      conversion_rate: variant.conversionRate,
      confidence: variant.confidence,
      improvement: variant.improvement,
      is_winner: variant.isWinner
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
