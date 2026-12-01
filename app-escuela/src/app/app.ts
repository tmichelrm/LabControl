import { Component, inject, signal } from '@angular/core';
import { TemaService } from './Servicios/tema';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
//import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly tema = inject(TemaService);
  protected readonly title = signal('app-escuela');
}
