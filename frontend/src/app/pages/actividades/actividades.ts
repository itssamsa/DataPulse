import { Component, ElementRef, OnDestroy, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { Auth } from '../../core/auth';
import { ActividadesService, ActividadItem } from '../../core/actividades.service';
import { AnalisisService, DistribucionAnalisis, ResumenAnalisis } from '../../core/analisis.service';
import { KpiCard } from '../../shared/kpi-card/kpi-card';

Chart.register(...registerables);

@Component({
  selector: 'app-actividades',
  imports: [FormsModule, ReactiveFormsModule, KpiCard],
  templateUrl: './actividades.html',
  styleUrl: './actividades.css',
})
export class Actividades implements OnInit, OnDestroy {
  private svc = inject(ActividadesService);
  private analisisSvc = inject(AnalisisService);
  private auth = inject(Auth);
  private fb = inject(FormBuilder);

  areas = ['Talento Humano', 'Control Interno', 'Gestión Documental', 'Finanzas', 'Jurídica'];

  vista = signal<'listado' | 'analisis'>('listado');
  resumen = signal<ResumenAnalisis | null>(null);
  distribucion = signal<DistribucionAnalisis | null>(null);

  canvasEstado = viewChild<ElementRef<HTMLCanvasElement>>('canvasEstado');
  canvasArea = viewChild<ElementRef<HTMLCanvasElement>>('canvasArea');
  private graficaEstado?: Chart;
  private graficaArea?: Chart;

  private coloresEstado: Record<string, string> = {
    'Pendiente': '#f59e0b',
    'En progreso': '#0ea5e9',
    'Completada': '#16a34a',
  };

  actividades = signal<ActividadItem[]>([]);
  cargando = signal(false);
  error = signal('');
  busqueda = signal('');
  filtroEstado = signal('');

  mostrarForm = signal(false);
  editando = signal<ActividadItem | null>(null);
  errorForm = signal('');
  mensaje = signal('');

  puedeEditar = computed(() => {
    const rol = this.auth.usuario()?.rol;
    return rol === 'Administrador' || rol === 'Analista';
  });

  esAdmin = computed(() => this.auth.usuario()?.rol === 'Administrador');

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

  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    descripcion: ['', Validators.maxLength(500)],
    area: ['', Validators.required],
    estado: ['Pendiente', Validators.required],
    fecha_inicio: ['', Validators.required],
    fecha_fin: [''],
  });

  filtradas = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    const estado = this.filtroEstado();
    return this.actividades().filter(a =>
      (!estado || a.estado === estado) &&
      (!q || [a.nombre, a.area].some(c => c.toLowerCase().includes(q)))
    );
  });

  constructor() {
    effect(() => {
      const canvas = this.canvasEstado();
      const datos = this.distribucion();
      if (!canvas || !datos) return;

      const etiquetas = Object.keys(datos.actividades_por_estado);
      this.graficaEstado?.destroy();
      this.graficaEstado = new Chart(canvas.nativeElement, {
        type: 'doughnut',
        data: {
          labels: etiquetas,
          datasets: [{
            data: Object.values(datos.actividades_por_estado),
            backgroundColor: etiquetas.map(e => this.coloresEstado[e] ?? '#9ca3af'),
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } },
        },
      });
    });

    effect(() => {
      const canvas = this.canvasArea();
      const datos = this.distribucion();
      if (!canvas || !datos) return;

      this.graficaArea?.destroy();
      this.graficaArea = new Chart(canvas.nativeElement, {
        type: 'bar',
        data: {
          labels: Object.keys(datos.actividades_por_area),
          datasets: [{
            label: 'Actividades',
            data: Object.values(datos.actividades_por_area),
            backgroundColor: '#4f46e5',
            borderRadius: 6,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
        },
      });
    });
  }

  ngOnInit() {
    this.cargar();
  }

  ngOnDestroy() {
    this.graficaEstado?.destroy();
    this.graficaArea?.destroy();
  }

  cargar() {
    this.cargando.set(true);
    this.error.set('');
    this.svc.listar().subscribe({
      next: lista => {
        this.actividades.set(lista);
        this.cargando.set(false);
        this.cargarResumen();
      },
      error: e => {
        this.cargando.set(false);
        this.error.set(e.error?.detail ?? 'No se pudo cargar la lista de actividades.');
      },
    });
  }

  cargarResumen() {
    this.analisisSvc.resumen().subscribe({
      next: r => this.resumen.set(r),
    });
    this.analisisSvc.distribucion().subscribe({
      next: d => this.distribucion.set(d),
    });
  }

  abrirForm(a?: ActividadItem) {
    this.errorForm.set('');
    this.editando.set(a ?? null);
    this.form.reset({
      nombre: a?.nombre ?? '',
      descripcion: a?.descripcion ?? '',
      area: a?.area ?? '',
      estado: a?.estado ?? 'Pendiente',
      fecha_inicio: a?.fecha_inicio ?? '',
      fecha_fin: a?.fecha_fin ?? '',
    });
    this.mostrarForm.set(true);
  }

  cerrarForm() {
    this.mostrarForm.set(false);
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const datos = {
      ...v,
      estado: v.estado as 'Pendiente' | 'En progreso' | 'Completada',
      fecha_fin: v.fecha_fin || null,
    };

    const a = this.editando();
    const peticion = a
      ? this.svc.actualizar(a.id, datos)
      : this.svc.crear(datos);

    peticion.subscribe({
      next: () => {
        this.cerrarForm();
        this.cargar();
        this.mostrarMensaje(a ? 'Actividad actualizada correctamente' : 'Actividad registrada correctamente');
      },
      error: e => {
        const detalle = e.error?.detail;
        this.errorForm.set(
          typeof detalle === 'string' ? detalle : 'Revisa los datos e inténtalo de nuevo.'
        );
      },
    });
  }

  desactivar(a: ActividadItem) {
    if (!confirm(`¿Desactivar la actividad "${a.nombre}"?`)) return;

    this.svc.desactivar(a.id).subscribe({
      next: () => {
        this.cargar();
        this.mostrarMensaje('Actividad desactivada correctamente');
      },
      error: e => this.mostrarMensaje(e.error?.detail ?? 'No se pudo desactivar la actividad'),
    });
  }

  claseEstado(estado: string) {
    return estado === 'Completada' ? 'completada'
         : estado === 'En progreso' ? 'progreso'
         : 'pendiente';
  }

  private mostrarMensaje(texto: string) {
    this.mensaje.set(texto);
    setTimeout(() => this.mensaje.set(''), 3000);
  }
}