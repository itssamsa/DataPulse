import { Component } from '@angular/core';
import { KpiCard } from '../../shared/kpi-card/kpi-card';

@Component({
  selector: 'app-dashboard',
  imports: [KpiCard],
  templateUrl: './dashboard.html',
})
export class Dashboard {
  kpis = [
    { titulo: 'Usuarios Activos', valor: 120 },
    { titulo: 'Procesos en Curso', valor: 34 },
    { titulo: 'Tareas Pendientes', valor: 58 },
    { titulo: 'Nivel de Cumplimiento', valor: '87%' },
  ];

  actividad = [
    '📁 Juan generó un informe',
    '📤 Luisa subió un documento',
    '👤 Nuevo usuario agregado',
  ];

  alertas = [
    '⚠️ 12 tareas vencidas',
    '🔔 Nuevo reporte disponible',
    '📈 Aumento del 8% en productividad',
  ];
}