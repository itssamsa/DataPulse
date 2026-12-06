import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../core/auth';
import { KpiCard } from '../../shared/kpi-card/kpi-card';
import {
  Alerta, Auditoria, ControlService, EstadoAlerta, EstadoAuditoria,
  Indicadores, PrioridadAlerta,
} from '../../core/control.service';

@Component({
  selector: 'app-control',
  imports: [FormsModule, ReactiveFormsModule, KpiCard],
  templateUrl: './control.html',
  styleUrl: './control.css',
})
export class Control implements OnInit {
  private svc = inject(ControlService);
  private auth = inject(Auth);
  private fb = inject(FormBuilder);

  estadosAlerta: EstadoAlerta[] = ['Activa', 'En revisión', 'Resuelta'];

  vista = signal<'resumen' | 'auditorias' | 'alertas'>('resumen');
  indicadores = signal<Indicadores | null>(null);
  auditorias = signal<Auditoria[]>([]);
  alertas = signal<Alerta[]>([]);
  error = signal('');
  mensaje = signal('');
  busqueda = signal('');
  filtroAlerta = signal<'todas' | EstadoAlerta>('todas');

  modal = signal<null | 'auditoria' | 'alerta'>(null);
  editandoAuditoria = signal<Auditoria | null>(null);
  errorForm = signal('');

  esAdmin = computed(() => this.auth.usuario()?.rol === 'Administrador');

