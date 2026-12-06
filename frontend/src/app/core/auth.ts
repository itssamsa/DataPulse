import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

export interface UsuarioSesion {
  cedula: string;
  nombre: string;
  correo: string;
  rol: 'Administrador' | 'Analista' | 'Usuario general';
  empresa_id: string;
  estado: boolean;
}

interface RespuestaLogin {
  access_token: string;
  usuario: UsuarioSesion;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  private api = 'http://localhost:8000';

  private readonly _token = signal<string | null>(sessionStorage.getItem('token'));
  private readonly _usuario = signal<UsuarioSesion | null>(
    JSON.parse(sessionStorage.getItem('usuario') ?? 'null')
  );

  readonly usuario = this._usuario.asReadonly();
  readonly logueado = computed(() => !!this._token());

  get token() {
    return this._token();
  }

  login(correo: string, password: string, empresaId: string) {
    return this.http
      .post<RespuestaLogin>(`${this.api}/login`, {
        correo,
        password,
        empresa_id: empresaId,
      })
      .pipe(
        tap(r => {
          sessionStorage.setItem('token', r.access_token);
          sessionStorage.setItem('usuario', JSON.stringify(r.usuario));
          this._token.set(r.access_token);
          this._usuario.set(r.usuario);
        })
      );
  }

  logout(): void {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('usuario');
    this._token.set(null);
    this._usuario.set(null);
  }
}