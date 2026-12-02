import { Injectable, signal } from '@angular/core';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
} from '@microsoft/signalr';
import { environment } from '../../environments/environment';

export interface AvisoLab {
  tipo: 'prestamo' | 'devolucion' | 'falla';
  texto: string;
  hora: string;
}

@Injectable({ providedIn: 'root' })
export class LabHubService {
  readonly estado = signal<'conectando' | 'conectado' | 'reconectando' | 'cerrado' | 'error'>('cerrado');
  readonly avisos = signal<AvisoLab[]>([]);
  private conexion?: HubConnection;
  private arranque?: Promise<void>;

  iniciar(): Promise<void> {
    if (this.conexion?.state === HubConnectionState.Connected) return Promise.resolve();
    if (this.arranque) return this.arranque;

    const conexion = new HubConnectionBuilder()
      .withUrl(environment.hubURL)
      .withAutomaticReconnect()
      .build();

    conexion.on('PrestamoSolicitado', (dato: { idEquipo?: number; id?: number }) => {
      this.agregar('prestamo', `Préstamo #${dato.id ?? ''} del equipo ${dato.idEquipo ?? ''}.`);
    });
    conexion.on('EquipoDevuelto', (dato: { idEquipo?: number; id?: number }) => {
      this.agregar('devolucion', `Devolución #${dato.id ?? ''} del equipo ${dato.idEquipo ?? ''}.`);
    });
    conexion.on('FallaCritica', (dato: { descripcion?: string; categoriaFalla?: string }) => {
      this.agregar('falla', `Falla crítica (${dato.categoriaFalla ?? 'sin tipo'}): ${dato.descripcion ?? ''}`);
    });

    conexion.onreconnecting(() => this.estado.set('reconectando'));
    conexion.onreconnected(() => this.estado.set('conectado'));
    conexion.onclose((error) => this.estado.set(error ? 'error' : 'cerrado'));

    this.conexion = conexion;
    this.estado.set('conectando');
    this.arranque = conexion
      .start()
      .then(() => this.estado.set('conectado'))
      .catch(() => {
        this.estado.set('error');
        this.arranque = undefined;
      });
    return this.arranque;
  }

  private agregar(tipo: AvisoLab['tipo'], texto: string): void {
    const hora = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    this.avisos.update((lista) => [{ tipo, texto, hora }, ...lista].slice(0, 30));
  }
}
