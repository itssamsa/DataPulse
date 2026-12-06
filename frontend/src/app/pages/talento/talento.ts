import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { KpiCard } from '../../shared/kpi-card/kpi-card';
import { Auth } from '../../core/auth';
import { UsuariosService, UsuarioItem } from '../../core/usuarios.service';

@Component({
  selector: 'app-talento',
  imports: [FormsModule, ReactiveFormsModule,KpiCard],
  templateUrl: './talento.html',
  styleUrl: './talento.css',
})

export class Talento implements OnInit {
  private auth = inject(Auth);
  private usuariosSvc = inject(UsuariosService);

   private fb = inject(FormBuilder);

  mostrarForm = signal(false); editando = signal<UsuarioItem | null>(null);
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

  usuarios = signal<UsuarioItem[]>([]);
  cargando = signal(false);
  error = signal('');
  busqueda = signal('');
  filtroEstado = signal<'todos' | 'activos' | 'inactivos'>('todos');

  kpis = computed(() => {
  const lista = this.usuarios();
  return [
    
    { titulo: 'Total de usuarios', valor: lista.length, icono: '👥' },
    { titulo: 'Usuarios activos', valor: lista.filter(u => u.estado).length, icono: '✅' },
    { titulo: 'Usuarios inactivos', valor: lista.filter(u => !u.estado).length, icono: '⛔' },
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

  documentos = ['📄 Contrato laboral', '📄 Afiliación EPS', '📄 Afiliación ARL'];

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