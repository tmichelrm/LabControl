import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export const DIAS_PRESTAMO = 3;   // mismo valor que DiasPrestamo en el API

export interface PrestamoNuevo {
  idEquipo: number;
  idUsuario: number;
  fechaSalida: string;
}

export interface Prestamo {
  id: number;
  idEquipo: number;
  idUsuario: number;
  fechaSalida: string;
  fechaLimite: string;
  fechaDevolucion: string | null;
  perdido: boolean;
  sancion: number | null;
  idEquipoNavigation?: { nombre: string; numeroSerie: string } | null;
  idUsuarioNavigation?: { nombre: string; noControl: string } | null;
}

@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Prestamos`;

  crear(prestamo: PrestamoNuevo) {
    return this.http.post<Prestamo>(this.base, prestamo);
  }

  // El API ya filtra: el solicitante solo recibe los suyos
  listarDetalle() {
    return this.http.get<Prestamo[]>(`${this.base}/PrestamosDetalle`);
  }

  marcarPerdido(id: number) {
    return this.http.post<{ id: number; sancion: number }>(`${this.base}/${id}/perdido`, {});
  }
}