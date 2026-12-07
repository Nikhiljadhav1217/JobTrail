import { Routes } from '@angular/router';
import { authGuard, managerGuard, technicianGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard', title: 'Dashboard · JobTrail', canActivate: [authGuard, managerGuard],
    loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'my-work', title: 'My work · JobTrail', canActivate: [authGuard, technicianGuard],
    loadComponent: () => import('./pages/my-work/my-work').then((m) => m.MyWork),
  },
  {
    path: 'calendar', title: 'Calendar · JobTrail', canActivate: [authGuard, managerGuard],
    loadComponent: () => import('./pages/calendar/calendar').then((m) => m.Calendar),
  },
  {
    path: 'technicians', title: 'Technicians · JobTrail', canActivate: [authGuard, managerGuard],
    loadComponent: () => import('./pages/technicians/technicians').then((m) => m.Technicians),
  },
  {
    path: 'customers', title: 'Customers · JobTrail', canActivate: [authGuard, managerGuard],
    loadComponent: () => import('./pages/customers/customers').then((m) => m.Customers),
  },
  {
    path: 'reports', title: 'Reports · JobTrail', canActivate: [authGuard, managerGuard],
    loadComponent: () => import('./pages/reports/reports').then((m) => m.Reports),
  },
  {
    path: 'login', title: 'Sign in · JobTrail',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'jobs', canActivate: [authGuard, managerGuard], children: [
      { path: '', title: 'Jobs · JobTrail', loadComponent: () => import('./pages/jobs/job-list/job-list').then((m) => m.JobList) },
      { path: 'new', title: 'New job · JobTrail', loadComponent: () => import('./pages/jobs/job-form/job-form').then((m) => m.JobForm) },
      { path: ':id/edit', title: 'Edit job · JobTrail', loadComponent: () => import('./pages/jobs/job-form/job-form').then((m) => m.JobForm) },
      { path: ':id', title: 'Job details · JobTrail', loadComponent: () => import('./pages/jobs/job-detail/job-detail').then((m) => m.JobDetail) },
    ],
  },
  { path: '**', title: 'Not found · JobTrail', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound) },
];
