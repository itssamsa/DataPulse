import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);

  usuario = '';
  contrasena = '';
  error = signal('');

  iniciarSesion() {
    if (!this.usuario || !this.contrasena) {
      this.error.set('Por favor completa todos los campos.');
      return;
    }
    if (this.auth.login(this.usuario, this.contrasena)) {
      this.router.navigate(['/dashboard']);
    } else {
      this.error.set('Usuario o contraseña incorrectos.');
    }
  }
}