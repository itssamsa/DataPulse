import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { KpiCard } from '../../shared/kpi-card/kpi-card';
import { AnalisisService, ResumenAnalisis } from '../../core/analisis.service';

@Component({
  selector: 'app-analisis',
  imports: [KpiCard],
  templateUrl: './analisis.html',
  styleUrl: './analisis.css',
})
export class Analisis implements OnInit {
  private svc = inject(AnalisisService);

  resumen = signal<ResumenAnalisis | null>(null);
  cargando = signal(true);
  error = signal('');

  kpis = computed(() => {
    const r = this.resumen();
    return [
      { titulo: 'Total de actividades', valor: r?.total_actividades ?? 0, icono: '📋', color: '#4f46e5' },
      { titulo: 'Pendientes', valor: r?.actividades_pendientes ?? 0, icono: '📝', color: '#f59e0b' },
      { titulo: 'En progreso', valor: r?.actividades_en_progreso ?? 0, icono: '⚙️', color: '#0ea5e9' },
      { titulo: 'Completadas', valor: r?.actividades_completadas ?? 0, icono: '✅', color: '#16a34a' },
      { titulo: 'Cumplimiento', valor: (r?.nivel_cumplimiento ?? 0) + '%', icono: '🎯', color: '#7c3aed' },
    ];
  });

  ngOnInit() {
    this.svc.resumen().subscribe({
      next: r => {
        this.resumen.set(r);
        this.cargando.set(false);
      },
      error: e => {
        this.cargando.set(false);
        this.error.set(e.error?.detail ?? 'No se pudieron cargar los indicadores.');
      },
    });
  }
}