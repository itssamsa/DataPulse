import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Auth } from '../../core/auth';
import { FormatoReporte, ReporteHistorial, ReportesService } from '../../core/reportes.service';

@Component({
  selector: 'app-reportes',
  imports: [],
  templateUrl: './reportes.html',
  styleUrl: './reportes.css',
})
export class Reportes implements OnInit {
  private svc = inject(ReportesService);
  private auth = inject(Auth);

  historial = signal<ReporteHistorial[]>([]);
  generando = signal<FormatoReporte | null>(null);
  descargando = signal<string | null>(null);
  mensaje = signal('');
  error = signal('');

  // Solo Administrador y Analista pueden generar (regla del backend)
  puedeGenerar = computed(() => {
    const rol = this.auth.usuario()?.rol;
    return rol === 'Administrador' || rol === 'Analista';
  });

  ngOnInit() {
    this.cargarHistorial();
  }

  cargarHistorial() {
    this.svc.historial().subscribe({
      next: l => this.historial.set(l),
      error: () => this.error.set('No se pudo cargar el historial de reportes.'),
    });
  }

  generar(formato: FormatoReporte) {
    this.error.set('');
    this.generando.set(formato);
    this.svc.generar(formato).subscribe({
      next: blob => {
        this.guardarArchivo(blob, `reporte_usuarios.${this.extension(formato)}`);
        this.generando.set(null);
        this.mostrarMensaje(`Reporte ${formato === 'excel' ? 'Excel' : 'PDF'} generado y descargado`);
        this.cargarHistorial();
      },
      error: e => {
        this.generando.set(null);
        this.error.set(
          e.status === 403
            ? 'No tienes permisos para generar reportes.'
            : 'No se pudo generar el reporte. Inténtalo de nuevo.'
        );
      },
    });
  }

  descargar(r: ReporteHistorial) {
    this.descargando.set(r.id);
    this.svc.descargar(r.id).subscribe({
      next: blob => {
        this.guardarArchivo(blob, `reporte_usuarios.${this.extension(r.formato)}`);
        this.descargando.set(null);
        this.mostrarMensaje('Descarga completada');
      },
      error: e => {
        this.descargando.set(null);
        this.error.set(
          e.status === 404
            ? 'El archivo ya no está disponible en el servidor.'
            : 'No se pudo descargar el reporte.'
        );
      },
    });
  }

  fechaHora(iso: string) {
    const conZona = /[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + 'Z';
    return new Date(conZona).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  }

  extension(formato: FormatoReporte) {
    return formato === 'excel' ? 'xlsx' : 'pdf';
  }

  private guardarArchivo(blob: Blob, nombre: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
  }

  private mostrarMensaje(texto: string) {
    this.mensaje.set(texto);
    setTimeout(() => this.mensaje.set(''), 3500);
  }
}