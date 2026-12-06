import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';
import {
  ActividadesService,
  ActividadItem,
  ResumenAnalisis,
} from '../../core/actividades.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private auth = inject(Auth);
  private router = inject(Router);
  private svc = inject(ActividadesService);

  nombre = computed(() => this.auth.usuario()?.nombre.split(' ')[0] ?? '');

  resumen = signal<ResumenAnalisis | null>(null);
  recientes = signal<ActividadItem[]>([]);
  cargando = signal(true);
  error = signal('');

  kpis = computed(() => {
    const r = this.resumen();
    return [
      { titulo: 'Usuarios activos', valor: r?.usuarios_activos ?? 0, icono: '👥', color: '#4f46e5', ruta: '/talento' },
      { titulo: 'Actividades en progreso', valor: r?.actividades_en_progreso ?? 0, icono: '⚙️', color: '#0ea5e9', ruta: '/actividades' },
      { titulo: 'Actividades pendientes', valor: r?.actividades_pendientes ?? 0, icono: '📝', color: '#f59e0b', ruta: '/actividades' },
      { titulo: 'Nivel de cumplimiento', valor: (r?.nivel_cumplimiento ?? 0) + '%', icono: '🎯', color: '#16a34a', ruta: '/actividades' },
    ];
  });

  cumplimiento = computed(() => this.resumen()?.nivel_cumplimiento ?? 0);

  alertas = computed(() => {
    const r = this.resumen();
    if (!r) return [];
    const lista: { tipo: string; icono: string; texto: string }[] = [];
    if (r.actividades_pendientes > 0) {
      lista.push({ tipo: 'aviso', icono: '🔔', texto: `${r.actividades_pendientes} actividad(es) pendiente(s)` });
    }
    if (r.total_actividades > 0 && r.actividades_completadas === r.total_actividades) {
      lista.push({ tipo: 'exito', icono: '✅', texto: 'Todas las actividades están completadas' });
    }
    return lista;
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

    this.svc.listar().subscribe({
      next: lista => this.recientes.set(lista.slice(0, 5)),
    });
  }

  irA(ruta: string) {
    this.router.navigate([ruta]);
  }
}