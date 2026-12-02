import { Injectable, signal } from '@angular/core';

export const colorCss = (nombre: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();

@Injectable({ providedIn: 'root' })
export class TemaService {
  readonly oscuro = signal(false);

  constructor() {
    let guardado: string | null = null;
    try {
      guardado = localStorage.getItem('lc-tema');
    } catch {
    }
    const prefiereOscuro =
      guardado != null
        ? guardado === 'oscuro'
        : window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    this.aplicar(prefiereOscuro);
  }

  alternar(): void {
    this.aplicar(!this.oscuro());
    try {
      localStorage.setItem('lc-tema', this.oscuro() ? 'oscuro' : 'claro');
    } catch {
    }
  }

  private aplicar(oscuro: boolean): void {
    this.oscuro.set(oscuro);
    document.documentElement.setAttribute('data-theme', oscuro ? 'dark' : 'light');
  }
}
