import { Component, computed, inject } from '@angular/core';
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

  private todoElMenu = [
    { ruta: '/dashboard', texto: 'Dashboard' },
    { ruta: '/talento', texto: 'Talento Humano', roles: ['Administrador'] },
    { ruta: '/control', texto: 'Control Interno' },
    { ruta: '/gestion', texto: 'Gestión Documental' },
    { ruta: '/actividades', texto: 'Actividades' },
    { ruta: '/actividades', texto: 'Actividades', icono: '✅' },
    { ruta: '/analisis', texto: 'Análisis', icono: '📈' },
  ];

  menu = computed(() => {
    const rol = this.auth.usuario()?.rol;
    return this.todoElMenu.filter(
      item => !item.roles || (rol && item.roles.includes(rol))
    );
  });

  salir() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}