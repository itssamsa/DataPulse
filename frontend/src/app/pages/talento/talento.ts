import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { KpiCard } from '../../shared/kpi-card/kpi-card';
import { Auth } from '../../core/auth';
import { UsuariosService, UsuarioItem } from '../../core/usuarios.service';
import { ActividadesService, ActividadItem } from '../../core/actividades.service';

@Component({
  selector: 'app-talento',
  imports: [FormsModule, ReactiveFormsModule, KpiCard],
  templateUrl: './talento.html',
  styleUrl: './talento.css',
})
export class Talento implements OnInit {
  private auth = inject(Auth);
  private usuariosSvc = inject(UsuariosService);
  private actividadesSvc = inject(ActividadesService);
  private fb = inject(FormBuilder);

  usuarios = signal<UsuarioItem[]>([]);
  actividades = signal<ActividadItem[]>([]);
  cargando = signal(false);
  error = signal('');
  busqueda = signal('');
  filtroEstado = signal<'todos' | 'activos' | 'inactivos'>('todos');

  mostrarForm = signal(false);
  editando = signal<UsuarioItem | null>(null);
  errorForm = signal('');
  mensaje = signal('');

  form = this.fb.nonNullable.group({
    cedula: ['', Validators.required],
    nombre: ['', Validators.required],
    correo: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rol: ['Usuario general', Validators.required],
    estado: [true],
  });

  kpis = computed(() => {
    const lista = this.usuarios();
    const total = lista.length;
    const activos = lista.filter(u => u.estado).length;
    const inactivos = total - activos;
    const porcentaje = total > 0 ? Math.round((activos / total) * 100) : 0;

    return [
      { titulo: 'Total de usuarios', valor: total, icono: '👥', color: '#4f46e5', detalle: 'Registrados en tu empresa' },
      { titulo: 'Usuarios activos', valor: activos, icono: '✅', color: '#16a34a', detalle: `${porcentaje}% del total` },
      { titulo: 'Usuarios inactivos', valor: inactivos, icono: '⛔', color: '#dc2626', detalle: 'Sin acceso al sistema' },
    ];
  });

  filtrados = computed(() => {
    const q = this.busqueda().toLowerCase();
    const f = this.filtroEstado();
    return this.usuarios().filter(u =>
      (f === 'todos' || (f === 'activos' ? u.estado : !u.estado)) &&
      [u.cedula, u.nombre, u.correo, u.rol].some(c => c.toLowerCase().includes(q))
    );
  });

  // Personal por rol (solo usuarios activos)
  porRol = computed(() => {
    const activos = this.usuarios().filter(u => u.estado);
    const total = activos.length;
    return ['Administrador', 'Analista', 'Usuario general'].map(rol => {
      const cantidad = activos.filter(u => u.rol === rol).length;
      return {
        rol,
        clase: this.claseRol(rol),
        cantidad,
        porcentaje: total > 0 ? Math.round((cantidad / total) * 100) : 0,
      };
    });
  });

  // Actividades registradas por cada usuario
  actividadesPorUsuario = computed(() => {
    const lista = this.actividades();
    return this.usuarios()
      .map(u => ({
        nombre: u.nombre,
        rol: u.rol,
        cantidad: lista.filter(a => a.creado_por === u.cedula).length,
      }))
      .filter(x => x.cantidad > 0)
      .sort((a, b) => b.cantidad - a.cantidad);
  });

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    const empresaId = this.auth.usuario()?.empresa_id;
    if (!empresaId) {
      this.error.set('No se encontró la empresa de la sesión.');
      return;
    }

    this.cargando.set(true);
    this.error.set('');

    this.usuariosSvc.listar(empresaId).subscribe({
      next: lista => {
        this.usuarios.set(lista);
        this.cargando.set(false);
      },
      error: e => {
        this.cargando.set(false);
        this.error.set(e.error?.detail ?? 'No se pudo cargar la lista de usuarios.');
      },
    });

    this.actividadesSvc.listar().subscribe({
      next: lista => this.actividades.set(lista),
    });
  }

  iniciales(nombre: string) {
    return nombre.split(' ').filter(p => p).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }

  claseRol(rol: string) {
    return rol === 'Administrador' ? 'admin' : rol === 'Analista' ? 'analista' : 'general';
  }

  abrirForm(u?: UsuarioItem) {
    this.errorForm.set('');
    this.editando.set(u ?? null);
    this.form.reset({
      cedula: u?.cedula ?? '',
      nombre: u?.nombre ?? '',
      correo: u?.correo ?? '',
      password: '',
      rol: u?.rol ?? 'Usuario general',
      estado: u?.estado ?? true,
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

    const empresaId = this.auth.usuario()?.empresa_id;
    if (!empresaId) return;

    const u = this.editando();
    const datos = this.form.getRawValue();

    const peticion = u
      ? this.usuariosSvc.actualizar(empresaId, u.cedula, datos)
      : this.usuariosSvc.crear(empresaId, datos);

    peticion.subscribe({
      next: () => {
        this.cerrarForm();
        this.cargar();
        this.mostrarMensaje(u ? 'Usuario actualizado correctamente' : 'Usuario creado correctamente');
      },
      error: e => {
        const detalle = e.error?.detail;
        this.errorForm.set(
          typeof detalle === 'string' ? detalle : 'Revisa los datos e inténtalo de nuevo.'
        );
      },
    });
  }

  desactivar(u: UsuarioItem) {
    const sesion = this.auth.usuario();
    if (!sesion?.empresa_id) return;

    if (u.cedula === sesion.cedula) {
      this.mostrarMensaje('No puedes desactivar tu propia cuenta');
      return;
    }

    if (!confirm(`¿Desactivar a ${u.nombre}?`)) return;

    this.usuariosSvc.desactivar(sesion.empresa_id, u.cedula).subscribe({
      next: () => {
        this.cargar();
        this.mostrarMensaje('Usuario desactivado correctamente');
      },
      error: e => this.mostrarMensaje(e.error?.detail ?? 'No se pudo desactivar el usuario'),
    });
  }

  private mostrarMensaje(texto: string) {
    this.mensaje.set(texto);
    setTimeout(() => this.mensaje.set(''), 3000);
  }
}