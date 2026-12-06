import { Routes } from '@angular/router';
import { authGuard } from './core/auth-guard';
import { roleGuard } from './core/role-guard';
import { Login } from './pages/login/login';
import { Shell } from './shared/shell/shell';
import { Dashboard } from './pages/dashboard/dashboard';
import { Actividades } from './pages/actividades/actividades';
import { Talento } from './pages/talento/talento';
import { Control } from './pages/control/control';
import { Gestion } from './pages/gestion/gestion';
import { Reportes } from './pages/reportes/reportes';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'actividades', component: Actividades },
      { path: 'talento', component: Talento, canActivate: [roleGuard(['Administrador'])] },
      { path: 'control', component: Control },
      { path: 'gestion', component: Gestion },
      { path: 'reportes', component: Reportes },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: '' },
];