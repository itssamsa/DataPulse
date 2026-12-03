import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from '../../core/auth';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
})
export class Shell {
  private auth = inject(Auth);
  private router = inject(Router);

  menu = [
    { ruta: '/dashboard', texto: 'Dashboard' },
    { ruta: '/talento', texto: 'Talento Humano' },
    { ruta: '/control', texto: 'Control Interno' },
    { ruta: '/gestion', texto: 'Gestión Documental' },
  ];

  salir() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}