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

  usuario = this.auth.usuario;

  iniciales = computed(() => {
    const nombre = this.usuario()?.nombre ?? '';
    return nombre
      .split(' ')
      .filter(p => p)
      .slice(0, 2)
      .map(p => p[0].toUpperCase())
      .join('');
  });

  private todoElMenu = [
    { ruta: '/dashboard', texto: 'Dashboard', icono: '🏠' },
    { ruta: '/actividades', texto: 'Actividades', icono: '✅' },
    { ruta: '/talento', texto: 'Talento Humano', icono: '👥', roles: ['Administrador'] },
    { ruta: '/control', texto: 'Control Interno', icono: '🛡️' },
    { ruta: '/gestion', texto: 'Gestión Documental', icono: '📁' },
    { ruta: '/reportes', texto: 'Reportes', icono: '📑' },
  ];

  menu = computed(() => {
    const rol = this.usuario()?.rol;
    return this.todoElMenu.filter(
      item => !item.roles || (rol && item.roles.includes(rol))
    );
  });

  salir() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}