import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface Usuario {
  id: number;
  noControl: string;
  nombre: string;
  correo: string;
  rol: string;
}

export interface UsuarioNuevo {
  noControl: string;
  nombre: string;
  correo: string;
  rol: 'solicitante' | 'responsable';
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Usuarios`;

  listar() {
    return this.http.get<Usuario[]>(this.base);
  }

  crear(usuario: UsuarioNuevo) {
    return this.http.post<Usuario>(this.base, usuario);
  }

  obtener(id: number) {
    return this.http.get<Usuario>(`${this.base}/${id}`);
  }

  actualizar(usuario: Usuario) {
    return this.http.put<void>(`${this.base}/${usuario.id}`, usuario);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}