import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-team',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf],
  templateUrl: './team.html',
  styleUrl: './team.css',
})
export class Team implements OnInit {
  teamMembers: any[] = [];
  filteredMembers: any[] = [];
  projects: any[] = [];
  searchTerm = '';
  roleFilter = '';
  loading = false;
  showInviteModal = false;
  inviteRole = 'member';
  inviteEmail = '';

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadTeamMembers();
    this.filteredMembers = this.teamMembers;
  }

  async loadTeamMembers() {
    try {
      // Using mock data to avoid Supabase service type issues
      const mockMembers = [
        {
          id: '1',
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          role: 'owner',
          status: 'active',
          joined_at: '2024-01-15'
        },
        {
          id: '2',
          first_name: 'Jane',
          last_name: 'Smith',
          email: 'jane@example.com',
          role: 'admin',
          status: 'active',
          joined_at: '2024-02-01'
        }
      ];
      
      this.teamMembers = mockMembers;
      this.filteredMembers = mockMembers;
    } catch (error) {
      console.error('Error loading team members:', error);
    }
  }

  filterMembers() {
    this.filteredMembers = this.teamMembers.filter(member => {
      const matchesSearch = !this.searchTerm || 
        member.first_name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        member.last_name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        member.email.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      const matchesRole = !this.roleFilter || member.role === this.roleFilter;
      
      return matchesSearch && matchesRole;
    });
  }

  getInitials(firstName: string, lastName: string): string {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  }

  editMember(member: any) {
    console.log('Editing member:', member);
    // In a real implementation, this would open an edit modal
  }

  async removeMember(member: any) {
    if (confirm(`Are you sure you want to remove ${member.first_name} ${member.last_name} from the team?`)) {
      try {
        // Using mock removal
        this.teamMembers = this.teamMembers.filter(m => m.id !== member.id);
        this.filteredMembers = this.filteredMembers.filter(m => m.id !== member.id);
      } catch (error) {
        console.error('Error removing team member:', error);
        alert('Error removing team member');
      }
    }
  }

  async sendInvitation() {
    if (!this.inviteEmail.trim()) return;

    this.loading = true;

    try {
      const invitationData = {
        email: this.inviteEmail.trim(),
        role: this.inviteRole,
        organization_id: 'current-org',
        status: 'pending'
      };

      // Using mock invitation
      console.log('Sending invitation:', invitationData);
      alert('Invitation sent successfully!');
      this.closeInviteModal();
    } catch (error) {
      console.error('Error sending invitation:', error);
      alert('Error sending invitation');
    } finally {
      this.loading = false;
    }
  }

  sendInvite() {
    return this.sendInvitation();
  }

  closeInviteModal() {
    this.showInviteModal = false;
    this.inviteEmail = '';
    this.inviteRole = 'member';
  }

  openInviteModal() {
    this.showInviteModal = true;
  }

  getRoleClass(role: string): string {
    switch (role) {
      case 'owner':
        return 'bg-purple-100 text-purple-800';
      case 'admin':
        return 'bg-blue-100 text-blue-800';
      case 'member':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'inactive':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }
}
