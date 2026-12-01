import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface PrestamoNuevo {
  idEquipo: number;
  idUsuario: number;
  /** Fecha y hora local, formato "2026-12-01T10:30:00" */
  fechaSalida: string;
}

export interface Prestamo {
  id: number;
  idEquipo: number;
  idUsuario: number;
  fechaSalida: string;
  fechaDevolucion: string | null;
}

@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Prestamos`;

  crear(prestamo: PrestamoNuevo) {
    return this.http.post<Prestamo>(this.base, prestamo);
  }
}