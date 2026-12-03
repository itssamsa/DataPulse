import { Component, input } from '@angular/core';

@Component({
  selector: 'app-kpi-card',
  templateUrl: './kpi-card.html',
})
export class KpiCard {
  titulo = input.required<string>();
  valor = input.required<string | number>();
}