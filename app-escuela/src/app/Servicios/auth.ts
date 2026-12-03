import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SesionUsuario {
  id: number;
  noControl: string;
  nombre: string;
  correo: string;
  rol: 'solicitante' | 'responsable';
}
interface RespuestaAuth { token: string; usuario: SesionUsuario; }

const CLAVE = 'labcontrol.sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly base = `${environment.apiURL}/Auth`;

  private readonly sesion = signal<RespuestaAuth | null>(this.leer());
  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly logueado = computed(() => this.sesion() !== null);
  readonly esResponsable = computed(() => this.usuario()?.rol === 'responsable');

  login(correo: string, password: string) {
    return this.http
      .post<RespuestaAuth>(`${this.base}/login`, { correo, password })
      .pipe(tap((r) => this.guardar(r)));
  }

  registro(datos: { noControl: string; nombre: string; correo: string; password: string }) {
    return this.http
      .post<RespuestaAuth>(`${this.base}/registro`, datos)
      .pipe(tap((r) => this.guardar(r)));
  }

  logout() {
    localStorage.removeItem(CLAVE);
    this.sesion.set(null);
    void this.router.navigate(['/login']);
  }

  private guardar(r: RespuestaAuth) {
    localStorage.setItem(CLAVE, JSON.stringify(r));
    this.sesion.set(r);
  }

  private leer(): RespuestaAuth | null {
    try {
      const t = localStorage.getItem(CLAVE);
      return t ? (JSON.parse(t) as RespuestaAuth) : null;
    } catch {
      return null;
    }
  }
}