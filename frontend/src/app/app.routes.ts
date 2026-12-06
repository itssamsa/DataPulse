import { Routes } from '@angular/router';
import { authGuard } from './core/auth-guard';
import { Login } from './pages/login/login';
import { Shell } from './shared/shell/shell';
import { Dashboard } from './pages/dashboard/dashboard';
import { Talento } from './pages/talento/talento';
import { Gestion } from './pages/gestion/gestion';
import { Control } from './pages/control/control';
import { roleGuard } from './core/role-guard';
import { Actividades } from './pages/actividades/actividades';
import { Analisis } from './pages/analisis/analisis';
import { Reportes } from './pages/reportes/reportes';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'talento', component: Talento },
      { path: 'control', component: Control },
      { path: 'gestion', component: Gestion },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'talento', component: Talento, canActivate: [roleGuard(['Administrador'])] },
      { path: 'actividades', component: Actividades },
      { path: 'analisis', component: Analisis },
      { path: 'reportes', component: Reportes },
    ],
  },
  { path: '**', redirectTo: '' },
];