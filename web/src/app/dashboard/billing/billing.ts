import { Component, OnInit } from '@angular/core';
import { CommonModule, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf],
  templateUrl: './billing.html',
  styleUrl: './billing.css',
})
export class Billing implements OnInit {
  currentPlan: any = null;
  currentUsage = {
    projects: 3,
    tours: 12,
    announcements: 8,
    teamMembers: 2,
    monthlyEvents: 15420
  };

  Math = Math; // Add Math property to component

  availablePlans = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      description: 'Perfect for getting started',
      limits: {
        projects: 1,
        tours: 3,
        announcements: 2,
        teamMembers: 2,
        monthlyEvents: 1000
      },
      features: ['Basic tours', 'Limited announcements', 'Community support']
    },
    {
      id: 'starter',
      name: 'Starter',
      price: 29,
      description: 'For small teams and startups',
      limits: {
        projects: 5,
        tours: 15,
        announcements: 10,
        teamMembers: 5,
        monthlyEvents: 10000
      },
      features: ['Advanced tours', 'Custom templates', 'Email support', 'Analytics']
    },
    {
      id: 'growth',
      name: 'Growth',
      price: 99,
      description: 'For growing businesses',
      limits: {
        projects: 20,
        tours: 50,
        announcements: 25,
        teamMembers: 15,
        monthlyEvents: 50000
      },
      features: ['Unlimited tours', 'Custom branding', 'Priority support', 'Advanced analytics', 'API access']
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: 299,
      description: 'For large organizations',
      limits: {
        projects: 100,
        tours: 200,
        announcements: 100,
        teamMembers: 50,
        monthlyEvents: 500000
      },
      features: ['Everything in Growth', 'Custom integrations', 'Dedicated support', 'SLA guarantee', 'White-label option']
    }
  ];

  teamMembers = [
    {
      id: '1',
      name: 'John Doe',
      email: 'john@example.com',
      role: 'Owner',
      status: 'Active',
      joinedAt: '2024-01-15'
    },
    {
      id: '2',
      name: 'Jane Smith',
      email: 'jane@example.com',
      role: 'Admin',
      status: 'Active',
      joinedAt: '2024-02-01'
    }
  ];

  billingHistory = [
    {
      id: '1',
      description: 'Starter Plan Subscription',
      amount: 29,
      date: '2024-03-01',
      status: 'Completed'
    },
    {
      id: '2',
      description: 'Starter Plan Subscription',
      amount: 29,
      date: '2024-02-01',
      status: 'Completed'
    },
    {
      id: '3',
      description: 'Free Plan',
      amount: 0,
      date: '2024-01-01',
      status: 'Completed'
    }
  ];

  nextBillingDate = 'April 1, 2024';
  showUpgradeModal = false;
  selectedPlan: any = null;

  constructor(private supabaseService: SupabaseService) {}

  async ngOnInit() {
    await this.loadBillingData();
  }

  async loadBillingData() {
    try {
      // Load current subscription - using mock data to avoid Supabase issues
      const mockSubscription = {
        plan_id: 'starter',
        next_billing_date: '2024-04-01'
      };
      
      this.currentPlan = this.availablePlans.find(plan => plan.id === mockSubscription.plan_id) || this.availablePlans[0];
      this.nextBillingDate = this.formatDate(mockSubscription.next_billing_date);

      // Load current usage
      await this.loadCurrentUsage();

      // Load team members - using mock data
      this.teamMembers = this.teamMembers; // Keep existing mock data

      // Load billing history - using mock data  
      this.billingHistory = this.billingHistory; // Keep existing mock data

    } catch (error) {
      console.error('Error loading billing data:', error);
      this.currentPlan = this.availablePlans[0];
    }
  }

  async loadCurrentUsage() {
    try {
      // In a real implementation, this would fetch actual usage data
      // For now, we'll use simulated data
      this.currentUsage = {
        projects: 3,
        tours: 12,
        announcements: 8,
        teamMembers: 2,
        monthlyEvents: 15420
      };
    } catch (error) {
      console.error('Error loading usage:', error);
    }
  }

  async loadTeamMembers() {
    try {
      // Using mock data to avoid Supabase service type issues
      const mockMembers = [
        {
          id: '1',
          name: 'John Doe',
          email: 'john@example.com',
          role: 'Owner',
          status: 'Active',
          joinedAt: '2024-01-15'
        },
        {
          id: '2',
          name: 'Jane Smith',
          email: 'jane@example.com',
          role: 'Admin',
          status: 'Active',
          joinedAt: '2024-02-01'
        }
      ];
      
      this.teamMembers = mockMembers;
    } catch (error) {
      console.error('Error loading team members:', error);
    }
  }

  async loadBillingHistory() {
    try {
      // Using mock data to avoid Supabase service type issues
      const mockHistory = [
        {
          id: '1',
          description: 'Starter Plan Subscription',
          amount: 29,
          date: '2024-03-01',
          status: 'Completed'
        },
        {
          id: '2',
          description: 'Starter Plan Subscription',
          amount: 29,
          date: '2024-02-01',
          status: 'Completed'
        },
        {
          id: '3',
          description: 'Free Plan',
          amount: 0,
          date: '2024-01-01',
          status: 'Completed'
        }
      ];
      
      this.billingHistory = mockHistory;
    } catch (error) {
      console.error('Error loading billing history:', error);
    }
  }

  getCurrentPlanClass(): string {
    if (!this.currentPlan) return 'bg-gray-100 text-gray-800';
    
    switch (this.currentPlan.id) {
      case 'free':
        return 'bg-gray-100 text-gray-800';
      case 'starter':
        return 'bg-blue-100 text-blue-800';
      case 'growth':
        return 'bg-purple-100 text-purple-800';
      case 'enterprise':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getUsagePercentage(metric: string): number {
    const limit = this.currentPlan?.limits?.[metric as keyof typeof this.currentPlan.limits];
    if (!limit || limit === Infinity) return 0;
    
    const usage = this.currentUsage[metric as keyof typeof this.currentUsage];
    return Math.min((usage / limit) * 100, 100);
  }

  getPlanCardClass(plan: any): string {
    if (plan.id === this.currentPlan?.id) {
      return 'border-blue-500 bg-blue-50';
    }
    return 'border-gray-200 hover:border-gray-300';
  }

  selectPlan(plan: any) {
    if (plan.id !== this.currentPlan?.id) {
      this.selectedPlan = plan;
      this.showUpgradeModal = true;
    }
  }

  upgradePlan(plan: any) {
    if (plan.id === this.currentPlan?.id) return;
    
    this.selectedPlan = plan;
    this.showUpgradeModal = true;
  }

  async confirmUpgrade() {
    if (!this.selectedPlan) return;

    try {
      // Create Stripe checkout session
      const { data: checkoutSession, error } = await this.createStripeCheckout(this.selectedPlan);
      
      if (error) {
        console.error('Error creating checkout session:', error);
        alert('Error processing upgrade');
        return;
      }

      // Redirect to Stripe checkout
      if (checkoutSession && checkoutSession.url) {
        window.location.href = checkoutSession.url;
      }

    } catch (error) {
      console.error('Error upgrading plan:', error);
      alert('Error processing upgrade');
    }
  }

  async createStripeCheckout(plan: any) {
    // This would create a Stripe checkout session
    // For now, return a mock response
    return {
      data: {
        url: `https://checkout.stripe.com/pay?plan=${plan.id}`
      },
      error: null
    };
  }

  cancelUpgrade() {
    this.showUpgradeModal = false;
    this.selectedPlan = null;
  }

  inviteTeamMember() {
    const email = prompt('Enter email address to invite:');
    if (email) {
      console.log('Inviting team member:', email);
      // In a real implementation, this would send an invitation
    }
  }

  editMember(member: any) {
    console.log('Editing member:', member);
    // In a real implementation, this would open an edit modal
  }

  async removeMember(member: any) {
    if (confirm(`Are you sure you want to remove ${member.name} from the team?`)) {
      try {
        const { error } = await this.supabaseService.delete('team_members', { id: member.id });
        
        if (error) {
          console.error('Error removing team member:', error);
          alert('Error removing team member');
        } else {
          this.teamMembers = this.teamMembers.filter(m => m.id !== member.id);
        }
      } catch (error) {
        console.error('Error removing team member:', error);
        alert('Error removing team member');
      }
    }
  }

  getRoleClass(role: string): string {
    switch (role) {
      case 'Owner':
        return 'bg-purple-100 text-purple-800';
      case 'Admin':
        return 'bg-blue-100 text-blue-800';
      case 'Member':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-800';
      case 'Pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'Inactive':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  viewBillingHistory() {
    console.log('Viewing billing history');
    // In a real implementation, this would navigate to a detailed history page
  }

  managePaymentMethods() {
    console.log('Managing payment methods');
    // In a real implementation, this would open a payment methods modal
  }
}
