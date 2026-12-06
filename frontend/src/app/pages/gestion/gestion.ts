import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../../core/auth';
import { KpiCard } from '../../shared/kpi-card/kpi-card';
import {
  Carpeta, DocumentoItem, DocumentosService, EstadoDocumento, IndicadoresDocumentos,
} from '../../core/documentos.service';

const TAMANO_MAXIMO = 10 * 1024 * 1024;

@Component({
  selector: 'app-gestion',
  imports: [FormsModule, ReactiveFormsModule, KpiCard],
  templateUrl: './gestion.html',
  styleUrl: './gestion.css',
})
export class Gestion implements OnInit {
  private svc = inject(DocumentosService);
  private auth = inject(Auth);
  private fb = inject(FormBuilder);

  carpetas: { clave: Carpeta; icono: string }[] = [
    { clave: 'General', icono: '📁' },
    { clave: 'Contratos', icono: '📁' },
    { clave: 'Afiliaciones', icono: '📁' },
    { clave: 'Finanzas', icono: '📁' },
    { clave: 'Proyectos', icono: '📁' },
    { clave: 'Fotos', icono: '🖼️' },
  ];
  estados: EstadoDocumento[] = ['Activo', 'En revisión', 'Archivado'];

  documentos = signal<DocumentoItem[]>([]);
  indicadores = signal<IndicadoresDocumentos | null>(null);
  carpetaActiva = signal<'todas' | 'mis' | Carpeta>('todas');
  busqueda = signal('');
  error = signal('');
  mensaje = signal('');

  modalAbierto = signal(false);
  editando = signal<DocumentoItem | null>(null);
  errorForm = signal('');
  archivoSeleccionado = signal<File | null>(null);
  guardando = signal(false);
  descargando = signal<string | null>(null);

  puedeEditar = computed(() => {
    const rol = this.auth.usuario()?.rol;
    return rol === 'Administrador' || rol === 'Analista';
  });
  esAdmin = computed(() => this.auth.usuario()?.rol === 'Administrador');

