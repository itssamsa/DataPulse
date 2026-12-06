import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type FormatoReporte = 'excel' | 'pdf';

export interface ReporteHistorial {
  id: string;
  empresa_id: string;
  usuario_cedula: string;
  usuario_nombre: string;
  formato: FormatoReporte;
  fecha_generacion: string;
  nombre_archivo: string;
}

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private http = inject(HttpClient);
  private api = 'http://localhost:8000';

  generar(formato: FormatoReporte) {
    return this.http.get(`${this.api}/reportes/usuarios`, {
      params: { formato },
      responseType: 'blob',
    });
  }

  historial() {
    return this.http.get<ReporteHistorial[]>(`${this.api}/reportes/historial`);
  }

  descargar(id: string) {
    return this.http.get(`${this.api}/reportes/historial/${id}/descargar`, {
      responseType: 'blob',
    });
  }
}