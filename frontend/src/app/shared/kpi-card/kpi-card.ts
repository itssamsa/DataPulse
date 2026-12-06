import { Component, input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  templateUrl: './kpi-card.html',
  styleUrl: './kpi-card.css',
})
export class KpiCard {
  titulo = input.required<string>();
  valor = input.required<string | number>();
  icono = input<string>('📊');
  color = input<string>('#4f46e5');
  detalle = input<string>('');
}