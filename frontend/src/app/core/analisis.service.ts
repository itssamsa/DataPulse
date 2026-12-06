import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export interface ResumenAnalisis {
  usuarios_activos: number;
  actividades_pendientes: number;
  actividades_en_progreso: number;
  actividades_completadas: number;
  total_actividades: number;
  nivel_cumplimiento: number;
}

export interface DistribucionAnalisis {
  actividades_por_estado: Record<string, number>;
  actividades_por_area: Record<string, number>;
}

export interface PuntoTendencia {
  fecha: string;
  creadas: number;
  pendientes: number;
  en_progreso: number;
  completadas: number;
}

export interface FiltrosAnalisis {
  fecha_inicio?: string;
  fecha_fin?: string;
  area?: string;
  estado?: string;
}

@Injectable({ providedIn: 'root' })
export class AnalisisService {
  private http = inject(HttpClient);
  private api = 'http://localhost:8000';

  resumen() {
    return this.http.get<ResumenAnalisis>(`${this.api}/analisis/resumen`);
  }

  distribucion() {
    return this.http.get<DistribucionAnalisis>(`${this.api}/analisis/actividades`);
  }

  tendencias() {
    return this.http.get<{ tendencias: PuntoTendencia[] }>(`${this.api}/analisis/tendencias`);
  }

  filtrar(f: FiltrosAnalisis) {
    let params = new HttpParams();
    if (f.fecha_inicio) params = params.set('fecha_inicio', f.fecha_inicio);
    if (f.fecha_fin) params = params.set('fecha_fin', f.fecha_fin);
    if (f.area) params = params.set('area', f.area);
    if (f.estado) params = params.set('estado', f.estado);
    return this.http.get<{ total: number; actividades: any[] }>(
      `${this.api}/analisis/filtrar`,
      { params }
    );
  }
}