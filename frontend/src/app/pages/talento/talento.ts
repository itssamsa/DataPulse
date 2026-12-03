import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KpiCard } from '../../shared/kpi-card/kpi-card';

interface Empleado {
  nombre: string;
  cargo: string;
  estado: 'Activo' | 'Inactivo';
}

@Component({
  selector: 'app-talento',
  imports: [FormsModule, KpiCard],
  templateUrl: './talento.html',
})
export class Talento {
  kpis = [
    { titulo: 'Empleados Activos', valor: 48 },
    { titulo: 'Rotación', valor: '3%' },
    { titulo: 'Asistencia', valor: '94%' },
    { titulo: 'Evaluaciones Pendientes', valor: 7 },
  ];

  private empleados: Empleado[] = [
    { nombre: 'Juan Acosta', cargo: 'Analista', estado: 'Activo' },
    { nombre: 'Luisa García', cargo: 'Diseñadora', estado: 'Activo' },
    { nombre: 'Carlos Ruiz', cargo: 'Contador', estado: 'Inactivo' },
    { nombre: 'Ana Pérez', cargo: 'RRHH', estado: 'Activo' },
    { nombre: 'Luis Mora', cargo: 'Auditor', estado: 'Activo' },
  ];

  busqueda = signal('');

  filtrados = computed(() => {
    const q = this.busqueda().toLowerCase();
    return this.empleados.filter(
      e => e.nombre.toLowerCase().includes(q) || e.cargo.toLowerCase().includes(q)
    );
  });

  documentos = ['📄 Contrato laboral', '📄 Afiliación EPS', '📄 Afiliación ARL'];
}