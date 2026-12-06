import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type EstadoAuditoria = 'Pendiente' | 'Activa' | 'Cerrada';
export type PrioridadAlerta = 'Alta' | 'Media' | 'Baja';
export type EstadoAlerta = 'Activa' | 'En revisión' | 'Resuelta';

export interface Auditoria {
  id: string;
  nombre: string;
  responsable: string;
  estado: EstadoAuditoria;
  fecha: string;
  creado_por: string;
  fecha_creacion: string;
}

export interface AuditoriaForm {
  nombre: string;
  responsable: string;
  estado: EstadoAuditoria;
  fecha: string;
}

export interface Alerta {
  id: string;
  titulo: string;
  descripcion: string;
  prioridad: PrioridadAlerta;
  estado: EstadoAlerta;
  origen: string;
  creado_por: string;
  fecha_creacion: string;
}

export interface AlertaForm {
  titulo: string;
  descripcion: string;
  prioridad: PrioridadAlerta;
}

export interface Indicadores {
  auditorias: {
    total: number; activas: number; cerradas: number;
    pendientes: number; vencidas: number; cumplimiento: number;
  };
  alertas: {
    activas: number; en_revision: number; resueltas: number;
    alta_prioridad_abiertas: number;
  };
  actividades: { total: number; completadas: number; cumplimiento: number };
}

@Injectable({ providedIn: 'root' })
export class ControlService {
  private http = inject(HttpClient);
  private api = 'http://localhost:8000';

  indicadores() {
    return this.http.get<Indicadores>(`${this.api}/indicadores`);
  }

  listarAuditorias() {
    return this.http.get<Auditoria[]>(`${this.api}/auditorias`);
  }
  crearAuditoria(d: AuditoriaForm) {
    return this.http.post(`${this.api}/auditorias`, d);
  }
  actualizarAuditoria(id: string, d: AuditoriaForm) {
    return this.http.put(`${this.api}/auditorias/${id}`, d);
  }
  desactivarAuditoria(id: string) {
    return this.http.delete(`${this.api}/auditorias/${id}`);
  }

  listarAlertas() {
    return this.http.get<Alerta[]>(`${this.api}/alertas`);
  }
  crearAlerta(d: AlertaForm) {
    return this.http.post(`${this.api}/alertas`, d);
  }
  cambiarEstadoAlerta(id: string, estado: EstadoAlerta) {
    return this.http.put(`${this.api}/alertas/${id}/estado`, { estado });
  }
  desactivarAlerta(id: string) {
    return this.http.delete(`${this.api}/alertas/${id}`);
  }
  generarAlertas() {
    return this.http.post<{ mensaje: string; alertas_creadas: number }>(
      `${this.api}/alertas/generar`, {}
    );
  }
}