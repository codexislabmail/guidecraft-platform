import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SafeHtmlPipe } from '../../shared/pipes/safe-html.pipe';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf, SafeHtmlPipe],
  templateUrl: './templates.html',
  styleUrl: './templates.css',
})
export class Templates implements OnInit {
  templates: any[] = [];
  filteredTemplates: any[] = [];
  searchTerm = '';
  typeFilter = '';
  statusFilter = '';
  loading = false;

  // Modal states
  showCreateModal = false;
  showEditModal = false;
  showDeleteModal = false;
  showPreviewModal = false;
  editingTemplate: any = null;
  templateToDelete: any = null;
  previewTemplateData: any = null;

  // Form data
  templateForm = {
    name: '',
    type: '',
    content: {
      title: '',
      content: '',
      image: '',
      video_url: '',
      html: '',
      actions: []
    },
    status: 'active',
    is_public: false
  };

  actionsJson = '';

  constructor(
    private supabaseService: SupabaseService,
    private sanitizer: DomSanitizer
  ) {}

  async ngOnInit() {
    await this.loadTemplates();
  }

  async loadTemplates() {
    this.loading = true;
    try {
      const { data, error } = await this.supabaseService.select('templates');
      if (error) {
        console.error('Error loading templates:', error);
      } else {
        this.templates = data || [];
        this.filteredTemplates = [...this.templates];
      }
    } catch (error) {
      console.error('Error loading templates:', error);
    } finally {
      this.loading = false;
    }
  }

  filterTemplates() {
    let filtered = [...this.templates];

    // Filter by search term
    if (this.searchTerm) {
      filtered = filtered.filter(template => 
        template.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        template.content?.title?.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        template.content?.content?.toLowerCase().includes(this.searchTerm.toLowerCase())
      );
    }

    // Filter by type
    if (this.typeFilter) {
      filtered = filtered.filter(template => template.type === this.typeFilter);
    }

    // Filter by status
    if (this.statusFilter) {
      filtered = filtered.filter(template => template.status === this.statusFilter);
    }

    this.filteredTemplates = filtered;
  }

  getTypeLabel(type: string): string {
    switch (type) {
      case 'text':
        return 'Text';
      case 'text_image':
        return 'Text + Image';
      case 'video':
        return 'Video';
      case 'html':
        return 'HTML';
      case 'interactive_card':
        return 'Interactive Card';
      default:
        return type;
    }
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

  onTypeChange() {
    // Reset content when type changes
    this.templateForm.content = {
      title: '',
      content: '',
      image: '',
      video_url: '',
      html: '',
      actions: []
    };
    this.actionsJson = '';
  }

  editTemplate(template: any) {
    this.editingTemplate = template;
    this.templateForm = {
      name: template.name,
      type: template.type,
      content: { ...template.content },
      status: template.status,
      is_public: template.is_public
    };
    
    if (template.content?.actions) {
      this.actionsJson = JSON.stringify(template.content.actions, null, 2);
    }
    
    this.showEditModal = true;
  }

  deleteTemplate(template: any) {
    this.templateToDelete = template;
    this.showDeleteModal = true;
  }

  previewTemplate(template: any) {
    this.previewTemplateData = template;
    this.showPreviewModal = true;
  }

  previewCurrentTemplate() {
    const tempData = { ...this.templateForm };
    
    // Parse actions JSON if it's an interactive card
    if (tempData.type === 'interactive_card' && this.actionsJson) {
      try {
        tempData.content.actions = JSON.parse(this.actionsJson);
      } catch (e) {
        console.error('Invalid JSON for actions:', e);
      }
    }
    
    this.previewTemplateData = tempData;
    this.showPreviewModal = true;
  }

  async saveTemplate() {
    if (!this.templateForm.name.trim() || !this.templateForm.type) {
      return;
    }

    this.loading = true;

    try {
      const templateData = {
        name: this.templateForm.name.trim(),
        type: this.templateForm.type,
        content: { ...this.templateForm.content },
        status: this.templateForm.status,
        is_public: this.templateForm.is_public
      };

      // Parse actions JSON if it's an interactive card
      if (templateData.type === 'interactive_card' && this.actionsJson) {
        try {
          templateData.content.actions = JSON.parse(this.actionsJson);
        } catch (e) {
          console.error('Invalid JSON for actions:', e);
          return;
        }
      }

      if (this.editingTemplate) {
        // Update existing template
        const { error } = await this.supabaseService.update('templates', templateData, { id: this.editingTemplate.id });
        if (error) {
          console.error('Error updating template:', error);
        }
      } else {
        // Create new template
        const { error } = await this.supabaseService.insert('templates', templateData);
        if (error) {
          console.error('Error creating template:', error);
        }
      }

      await this.loadTemplates();
      this.closeModal();
    } catch (error) {
      console.error('Error saving template:', error);
    } finally {
      this.loading = false;
    }
  }

  async confirmDelete() {
    if (!this.templateToDelete) return;

    this.loading = true;

    try {
      const { error } = await this.supabaseService.delete('templates', { id: this.templateToDelete.id });
      if (error) {
        console.error('Error deleting template:', error);
      } else {
        await this.loadTemplates();
        this.showDeleteModal = false;
        this.templateToDelete = null;
      }
    } catch (error) {
      console.error('Error deleting template:', error);
    } finally {
      this.loading = false;
    }
  }

  closeModal() {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.editingTemplate = null;
    this.templateForm = {
      name: '',
      type: '',
      content: {
        title: '',
        content: '',
        image: '',
        video_url: '',
        html: '',
        actions: []
      },
      status: 'active',
      is_public: false
    };
    this.actionsJson = '';
  }

  closePreviewModal() {
    this.showPreviewModal = false;
    this.previewTemplateData = null;
  }

  safeHtml(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}
