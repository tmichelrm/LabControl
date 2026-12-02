import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Equipo {
  id: number;
  numeroSerie: string;
  nombre: string;
  estado: string;
  idCategoria: number;
  latitud?: number | null;
  longitud?: number | null;
}

export interface EquipoNuevo {
  numeroSerie: string;
  nombre: string;
  estado: 'disponible' | 'reparacion';
  idCategoria: number;
}

export interface EquipoUbicacion {
  id: number;
  nombre: string;
  latitud: number | null;
  longitud: number | null;
}

@Injectable({ providedIn: 'root' })
export class EquiposService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Equipos`;

  listar() {
    return this.http.get<Equipo[]>(this.base);
  }

  conCategoria() {
    return this.http.get<Equipo[]>(`${this.base}/EquiposConCategoria`);
  }

  obtener(id: number) {
    return this.http.get<Equipo>(`${this.base}/${id}`);
  }

  crear(equipo: EquipoNuevo) {
    return this.http.post<Equipo>(this.base, equipo);
  }

  actualizar(equipo: Equipo) {
    return this.http.put<void>(`${this.base}/${equipo.id}`, {
      id: equipo.id,
      numeroSerie: equipo.numeroSerie,
      nombre: equipo.nombre,
      estado: equipo.estado,
      idCategoria: equipo.idCategoria,
      latitud: equipo.latitud ?? null,
      longitud: equipo.longitud ?? null,
    });
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  conUbicacion() {
    return this.http.get<Equipo[]>(`${this.base}/ConUbicacion`);
  }

  obtenerUbicacion(id: number) {
    return this.http.get<EquipoUbicacion>(`${this.base}/${id}/ubicacion`);
  }

  actualizarUbicacion(id: number, latitud: number, longitud: number) {
    return this.http.put<EquipoUbicacion>(`${this.base}/${id}/ubicacion`, {
      latitud,
      longitud,
    });
  }
}