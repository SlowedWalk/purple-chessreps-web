import { Routes } from '@angular/router';
import {TrainingSessionComponent} from '@/features/training/components/training-session/training-session.component';
import {DashboardComponent} from '@/features/dashboard/components/dashboard/dashboard.component';
import {OpeningSelectorComponent} from '@/features/openings/components/opening-selector/opening-selector.component';
import {SessionSummaryComponent} from '@/features/training/components/session-summary/session-summary.component';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    component: DashboardComponent
  },
  {
    path: 'openings',
    component: OpeningSelectorComponent
  },
  {
    path: 'training/:lineId',
    component: TrainingSessionComponent
  },
  {
    path: 'training/summary',
    component: SessionSummaryComponent
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
