import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Categoria {
  id: number;
  nombre: string;
  edificio?: string | null;
  latitud?: number | null;
  longitud?: number | null;
}

export interface CategoriaNueva {
  nombre: string;
  edificio: string;
  latitud: number;
  longitud: number;
}

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Categorias`;

  listar() {
    return this.http.get<Categoria[]>(this.base);
  }

  crear(categoria: CategoriaNueva) {
    return this.http.post<Categoria>(this.base, categoria);
  }

  obtener(id: number) {
    return this.http.get<Categoria>(`${this.base}/${id}`);
  }

  actualizar(categoria: Categoria) {
    return this.http.put<void>(`${this.base}/${categoria.id}`, {
      id: categoria.id,
      nombre: categoria.nombre,
      edificio: categoria.edificio,
      latitud: categoria.latitud,
      longitud: categoria.longitud,
    });
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}