  form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    area: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    carpeta: ['General', Validators.required],
    estado: ['Activo', Validators.required],
    descripcion: ['', Validators.maxLength(500)],
  });

  kpis = computed(() => {
    const i = this.indicadores();
    return [
      { titulo: 'Total documentos', valor: i?.total ?? 0, icono: '📚', color: '#4f46e5', detalle: 'Registrados en la empresa' },
      { titulo: 'Activos', valor: i?.activos ?? 0, icono: '📂', color: '#16a34a', detalle: 'En uso' },
      { titulo: 'En revisión', valor: i?.en_revision ?? 0, icono: '🔍', color: '#f59e0b', detalle: 'Pendientes de aprobación' },
      { titulo: 'Archivados', valor: i?.archivados ?? 0, icono: '🗄️', color: '#64748b', detalle: 'Fuera de uso' },
    ];
  });

  miCedula = computed(() => this.auth.usuario()?.cedula ?? '');
  conteoMis = computed(() => this.documentos().filter(d => d.creado_por === this.miCedula()).length);

  conteoCarpeta(c: Carpeta) {
    return this.documentos().filter(d => d.carpeta === c).length;
  }

  filtrados = computed(() => {
    const carpeta = this.carpetaActiva();
    const q = this.busqueda().toLowerCase().trim();
    return this.documentos().filter(d => {
      if (carpeta === 'mis' && d.creado_por !== this.miCedula()) return false;
      if (carpeta !== 'todas' && carpeta !== 'mis' && d.carpeta !== carpeta) return false;
      return !q || [d.codigo, d.nombre, d.area].some(c => c.toLowerCase().includes(q));
    });
  });

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.error.set('');
    this.svc.indicadores().subscribe({ next: i => this.indicadores.set(i) });
    this.svc.listar().subscribe({
      next: l => this.documentos.set(l),
      error: e => this.error.set(e.error?.detail ?? 'No se pudieron cargar los documentos.'),
    });
  }

  abrir(d?: DocumentoItem) {
    this.errorForm.set('');
    this.archivoSeleccionado.set(null);
    this.editando.set(d ?? null);
    this.form.reset({
      nombre: d?.nombre ?? '',
      area: d?.area ?? '',
      carpeta: d?.carpeta ?? 'General',
      estado: d?.estado ?? 'Activo',
      descripcion: d?.descripcion ?? '',
    });
    this.modalAbierto.set(true);
  }

  cerrar() {
    this.modalAbierto.set(false);
  }

  onArchivo(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.errorForm.set('');
    if (archivo && archivo.size > TAMANO_MAXIMO) {
      this.errorForm.set('El archivo supera el máximo de 10 MB.');
      input.value = '';
      this.archivoSeleccionado.set(null);
      return;
    }
    this.archivoSeleccionado.set(archivo);
  }

  guardar() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const datos = { ...v, carpeta: v.carpeta as Carpeta, estado: v.estado as EstadoDocumento };
    const d = this.editando();
    this.guardando.set(true);
    this.errorForm.set('');

    const fallo = (e: any) => {
      this.guardando.set(false);
      this.errorForm.set(this.textoError(e));
    };

    if (d) {
      this.svc.actualizar(d.id, datos).subscribe({
        next: () => this.subirYTerminar(d.id, 'Documento actualizado'),
        error: fallo,
      });
    } else {
      this.svc.crear(datos).subscribe({
        next: r => this.subirYTerminar(r.id, 'Documento registrado'),
        error: fallo,
      });
    }
  }

  private subirYTerminar(id: string, textoExito: string) {
    const archivo = this.archivoSeleccionado();
    if (!archivo) {
      this.terminarGuardado(textoExito);
      return;
    }
    this.svc.subirArchivo(id, archivo).subscribe({
      next: () => this.terminarGuardado(textoExito + ' con archivo adjunto'),
      error: e => {
        // El documento sí se guardó; solo falló el archivo
        this.guardando.set(false);
        this.cargar();
        this.errorForm.set('El documento se guardó, pero el archivo falló: ' + this.textoError(e));
      },
    });
  }

  private terminarGuardado(texto: string) {
    this.guardando.set(false);
    this.cerrar();
    this.cargar();
    this.mostrarMensaje(texto);
  }

  descargar(d: DocumentoItem) {
    this.descargando.set(d.id);
    this.svc.descargarArchivo(d.id).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = d.archivo_nombre ?? `documento_${d.codigo}`;
        a.click();
        URL.revokeObjectURL(url);
        this.descargando.set(null);
        this.mostrarMensaje('Descarga completada');
      },
      error: () => {
        this.descargando.set(null);
        this.mostrarMensaje('No se pudo descargar el archivo');
      },
    });
  }

  cambiarEstado(d: DocumentoItem, estado: EstadoDocumento) {
    this.svc.actualizar(d.id, {
      nombre: d.nombre, area: d.area, carpeta: d.carpeta,
      estado, descripcion: d.descripcion ?? '',
    }).subscribe({
      next: () => { this.cargar(); this.mostrarMensaje(`Documento marcado como ${estado}`); },
      error: e => this.mostrarMensaje(this.textoError(e)),
    });
  }

  desactivar(d: DocumentoItem) {
    if (!confirm(`¿Desactivar el documento "${d.nombre}"?`)) return;
    this.svc.desactivar(d.id).subscribe({
      next: () => { this.cargar(); this.mostrarMensaje('Documento desactivado'); },
      error: e => this.mostrarMensaje(this.textoError(e)),
    });
  }

  claseEstado(e: string) {
    return e === 'Activo' ? 'pill on' : e === 'En revisión' ? 'pill warn' : 'pill gris';
  }

  fecha(iso: string) {
    const conZona = /[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + 'Z';
    return new Date(conZona).toLocaleDateString('es-CO', { dateStyle: 'medium' });
  }

  tamano(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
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