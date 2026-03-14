import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupabaseService } from '../../core/services/supabase.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, NgIf],
  templateUrl: './signup.html',
  styleUrl: './signup.css',
})
export class Signup {
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  confirmPassword = '';
  accountName = '';
  agreeTerms = false;
  loading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private supabaseService: SupabaseService,
    private router: Router
  ) {}

  isFormValid(): boolean {
    return !!(this.firstName && 
           this.lastName && 
           this.email && 
           this.password && 
           this.confirmPassword && 
           this.accountName && 
           this.agreeTerms &&
           this.password === this.confirmPassword &&
           this.password.length >= 6);
  }

  async onSubmit() {
    if (!this.isFormValid()) {
      this.errorMessage = 'Please fill in all required fields correctly.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      // Step 1: Sign up user in Supabase Auth
      const { data: authData, error: authError } = await this.supabaseService.signUp(this.email, this.password);
      
      if (authError) {
        this.errorMessage = authError.message;
        return;
      }

      // Step 2: Create account in our database
      const accountData = {
        name: this.accountName,
        slug: this.accountName.toLowerCase().replace(/\s+/g, '-'),
        plan: 'free',
        status: 'active'
      };

      const { data: account, error: accountError } = await this.supabaseService.insert('accounts', accountData);
      
      if (accountError) {
        this.errorMessage = 'Failed to create account. Please try again.';
        return;
      }

      // Step 3: Create user profile in our database
      if (!account) {
        this.errorMessage = 'Failed to create account. Please try again.';
        return;
      }

      const accountRecord = Array.isArray(account) ? account[0] : account;
      const userData = {
        id: authData.user?.id,
        account_id: (accountRecord as any).id,
        email: this.email,
        first_name: this.firstName,
        last_name: this.lastName,
        role: 'owner'
      };

      const { error: userError } = await this.supabaseService.insert('users', userData);
      
      if (userError) {
        this.errorMessage = 'Failed to create user profile. Please try again.';
        return;
      }

      // Step 4: Create default project
      const projectData = {
        account_id: (accountRecord as any).id,
        name: 'My First Project',
        description: 'Your first GuideCraft project',
        status: 'active'
      };

      const { error: projectError } = await this.supabaseService.insert('projects', projectData);
      
      if (projectError) {
        this.errorMessage = 'Failed to create default project. Please try again.';
        return;
      }

      this.successMessage = 'Account created successfully! Please check your email to verify your account.';
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        this.router.navigate(['/auth/login']);
      }, 3000);

    } catch (error) {
      this.errorMessage = 'An unexpected error occurred. Please try again.';
    } finally {
      this.loading = false;
    }
  }
}
