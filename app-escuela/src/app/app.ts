import { Component, OnInit, inject, signal } from '@angular/core';
import { TemaService } from './Servicios/tema';
import { LabHubService } from './Servicios/lab-hub';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './Servicios/auth';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit {
  protected readonly tema = inject(TemaService);
  private readonly hub = inject(LabHubService);
  protected readonly title = signal('app-escuela');
  protected readonly auth = inject(AuthService);

  ngOnInit(): void {
    void this.hub.iniciar();
  }
}