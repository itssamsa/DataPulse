import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KpiCard } from '../../shared/kpi-card/kpi-card';

interface Documento {
  codigo: string;
  area: string;
  estado: 'Activo' | 'Archivado' | 'En revisión';
}

@Component({
  selector: 'app-gestion',
  imports: [FormsModule, KpiCard],
  templateUrl: './gestion.html',
  styleUrl: './gestion.css',
})

export class Gestion {
  kpis = [
    { titulo: 'Total Documentos', valor: '2,470', icono: '📚', color: '#4f46e5' },
    { titulo: 'Abiertos', valor: 876, icono: '📂', color: '#0ea5e9' },
    { titulo: 'Sin Leer', valor: 12, icono: '📩', color: '#f59e0b' },
    { titulo: 'Archivados', valor: 383, icono: '🗄️', color: '#6b7280' },
  ];

  carpetas = [
    { icono: '📁', nombre: 'Mis archivos' },
    { icono: '📁', nombre: 'Contratos' },
    { icono: '📁', nombre: 'Afiliaciones' },
    { icono: '📁', nombre: 'Finanzas' },
    { icono: '📁', nombre: 'Proyectos' },
    { icono: '🖼️', nombre: 'Fotos' },
  ];

  private documentos: Documento[] = [
    { codigo: '001', area: 'Jurídica', estado: 'Activo' },
    { codigo: '002', area: 'Finanzas', estado: 'Archivado' },
    { codigo: '003', area: 'RRHH', estado: 'Activo' },
    { codigo: '004', area: 'TI', estado: 'En revisión' },
  ];

  busqueda = signal('');

  filtrados = computed(() => {
    const q = this.busqueda().toLowerCase();
    return this.documentos.filter(
      d =>
        d.codigo.includes(q) ||
        d.area.toLowerCase().includes(q) ||
        d.estado.toLowerCase().includes(q)
    );
  });
}