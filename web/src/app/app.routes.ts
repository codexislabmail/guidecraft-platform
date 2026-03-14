import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: '/landing/home', pathMatch: 'full' },
  { path: 'landing', loadChildren: () => import('./landing/landing-module').then(m => m.LandingModule) },
  { path: 'home', redirectTo: '/landing/home', pathMatch: 'full' },
  { path: 'features', redirectTo: '/landing/features', pathMatch: 'full' },
  { path: 'pricing', redirectTo: '/landing/pricing', pathMatch: 'full' },
  { path: 'docs', redirectTo: '/landing/docs', pathMatch: 'full' },
  { path: 'blog', redirectTo: '/landing/blog', pathMatch: 'full' },
  { path: 'auth', loadChildren: () => import('./auth/auth-module').then(m => m.AuthModule) },
  { path: 'login', redirectTo: '/auth/login', pathMatch: 'full' },
  { path: 'signup', redirectTo: '/auth/signup', pathMatch: 'full' },
  { path: 'dashboard', loadChildren: () => import('./dashboard/dashboard-module').then(m => m.DashboardModule) },
  { path: 'projects', loadChildren: () => import('./dashboard/dashboard-module').then(m => m.DashboardModule) },
  { path: 'analytics', loadChildren: () => import('./dashboard/dashboard-module').then(m => m.DashboardModule) },
  { path: 'billing', loadChildren: () => import('./dashboard/dashboard-module').then(m => m.DashboardModule) },
  { path: '**', redirectTo: '/landing/home' }
];
