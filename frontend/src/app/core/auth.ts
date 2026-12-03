import { Injectable, signal } from '@angular/core';

interface Credencial {
  usuario: string;
  contrasena: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly usuarios: Credencial[] = [
    { usuario: 'admin', contrasena: '1234' },
    { usuario: 'juan', contrasena: 'abcd' },
  ];

  private readonly _logueado = signal(sessionStorage.getItem('sesion') === '1');
  readonly logueado = this._logueado.asReadonly();

  login(usuario: string, contrasena: string): boolean {
    const ok = this.usuarios.some(
      u => u.usuario === usuario && u.contrasena === contrasena
    );
    if (ok) {
      sessionStorage.setItem('sesion', '1');
      this._logueado.set(true);
    }
    return ok;
  }

  logout(): void {
    sessionStorage.removeItem('sesion');
    this._logueado.set(false);
  }
}