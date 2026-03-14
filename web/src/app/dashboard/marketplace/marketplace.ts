import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

export interface MarketplaceTemplate {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  name: string;
  description: string;
  category: string;
  type: 'tour' | 'announcement' | 'integration' | 'webhook';
  templateData: any;
  previewData: any;
  tags: string[];
  downloadCount: number;
  rating: number;
  ratingCount: number;
  price: number;
  isPublic: boolean;
  isFeatured: boolean;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateReview {
  id: string;
  templateId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  rating: number;
  review: string;
  helpfulCount: number;
  createdAt: string;
  isHelpful?: boolean;
}

export interface TemplateDownload {
  templateId: string;
  downloadType: 'free' | 'paid' | 'trial';
  pricePaid: number;
  downloadedAt: string;
}

@Component({
  selector: 'app-marketplace',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, NgFor],
  templateUrl: './marketplace.html',
  styleUrl: './marketplace.css'
})
export class MarketplaceComponent implements OnInit {
  templates: MarketplaceTemplate[] = [];
  featuredTemplates: MarketplaceTemplate[] = [];
  userDownloads: TemplateDownload[] = [];
  userReviews: TemplateReview[] = [];
  loading = false;
  error: string | null = null;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showPreviewModal = false;
  showReviewModal = false;
  showDeleteModal = false;

  // Current items being edited/viewed
  editingTemplate: MarketplaceTemplate | null = null;
  previewingTemplate: MarketplaceTemplate | null = null;
  reviewingTemplate: MarketplaceTemplate | null = null;
  templateToDelete: MarketplaceTemplate | null = null;

  // Form data
  templateForm: Partial<MarketplaceTemplate> = {
    name: '',
    description: '',
    category: '',
    type: 'tour',
    templateData: {},
    previewData: {},
    tags: [],
    price: 0,
    isPublic: true
  };

  reviewForm: Partial<TemplateReview> = {
    rating: 5,
    review: ''
  };

  // Filters and search
  searchQuery = '';
  selectedCategory = '';
  selectedType = '';
  selectedTags: string[] = [];
  sortBy = 'newest';
  priceRange = { min: 0, max: 100 };
  showFreeOnly = false;

  // Available options
  categories = [
    { value: 'onboarding', label: 'Onboarding' },
    { value: 'product-tour', label: 'Product Tour' },
    { value: 'feature-announcement', label: 'Feature Announcement' },
    { value: 'user-engagement', label: 'User Engagement' },
    { value: 'sales-marketing', label: 'Sales & Marketing' },
    { value: 'customer-support', label: 'Customer Support' },
    { value: 'education', label: 'Education' },
    { value: 'integration', label: 'Integration' },
    { value: 'webhook', label: 'Webhook' }
  ];

  types = [
    { value: 'tour', label: 'Tour Template' },
    { value: 'announcement', label: 'Announcement Template' },
    { value: 'integration', label: 'Integration Template' },
    { value: 'webhook', label: 'Webhook Template' }
  ];

  tags = [
    'beginner-friendly', 'advanced', 'mobile-optimized', 'desktop-only',
    'interactive', 'video-based', 'text-only', 'gamified', 'minimal',
    'comprehensive', 'quick-start', 'enterprise', 'startup', 'free-trial'
  ];

  sortOptions = [
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' },
    { value: 'popular', label: 'Most Popular' },
    { value: 'rating', label: 'Highest Rated' },
    { value: 'downloads', label: 'Most Downloaded' },
    { value: 'price-low', label: 'Price: Low to High' },
    { value: 'price-high', label: 'Price: High to Low' }
  ];

