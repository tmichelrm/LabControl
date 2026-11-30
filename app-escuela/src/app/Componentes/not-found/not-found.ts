import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-not-found',
  styleUrl: './not-found.css',
  template: `
    <div class="text-center py-5">
      <h1 class="display-1 fw-bold text-primary">404</h1>
      <p class="fs-4 mb-1">Pagina no encontrada</p>
      <p class="text-body-secondary mbb-4">La direccion que buscas no existe o fue movida</p>
      <a routerLink="/">Volver al inicio</a>
    </div>
  `,
})
export class NotFound {}
