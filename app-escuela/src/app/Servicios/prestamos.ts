import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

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
  fechaDevolucion: string | null;
}

@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Prestamos`;

  crear(prestamo: PrestamoNuevo) {
    return this.http.post<Prestamo>(this.base, prestamo);
  }

  listar() {
    return this.http.get<Prestamo[]>(this.base);
  }

  detalle() {
    return this.http.get<PrestamoDetalle[]>(`${this.base}/PrestamosDetalle`);
  }

  obtener(id: number) {
    return this.http.get<PrestamoDetalle>(`${this.base}/${id}`);
  }

  actualizar(prestamo: Prestamo) {
    return this.http.put<void>(`${this.base}/${prestamo.id}`, prestamo);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}

export interface PrestamoDetalle extends Prestamo {
  idEquipoNavigation?: { id: number; nombre: string; numeroSerie: string } | null;
  idUsuarioNavigation?: { id: number; nombre: string; noControl: string } | null;
}