import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild([
      { path: 'home', loadComponent: () => import('./home/home').then(m => m.HomeComponent) },
      { path: 'features', loadComponent: () => import('./features/features').then(m => m.FeaturesComponent) },
      { path: 'pricing', loadComponent: () => import('./pricing/pricing').then(m => m.PricingComponent) },
      { path: 'docs', loadComponent: () => import('./docs/docs').then(m => m.DocsComponent) },
      { path: 'blog', loadComponent: () => import('./blog/blog').then(m => m.BlogComponent) },
      { path: '', redirectTo: 'home', pathMatch: 'full' }
    ])
  ]
})
export class LandingModule {}
