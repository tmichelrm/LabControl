import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Incidencia {
  id: number;
  idEquipo: number;
  descripcion: string;
  categoriaFalla: string;
  esCritica: boolean;
  fecha: string;
  idEquipoNavigation?: { id: number; nombre: string; numeroSerie: string } | null;
}

export interface IncidenciaNueva {
  idEquipo: number;
  descripcion: string;
  categoriaFalla: string;
  esCritica: boolean;
  fecha: string;
}

@Injectable({ providedIn: 'root' })
export class IncidenciasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Incidencias`;

  listar() {
    return this.http.get<Incidencia[]>(this.base);
  }

  detalle() {
    return this.http.get<Incidencia[]>(`${this.base}/IncidenciasDetalle`);
  }

  obtener(id: number) {
    return this.http.get<Incidencia>(`${this.base}/${id}`);
  }

  crear(incidencia: IncidenciaNueva) {
    return this.http.post<Incidencia>(this.base, incidencia);
  }

  actualizar(incidencia: Incidencia) {
    return this.http.put<void>(`${this.base}/${incidencia.id}`, {
      id: incidencia.id,
      idEquipo: incidencia.idEquipo,
      descripcion: incidencia.descripcion,
      categoriaFalla: incidencia.categoriaFalla,
      esCritica: incidencia.esCritica,
      fecha: incidencia.fecha,
    });
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
