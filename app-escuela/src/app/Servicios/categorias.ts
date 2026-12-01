import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Categoria {
  id: number;
  nombre: string;
}

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Categorias`;

  listar() {
    return this.http.get<Categoria[]>(this.base);
  }

  crear(nombre: string) {
    return this.http.post<Categoria>(this.base, { nombre });
  }
}