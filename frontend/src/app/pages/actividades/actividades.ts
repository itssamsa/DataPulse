import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../core/auth';
import { ActividadesService, ActividadItem } from '../../core/actividades.service';

@Component({
  selector: 'app-actividades',
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './actividades.html',
  styleUrl: './actividades.css',
})
export class Actividades implements OnInit {
  private svc = inject(ActividadesService);
  private auth = inject(Auth);
  private fb = inject(FormBuilder);

  areas = ['Talento Humano', 'Control Interno', 'Gestión Documental', 'Finanzas', 'Jurídica'];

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