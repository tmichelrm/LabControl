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

  conUbicacion() {
    return this.http.get<Equipo[]>(`${this.base}/ConUbicacion`);
  }

  actualizarUbicacion(id: number, latitud: number, longitud: number) {
    return this.http.put<EquipoUbicacion>(`${this.base}/${id}/ubicacion`, {
      latitud,
      longitud,
    });
  }
}
