import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface UsuarioItem {
  cedula: string;
  nombre: string;
  correo: string;
  rol: 'Administrador' | 'Analista' | 'Usuario general';
  empresa_id: string;
  estado: boolean;
}

export interface UsuarioForm {
  cedula: string;
  nombre: string;
  correo: string;
  password?: string;
  rol: string;
  estado: boolean;
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private http = inject(HttpClient);
  private api = 'http://localhost:8000';

  listar(empresaId: string) {
    return this.http.get<UsuarioItem[]>(`${this.api}/usuarios/empresa/${empresaId}`);
  }

  crear(empresaId: string, datos: UsuarioForm) {
    return this.http.post(`${this.api}/usuarios`, { ...datos, empresa_id: empresaId });
  }

  actualizar(empresaId: string, cedulaOriginal: string, datos: UsuarioForm) {
  return this.http.put(`${this.api}/usuarios/${empresaId}/${cedulaOriginal}`, {
    ...datos,
    empresa_id: empresaId,
  });
}

  desactivar(empresaId: string, cedula: string) {
    return this.http.delete(`${this.api}/usuarios/${empresaId}/${cedula}`);
  }
}