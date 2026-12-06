import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type EstadoDocumento = 'Activo' | 'En revisión' | 'Archivado';
export type Carpeta = 'General' | 'Contratos' | 'Afiliaciones' | 'Finanzas' | 'Proyectos' | 'Fotos';

export interface DocumentoItem {
  id: string;
  codigo: string;
  nombre: string;
  area: string;
  carpeta: Carpeta;
  estado: EstadoDocumento;
  descripcion: string;
  creado_por: string;
  creado_por_nombre: string;
  fecha_creacion: string;
  archivo_nombre: string | null;
  archivo_tamano: number;
}

export interface DocumentoForm {
  nombre: string;
  area: string;
  carpeta: Carpeta;
  estado: EstadoDocumento;
  descripcion: string;
}

export interface IndicadoresDocumentos {
  total: number;
  activos: number;
  en_revision: number;
  archivados: number;
}

@Injectable({ providedIn: 'root' })
export class DocumentosService {
  private http = inject(HttpClient);
  private api = 'http://localhost:8000';

  listar() {
    return this.http.get<DocumentoItem[]>(`${this.api}/documentos`);
  }
  indicadores() {
    return this.http.get<IndicadoresDocumentos>(`${this.api}/documentos/indicadores`);
  }
  crear(d: DocumentoForm) {
    return this.http.post<{ mensaje: string; id: string; codigo: string }>(`${this.api}/documentos`, d);
  }
  actualizar(id: string, d: DocumentoForm) {
    return this.http.put(`${this.api}/documentos/${id}`, d);
  }
  desactivar(id: string) {
    return this.http.delete(`${this.api}/documentos/${id}`);
  }
  subirArchivo(id: string, archivo: File) {
    const datos = new FormData();
    datos.append('archivo', archivo);
    return this.http.post(`${this.api}/documentos/${id}/archivo`, datos);
  }
  descargarArchivo(id: string) {
    return this.http.get(`${this.api}/documentos/${id}/archivo`, { responseType: 'blob' });
  }
}