  // Statistics
  stats = {
    totalTemplates: 0,
    totalDownloads: 0,
    totalRevenue: 0,
    averageRating: 0,
    topCategories: [] as { name: string; count: number }[]
  };

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadData();
  }

  async loadData() {
    this.loading = true;
    this.error = null;

    try {
      await Promise.all([
        this.loadTemplates(),
        this.loadFeaturedTemplates(),
        this.loadUserDownloads(),
        this.loadUserReviews(),
        this.loadStats()
      ]);
    } catch (error) {
      console.error('Error loading marketplace data:', error);
      this.error = 'Failed to load marketplace data';
    } finally {
      this.loading = false;
    }
  }

  async loadTemplates() {
    try {
      const { data, error } = await this.supabaseService.select('marketplace_templates', {
        is_public: true,
        status: 'approved'
      });
      
      if (error) throw error;
      
      this.templates = (data || []).map(this.parseTemplate);
    } catch (error) {
      console.error('Error loading templates:', error);
      throw error;
    }
  }

  async loadFeaturedTemplates() {
    try {
      const { data, error } = await this.supabaseService.select('marketplace_templates', {
        is_public: true,
        status: 'approved',
        is_featured: true
      });
      
      if (error) throw error;
      
      this.featuredTemplates = (data || []).map(this.parseTemplate);
    } catch (error) {
      console.error('Error loading featured templates:', error);
      throw error;
    }
  }

  async loadUserDownloads() {
    try {
      const { data, error } = await this.supabaseService.select('template_downloads');
      if (error) throw error;
      
      this.userDownloads = (data || []).map(this.parseDownload);
    } catch (error) {
      console.error('Error loading user downloads:', error);
      this.userDownloads = [];
    }
  }

  async loadUserReviews() {
    try {
      const { data, error } = await this.supabaseService.select('template_reviews');
      if (error) throw error;
      
      this.userReviews = (data || []).map(this.parseReview);
    } catch (error) {
      console.error('Error loading user reviews:', error);
      this.userReviews = [];
    }
  }

  async loadStats() {
    try {
      const { data: templates } = await this.supabaseService.select('marketplace_templates', {
        is_public: true,
        status: 'approved'
      });
      
      const { data: downloads } = await this.supabaseService.select('template_downloads');
      
      const templateList = templates || [];
      const downloadList = downloads || [];
      
      this.stats.totalTemplates = templateList.length;
      this.stats.totalDownloads = downloadList.length;
      this.stats.totalRevenue = downloadList.reduce((sum, d: any) => sum + (d.price_paid || 0), 0);
      
      if (templateList.length > 0) {
        this.stats.averageRating = templateList.reduce((sum, t: any) => sum + (t.rating || 0), 0) / templateList.length;
      }
      
      // Calculate top categories
      const categoryCounts = templateList.reduce((counts, t: any) => {
        counts[t.category] = (counts[t.category] || 0) + 1;
        return counts;
      }, {} as any);
      
      this.stats.topCategories = Object.entries(categoryCounts)
        .map(([name, count]) => ({ name, count: count as number }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }

  // Template Management
  createTemplate() {
    this.resetTemplateForm();
    this.editingTemplate = null;
    this.showCreateModal = true;
  }

  editTemplate(template: MarketplaceTemplate) {
    this.editingTemplate = template;
    this.templateForm = { ...template };
    this.showEditModal = true;
  }

  previewTemplate(template: MarketplaceTemplate) {
    this.previewingTemplate = template;
    this.showPreviewModal = true;
  }

  reviewTemplate(template: MarketplaceTemplate) {
    this.reviewingTemplate = template;
    this.reviewForm = {
      rating: 5,
      review: ''
    };
    this.showReviewModal = true;
  }

  deleteTemplate(template: MarketplaceTemplate) {
    this.templateToDelete = template;
    this.showDeleteModal = true;
  }

  async saveTemplate() {
    if (!this.templateForm.name?.trim() || !this.templateForm.category?.trim()) {
      return;
    }

    this.loading = true;

    try {
      const templateData = {
        name: this.templateForm.name?.trim(),
        description: this.templateForm.description?.trim(),
        category: this.templateForm.category,
        type: this.templateForm.type || 'tour',
        template_data: this.templateForm.templateData || {},
        preview_data: this.templateForm.previewData || {},
        tags: this.templateForm.tags || [],
        price: this.templateForm.price || 0,
        is_public: this.templateForm.isPublic !== false
      };

      if (this.editingTemplate) {
        const { error } = await this.supabaseService.update('marketplace_templates', templateData, { 
          id: this.editingTemplate.id 
        });
        if (error) throw error;
      } else {
        const { error } = await this.supabaseService.insert('marketplace_templates', templateData);
        if (error) throw error;
      }

      await this.loadData();
      this.closeModal();
    } catch (error) {
      console.error('Error saving template:', error);
      this.error = 'Failed to save template';
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.templateToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('marketplace_templates', { 
        id: this.templateToDelete.id 
      });
      if (error) throw error;

      await this.loadData();
      this.showDeleteModal = false;
      this.templateToDelete = null;
    } catch (error) {
      console.error('Error deleting template:', error);
      this.error = 'Failed to delete template';
    } finally {
      this.loading = false;
    }
  }

  // Template Actions
  async downloadTemplate(template: MarketplaceTemplate) {
    try {
      const downloadType = template.price > 0 ? 'paid' : 'free';
      const pricePaid = template.price;

      // Record download
      const { error } = await this.supabaseService.insert('template_downloads', {
        template_id: template.id,
        download_type: downloadType,
        price_paid: pricePaid,
        downloaded_at: new Date().toISOString()
      });

      if (error) throw error;

      // Update download count
      const { error: updateError } = await this.supabaseService.rpc('increment_download_count', {
        template_id: template.id
      });

      if (updateError) console.error('Error updating download count:', updateError);

      // In a real implementation, this would trigger a download
      this.downloadTemplateFile(template);
      
      await this.loadUserDownloads();
      await this.loadTemplates();
    } catch (error) {
      console.error('Error downloading template:', error);
      this.error = 'Failed to download template';
    }
  }

  private downloadTemplateFile(template: MarketplaceTemplate) {
    // Create a JSON file with the template data
    const templateData = {
      name: template.name,
      description: template.description,
      category: template.category,
      type: template.type,
      data: template.templateData,
      downloadedFrom: 'GuideCraft Marketplace',
      downloadedAt: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(templateData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${template.name.replace(/\s+/g, '-').toLowerCase()}-template.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  async saveReview() {
    if (!this.reviewingTemplate || !this.reviewForm.rating) {
      return;
    }

    this.loading = true;

    try {
      const reviewData = {
        template_id: this.reviewingTemplate.id,
        rating: this.reviewForm.rating,
        review: this.reviewForm.review?.trim()
      };

      const { error } = await this.supabaseService.insert('template_reviews', reviewData);
      if (error) throw error;

      await this.loadUserReviews();
      await this.loadTemplates();
      this.closeModal();
    } catch (error) {
      console.error('Error saving review:', error);
      this.error = 'Failed to save review';
    } finally {
      this.loading = false;
    }
  }

  async markReviewHelpful(reviewId: string) {
    try {
      const { error } = await this.supabaseService.rpc('increment_helpful_count', {
        review_id: reviewId
      });

      if (error) throw error;

      await this.loadUserReviews();
    } catch (error) {
      console.error('Error marking review helpful:', error);
    }
  }

  // Search and Filter
  async applyFilters() {
    this.loading = true;

    try {
      let query = 'marketplace_templates';
      const filters: any = {
        is_public: true,
        status: 'approved'
      };

      if (this.selectedCategory) {
        filters.category = this.selectedCategory;
      }

      if (this.selectedType) {
        filters.type = this.selectedType;
      }

      if (this.searchQuery) {
        // In a real implementation, this would use full-text search
        filters.name = `ilike.%${this.searchQuery}%`;
      }

      const { data, error } = await this.supabaseService.select(query, filters);
      if (error) throw error;

      let filteredTemplates = (data || []).map(this.parseTemplate);

      // Apply client-side filters
      if (this.selectedTags.length > 0) {
        filteredTemplates = filteredTemplates.filter(template =>
          this.selectedTags.some(tag => template.tags.includes(tag))
        );
      }

      if (this.showFreeOnly) {
        filteredTemplates = filteredTemplates.filter(template => template.price === 0);
      }

      if (this.priceRange.min > 0 || this.priceRange.max < 100) {
        filteredTemplates = filteredTemplates.filter(template =>
          template.price >= this.priceRange.min && template.price <= this.priceRange.max
        );
      }

      // Apply sorting
      filteredTemplates = this.sortTemplates(filteredTemplates, this.sortBy);

      this.templates = filteredTemplates;
    } catch (error) {
      console.error('Error applying filters:', error);
      this.error = 'Failed to apply filters';
    } finally {
      this.loading = false;
    }
  }

  private sortTemplates(templates: MarketplaceTemplate[], sortBy: string): MarketplaceTemplate[] {
    const sorted = [...templates];

    switch (sortBy) {
      case 'newest':
        return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case 'oldest':
        return sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case 'popular':
        return sorted.sort((a, b) => b.downloadCount - a.downloadCount);
      case 'rating':
        return sorted.sort((a, b) => b.rating - a.rating);
      case 'downloads':
        return sorted.sort((a, b) => b.downloadCount - a.downloadCount);
      case 'price-low':
        return sorted.sort((a, b) => a.price - b.price);
      case 'price-high':
        return sorted.sort((a, b) => b.price - a.price);
      default:
        return sorted;
    }
  }

  clearFilters() {
    this.searchQuery = '';
    this.selectedCategory = '';
    this.selectedType = '';
    this.selectedTags = [];
    this.sortBy = 'newest';
    this.priceRange = { min: 0, max: 100 };
    this.showFreeOnly = false;
    this.applyFilters();
  }

  toggleTag(tag: string) {
    const index = this.selectedTags.indexOf(tag);
    if (index > -1) {
      this.selectedTags.splice(index, 1);
    } else {
      this.selectedTags.push(tag);
    }
  }

  // Helper methods
  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showPreviewModal = false;
    this.showReviewModal = false;
    this.showDeleteModal = false;
    this.editingTemplate = null;
    this.previewingTemplate = null;
    this.reviewingTemplate = null;
    this.templateToDelete = null;
    this.resetTemplateForm();
    this.resetReviewForm();
  }

  resetTemplateForm() {
    this.templateForm = {
      name: '',
      description: '',
      category: '',
      type: 'tour',
      templateData: {},
      previewData: {},
      tags: [],
      price: 0,
      isPublic: true
    };
  }

  resetReviewForm() {
    this.reviewForm = {
      rating: 5,
      review: ''
    };
  }

  // Template type specific helpers
  getTemplateTypeIcon(type: string): string {
    switch (type) {
      case 'tour': return '🎯';
      case 'announcement': return '📢';
      case 'integration': return '🔗';
      case 'webhook': return '🪝';
      default: return '📄';
    }
  }

  getTemplateTypeLabel(type: string): string {
    const found = this.types.find(t => t.value === type);
    return found ? found.label : type;
  }

  getCategoryLabel(category: string): string {
    const found = this.categories.find(c => c.value === category);
    return found ? found.label : category;
  }

  getRatingStars(rating: number): string[] {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      if (i <= rating) {
        stars.push('⭐');
      } else if (i - 0.5 <= rating) {
        stars.push('⭐');
      } else {
        stars.push('☆');
      }
    }
    return stars;
  }

  getPriceDisplay(price: number): string {
    if (price === 0) return 'Free';
    return `$${price.toFixed(2)}`;
  }

  getDownloadCountDisplay(count: number): string {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  }

  isDownloaded(templateId: string): boolean {
    return this.userDownloads.some(download => download.templateId === templateId);
  }

  hasReviewed(templateId: string): boolean {
    return this.userReviews.some(review => review.templateId === templateId);
  }

  getUserReview(templateId: string): TemplateReview | null {
    return this.userReviews.find(review => review.templateId === templateId) || null;
  }

  // Template data helpers
  getTemplatePreview(template: MarketplaceTemplate): any {
    if (template.previewData) {
      return template.previewData;
    }

    // Generate default preview based on type
    switch (template.type) {
      case 'tour':
        return {
          steps: [
            { title: 'Step 1', content: 'Welcome to the tour!' },
            { title: 'Step 2', content: 'Learn about our features' },
            { title: 'Step 3', content: 'Get started now!' }
          ]
        };
      case 'announcement':
        return {
          title: template.name,
          content: template.description,
          type: 'info',
          position: 'top'
        };
      case 'integration':
        return {
          provider: 'Example Provider',
          config: { webhook_url: '', api_key: '' }
        };
      case 'webhook':
        return {
          url: 'https://example.com/webhook',
          events: ['tour_completed', 'announcement_clicked']
        };
      default:
        return {};
    }
  }

  // Quick template creation
  createTourTemplate() {
    this.templateForm = {
      name: '',
      description: '',
      category: 'onboarding',
      type: 'tour',
      templateData: {
        steps: [
          { title: 'Welcome!', content: 'Welcome to our platform!' },
          { title: 'Getting Started', content: 'Let\'s get you started' },
          { title: 'Features', content: 'Discover our features' }
        ]
      },
      previewData: {},
      tags: ['beginner-friendly', 'quick-start'],
      price: 0,
      isPublic: true
    };
    this.showCreateModal = true;
  }

  createAnnouncementTemplate() {
    this.templateForm = {
      name: '',
      description: '',
      category: 'feature-announcement',
      type: 'announcement',
      templateData: {
        title: 'New Feature Available',
        content: 'Check out our latest feature!',
        type: 'info',
        position: 'top'
      },
      previewData: {},
      tags: ['quick-start', 'minimal'],
      price: 0,
      isPublic: true
    };
    this.showCreateModal = true;
  }

  // Private helper methods
  private parseTemplate(data: any): MarketplaceTemplate {
    return {
      id: data.id,
      authorId: data.author_id,
      authorName: 'Template Author', // Would come from user data
      authorAvatar: '/assets/default-avatar.png',
      name: data.name,
      description: data.description,
      category: data.category,
      type: data.type,
      templateData: data.template_data,
      previewData: data.preview_data,
      tags: data.tags,
      downloadCount: data.download_count,
      rating: data.rating,
      ratingCount: data.rating_count,
      price: data.price,
      isPublic: data.is_public,
      isFeatured: data.is_featured,
      status: data.status,
      rejectionReason: data.rejection_reason,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  private parseReview(data: any): TemplateReview {
    return {
      id: data.id,
      templateId: data.template_id,
      userId: data.user_id,
      userName: 'User', // Would come from user data
      userAvatar: '/assets/default-avatar.png',
      rating: data.rating,
      review: data.review,
      helpfulCount: data.helpful_count,
      createdAt: data.created_at
    };
  }

  private parseDownload(data: any): TemplateDownload {
    return {
      templateId: data.template_id,
      downloadType: data.download_type,
      pricePaid: data.price_paid,
      downloadedAt: data.downloaded_at
    };
  }

  // Template validation
  validateTemplate(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!this.templateForm.name?.trim()) {
      errors.push('Template name is required');
    }

    if (!this.templateForm.category?.trim()) {
      errors.push('Category is required');
    }

    if (!this.templateForm.type) {
      errors.push('Template type is required');
    }

    if (!this.templateForm.templateData || Object.keys(this.templateForm.templateData).length === 0) {
      errors.push('Template data is required');
    }

    if (this.templateForm.price && this.templateForm.price < 0) {
      errors.push('Price cannot be negative');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Export functionality
  exportTemplates(format: 'json' | 'csv') {
    const data = this.templates.map(template => ({
      name: template.name,
      description: template.description,
      category: template.category,
      type: template.type,
      tags: template.tags.join(', '),
      price: template.price,
      rating: template.rating,
      downloads: template.downloadCount
    }));

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'marketplace-templates.json';
      link.click();
      window.URL.revokeObjectURL(url);
    } else if (format === 'csv') {
      const headers = Object.keys(data[0]);
      const csvContent = [
        headers.join(','),
        ...data.map(row => headers.map(header => row[header]).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'marketplace-templates.csv';
      link.click();
      window.URL.revokeObjectURL(url);
    }
  }
}
