import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

export interface EquipoPorEstado {
  estado: string;
  cantidad: number;
}

export interface PrestamoPorPeriodo {
  anio: number;
  mes: number;
  periodo: string;
  cantidad: number;
}

export interface FallaPorCategoria {
  categoriaFalla: string;
  cantidad: number;
  criticas: number;
}

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiURL}/Reportes`;

  equiposPorEstado() {
    return this.http.get<EquipoPorEstado[]>(`${this.base}/EquiposPorEstado`);
  }

  prestamosPorPeriodo(desde?: string, hasta?: string) {
    const params: Record<string, string> = {};
    if (desde) params['desde'] = desde;
    if (hasta) params['hasta'] = hasta;
    return this.http.get<PrestamoPorPeriodo[]>(`${this.base}/PrestamosPorPeriodo`, {
      params,
    });
  }

  fallasPorCategoria() {
    return this.http.get<FallaPorCategoria[]>(`${this.base}/FallasPorCategoria`);
  }
}