  formAuditoria = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    responsable: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    estado: ['Pendiente', Validators.required],
    fecha: ['', Validators.required],
  });

  formAlerta = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    descripcion: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(500)]],
    prioridad: ['Media', Validators.required],
  });

  kpis = computed(() => {
    const i = this.indicadores();
    return [
      { titulo: 'Alertas activas', valor: i?.alertas.activas ?? 0, icono: '🔔', color: '#dc2626',
        detalle: `${i?.alertas.alta_prioridad_abiertas ?? 0} de prioridad alta abiertas` },
      { titulo: 'Auditorías activas', valor: i?.auditorias.activas ?? 0, icono: '🛡️', color: '#4f46e5',
        detalle: `${i?.auditorias.total ?? 0} registradas` },
      { titulo: 'Auditorías vencidas', valor: i?.auditorias.vencidas ?? 0, icono: '⏰', color: '#f59e0b',
        detalle: 'Sin cerrar y con fecha pasada' },
      { titulo: 'Cumplimiento de auditorías', valor: (i?.auditorias.cumplimiento ?? 0) + '%', icono: '🎯', color: '#16a34a',
        detalle: `${i?.auditorias.cerradas ?? 0} cerradas` },
      { titulo: 'Cumplimiento de actividades', valor: (i?.actividades.cumplimiento ?? 0) + '%', icono: '✅', color: '#0ea5e9',
        detalle: `${i?.actividades.completadas ?? 0} de ${i?.actividades.total ?? 0}` },
    ];
  });

  recientes = computed(() => this.alertas().slice(0, 5));

  auditoriasFiltradas = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    return this.auditorias().filter(a =>
      !q || [a.nombre, a.responsable].some(c => c.toLowerCase().includes(q))
    );
  });

  alertasFiltradas = computed(() => {
    const f = this.filtroAlerta();
    return this.alertas().filter(a => f === 'todas' || a.estado === f);
  });

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.error.set('');
    this.svc.indicadores().subscribe({ next: i => this.indicadores.set(i) });
    this.svc.listarAuditorias().subscribe({
      next: l => this.auditorias.set(l),
      error: e => this.error.set(e.error?.detail ?? 'No se pudieron cargar las auditorías.'),
    });
    this.svc.listarAlertas().subscribe({
      next: l => this.alertas.set(l),
      error: e => this.error.set(e.error?.detail ?? 'No se pudieron cargar las alertas.'),
    });
  }

  // ---------- Auditorías ----------
  abrirAuditoria(a?: Auditoria) {
    this.errorForm.set('');
    this.editandoAuditoria.set(a ?? null);
    this.formAuditoria.reset({
      nombre: a?.nombre ?? '',
      responsable: a?.responsable ?? '',
      estado: a?.estado ?? 'Pendiente',
      fecha: a?.fecha ?? '',
    });
    this.modal.set('auditoria');
  }

  guardarAuditoria() {
    if (this.formAuditoria.invalid) {
      this.formAuditoria.markAllAsTouched();
      return;
    }
    const v = this.formAuditoria.getRawValue();
    const datos = { ...v, estado: v.estado as EstadoAuditoria };
    const a = this.editandoAuditoria();

    const peticion = a
      ? this.svc.actualizarAuditoria(a.id, datos)
      : this.svc.crearAuditoria(datos);

    peticion.subscribe({
      next: () => {
        this.cerrarModal();
        this.cargar();
        this.mostrarMensaje(a ? 'Auditoría actualizada' : 'Auditoría registrada');
      },
      error: e => this.errorForm.set(this.textoError(e)),
    });
  }

  desactivarAuditoria(a: Auditoria) {
    if (!confirm(`¿Desactivar la auditoría "${a.nombre}"?`)) return;
    this.svc.desactivarAuditoria(a.id).subscribe({
      next: () => { this.cargar(); this.mostrarMensaje('Auditoría desactivada'); },
      error: e => this.mostrarMensaje(this.textoError(e)),
    });
  }

  // ---------- Alertas ----------
  abrirAlerta() {
    this.errorForm.set('');
    this.formAlerta.reset({ titulo: '', descripcion: '', prioridad: 'Media' });
    this.modal.set('alerta');
  }

  guardarAlerta() {
    if (this.formAlerta.invalid) {
      this.formAlerta.markAllAsTouched();
      return;
    }
    const v = this.formAlerta.getRawValue();
    this.svc.crearAlerta({ ...v, prioridad: v.prioridad as PrioridadAlerta }).subscribe({
      next: () => {
        this.cerrarModal();
        this.cargar();
        this.mostrarMensaje('Alerta registrada');
      },
      error: e => this.errorForm.set(this.textoError(e)),
    });
  }

  cambiarEstado(a: Alerta, estado: string) {
    this.svc.cambiarEstadoAlerta(a.id, estado as EstadoAlerta).subscribe({
      next: () => { this.cargar(); this.mostrarMensaje('Estado actualizado'); },
      error: e => this.mostrarMensaje(this.textoError(e)),
    });
  }

  desactivarAlerta(a: Alerta) {
    if (!confirm(`¿Desactivar la alerta "${a.titulo}"?`)) return;
    this.svc.desactivarAlerta(a.id).subscribe({
      next: () => { this.cargar(); this.mostrarMensaje('Alerta desactivada'); },
      error: e => this.mostrarMensaje(this.textoError(e)),
    });
  }

  generarAlertas() {
    this.svc.generarAlertas().subscribe({
      next: r => { this.cargar(); this.mostrarMensaje(r.mensaje); },
      error: e => this.mostrarMensaje(this.textoError(e)),
    });
  }

  // ---------- Utilidades ----------
  cerrarModal() {
    this.modal.set(null);
  }

  claseAuditoria(estado: string) {
    return estado === 'Cerrada' ? 'pill on' : estado === 'Activa' ? 'pill info' : 'pill warn';
  }

  clasePrioridad(p: string) {
    return p === 'Alta' ? 'pill off' : p === 'Media' ? 'pill warn' : 'pill info';
  }

  claseEstadoAlerta(e: string) {
    return e === 'Resuelta' ? 'pill on' : e === 'En revisión' ? 'pill warn' : 'pill off';
  }

  vencida(a: Auditoria) {
    return a.estado !== 'Cerrada' && a.fecha < new Date().toISOString().slice(0, 10);
  }

  fechaHora(iso: string) {
    const conZona = /[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + 'Z';
    return new Date(conZona).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
  }

  private textoError(e: any) {
    const d = e.error?.detail;
    return typeof d === 'string' ? d : 'Revisa los datos e inténtalo de nuevo.';
  }

  private mostrarMensaje(texto: string) {
    this.mensaje.set(texto);
    setTimeout(() => this.mensaje.set(''), 3500);
  }
}