import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private auth = inject(Auth);
  private router = inject(Router);

  correo = '';
  contrasena = '';
  empresaId = '';
  error = signal('');
  cargando = signal(false);

  iniciarSesion() {
    if (!this.correo || !this.contrasena || !this.empresaId) {
      this.error.set('Por favor completa todos los campos.');
      return;
    }

    this.error.set('');
    this.cargando.set(true);

    this.auth.login(this.correo, this.contrasena, this.empresaId).subscribe({
      next: () => {
        this.cargando.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: e => {
        this.cargando.set(false);
        this.error.set(
          e.status === 401
            ? 'Correo, contraseña o empresa incorrectos.'
            : 'No se pudo conectar con el servidor.'
        );
      },
    });
  }
}