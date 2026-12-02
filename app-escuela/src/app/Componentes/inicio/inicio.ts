import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LabHubService } from '../../Servicios/lab-hub';

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio implements OnInit {
  protected readonly hub = inject(LabHubService);

  ngOnInit(): void {
    void this.hub.iniciar();
  }

  protected textoEstado(): string {
    const textos = {
      conectando: 'Conectando…',
      conectado: 'Conectado',
      reconectando: 'Reconectando…',
      cerrado: 'Desconectado',
      error: 'Error de conexión',
    };
    return textos[this.hub.estado()];
  }
}
