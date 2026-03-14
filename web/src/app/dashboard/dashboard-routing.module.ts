import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Main } from './main/main';
import { AuthGuard } from '../core/guards/auth.guard';

const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./main/main').then(m => m.Main),
    canActivate: [AuthGuard]
  },
  // Add other dashboard routes here
  // {
  //   path: 'projects',
  //   component: ProjectsComponent,
  //   canActivate: [AuthGuard]
  // },
  // {
  //   path: 'tours',
  //   component: ToursComponent,
  //   canActivate: [AuthGuard]
  // },
  // {
  //   path: 'announcements',
  //   component: AnnouncementsComponent,
  //   canActivate: [AuthGuard]
  // },
  // {
  //   path: 'analytics',
  //   component: AnalyticsComponent,
  //   canActivate: [AuthGuard]
  // },
  // {
  //   path: 'billing',
  //   component: BillingComponent,
  //   canActivate: [AuthGuard]
  // }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DashboardRoutingModule { }
