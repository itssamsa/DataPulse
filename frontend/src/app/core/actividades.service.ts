import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type EstadoActividad = 'Pendiente' | 'En progreso' | 'Completada';

export interface ActividadItem {
  id: string;
  nombre: string;
  descripcion: string;
  area: string;
  estado: EstadoActividad;
  fecha_inicio: string;
  fecha_fin: string | null;
  creado_por: string;
  fecha_creacion: string;
}

export interface ActividadForm {
  nombre: string;
  descripcion: string;
  area: string;
  estado: EstadoActividad;
  fecha_inicio: string;
  fecha_fin: string | null;
}

export interface ResumenAnalisis {
  usuarios_activos: number;
  actividades_pendientes: number;
  actividades_en_progreso: number;
  actividades_completadas: number;
  total_actividades: number;
  nivel_cumplimiento: number;
}

@Injectable({ providedIn: 'root' })
export class ActividadesService {
  private http = inject(HttpClient);
  private api = 'http://localhost:8000';

  listar() {
    return this.http.get<ActividadItem[]>(`${this.api}/actividades`);
  }

  crear(datos: ActividadForm) {
    return this.http.post(`${this.api}/actividades`, datos);
  }

  actualizar(id: string, datos: ActividadForm) {
    return this.http.put(`${this.api}/actividades/${id}`, datos);
  }

  desactivar(id: string) {
    return this.http.delete(`${this.api}/actividades/${id}`);
  }

  resumen() {
    return this.http.get<ResumenAnalisis>(`${this.api}/analisis/resumen`);
  }
}