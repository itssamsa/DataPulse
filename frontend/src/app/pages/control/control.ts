import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KpiCard } from '../../shared/kpi-card/kpi-card';

type Vista = 'home' | 'auditorias' | 'registrar' | 'hallazgos' | 'error';
type EstadoAuditoria = 'Activa' | 'Cerrada' | 'Pendiente';

interface Auditoria {
  id: string;
  nombre: string;
  responsable: string;
  fecha: string;
  estado: EstadoAuditoria;
}

@Component({
  selector: 'app-control',
  imports: [FormsModule, KpiCard],
  templateUrl: './control.html',
  styleUrl: './control.css',
})

export class Control {
  vista = signal<Vista>('home');

  registro = [
    { hora: '10:32', descripcion: 'Procedimiento Incorrecto', prioridad: 'P1' },
    { hora: '09:15', descripcion: 'Política no cumplida', prioridad: 'P2' },
    { hora: '08:47', descripcion: 'Error documental', prioridad: 'P3' },
    { hora: '07:22', descripcion: 'Incumplimiento SGI', prioridad: 'P1' },
  ];

  hallazgos = [
    { id: '01', hallazgo: 'Acceso sin control', responsable: 'Juan', estado: 'Abierto' },
    { id: '02', hallazgo: 'Documento vencido', responsable: 'Ana', estado: 'En revisión' },
    { id: '03', hallazgo: 'Permisos incorrectos', responsable: 'Luis', estado: 'Abierto' },
  ];

  auditorias = signal<Auditoria[]>([
    { id: '01', nombre: 'Seguridad IT', responsable: 'Carlos', fecha: '12/02', estado: 'Activa' },
    { id: '02', nombre: 'Calidad procesos', responsable: 'Ana', fecha: '10/02', estado: 'Cerrada' },
    { id: '03', nombre: 'Inventario', responsable: 'Luis', fecha: '08/02', estado: 'Pendiente' },
  ]);

  busqueda = signal('');

  auditoriasFiltradas = computed(() => {
    const q = this.busqueda().toLowerCase();
    return this.auditorias().filter(
      a => a.nombre.toLowerCase().includes(q) || a.responsable.toLowerCase().includes(q)
    );
  });

  estados: EstadoAuditoria[] = ['Activa', 'Cerrada', 'Pendiente'];

  // Campos del formulario
  nombre = '';
  responsable = '';
  fecha = '';
  estado: EstadoAuditoria | '' = '';

  claseEtiqueta(valor: string) {
  const mapa: Record<string, string> = {
    Activa: 'on', Cerrada: 'off', Pendiente: 'warn',
    Abierto: 'off', 'En revisión': 'warn',
    P1: 'off', P2: 'warn', P3: 'info',
  };
  return 'pill ' + (mapa[valor] ?? 'info');
}

  ir(v: Vista) {
    this.vista.set(v);
  }

  guardar() {
    if (!this.nombre || !this.responsable || !this.fecha || !this.estado) {
      this.ir('error');
      return;
    }

    const nueva: Auditoria = {
      id: String(this.auditorias().length + 1).padStart(2, '0'),
      nombre: this.nombre,
      responsable: this.responsable,
      fecha: this.fecha,
      estado: this.estado,
    };

    this.auditorias.update(lista => [...lista, nueva]);

    this.nombre = '';
    this.responsable = '';
    this.fecha = '';
    this.estado = '';
    this.busqueda.set('');
    this.ir('auditorias');
  }
}