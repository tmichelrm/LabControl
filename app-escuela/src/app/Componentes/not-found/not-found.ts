import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-not-found',
  styleUrl: './not-found.css',
  template: `
    <section class="lc-page vacio">
      <p class="vacio__codigo">404</p>
      <h1>Página no encontrada</h1>
      <p>La dirección que busca no existe o fue movida.</p>
      <a class="lc-btn lc-btn--primary" routerLink="/">Volver al inicio</a>
    </section>
  `,
})
export class NotFound {}
