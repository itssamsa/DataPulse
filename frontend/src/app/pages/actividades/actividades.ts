import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActividadesService, ActividadItem } from '../../core/actividades.service';

@Component({
  selector: 'app-actividades',
  imports: [FormsModule],
  templateUrl: './actividades.html',
  styleUrl: './actividades.css',
})
export class Actividades implements OnInit {
  private svc = inject(ActividadesService);

  actividades = signal<ActividadItem[]>([]);
  cargando = signal(false);
  error = signal('');
  busqueda = signal('');
  filtroEstado = signal('');

  filtradas = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    const estado = this.filtroEstado();
    return this.actividades().filter(a =>
      (!estado || a.estado === estado) &&
      (!q || [a.nombre, a.area].some(c => c.toLowerCase().includes(q)))
    );
  });

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.svc.listar().subscribe({
      next: lista => {
        this.actividades.set(lista);
        this.cargando.set(false);
      },
      error: e => {
        this.cargando.set(false);
        this.error.set(e.error?.detail ?? 'No se pudo cargar la lista de actividades.');
      },
    });
  }

  claseEstado(estado: string) {
    return estado === 'Completada' ? 'completada'
         : estado === 'En progreso' ? 'progreso'
         : 'pendiente';
  }
}