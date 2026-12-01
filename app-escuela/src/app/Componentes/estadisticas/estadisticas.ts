import { AfterViewInit, Component, OnDestroy, effect, inject, signal, untracked } from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { TemaService, colorCss } from '../../Servicios/tema';
import { ReportesService } from '../../Servicios/reportes';

Chart.register(...registerables);

// Paleta unificada con el resto de la interfaz
Chart.defaults.font.family = "'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif";

const COLOR_ESTADO: Record<string, string> = {
  disponible: '#16a34a',
  prestado: '#2563eb',
  reparacion: '#f59e0b',
};
const PALETA = ['#dc2626', '#7c3aed', '#0891b2', '#f59e0b', '#db2777', '#65a30d'];
const ETIQUETA_ESTADO: Record<string, string> = {
  disponible: 'Disponible',
  prestado: 'Prestado',
  reparacion: 'En reparación',
};
const nombreEstado = (e: string) => ETIQUETA_ESTADO[e.toLowerCase()] ?? e;

@Component({
  selector: 'app-estadisticas',
  standalone: true,
  templateUrl: './estadisticas.html',
  styleUrl: './estadisticas.css',
})
export class Estadisticas implements AfterViewInit, OnDestroy {
  private readonly reportes = inject(ReportesService);

  protected readonly cargando = signal(true);
  protected readonly error = signal('');

  protected readonly totalEquipos = signal(0);
  protected readonly disponibles = signal(0);
  protected readonly totalPrestamos = signal(0);
  protected readonly totalFallas = signal(0);

  private readonly tema = inject(TemaService);
  private datos?: {
    estados: { estado: string; cantidad: number }[];
    prestamos: { periodo: string; cantidad: number }[];
    fallas: { categoriaFalla: string; cantidad: number }[];
  };

  constructor() {
    // Al cambiar claro/oscuro se vuelven a dibujar las gráficas con la nueva paleta
    effect(() => {
      this.tema.oscuro();
      untracked(() => {
        if (this.datos) this.repintar();
      });
    });
  }

  private chartEstados?: Chart;
  private chartPrestamos?: Chart;
  private chartFallas?: Chart;

  ngAfterViewInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.chartEstados?.destroy();
    this.chartPrestamos?.destroy();
    this.chartFallas?.destroy();
  }

  protected recargar(): void {
    this.cargar();
  }

  private async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');

    try {
      const [estados, prestamos, fallas] = await Promise.all([
        firstValueFrom(this.reportes.equiposPorEstado()),
        firstValueFrom(this.reportes.prestamosPorPeriodo()),
        firstValueFrom(this.reportes.fallasPorCategoria()),
      ]);

      const suma = (xs: { cantidad: number }[]) =>
        xs.reduce((acc, x) => acc + Number(x.cantidad), 0);
      this.totalEquipos.set(suma(estados));
      this.disponibles.set(
        suma(estados.filter((x) => x.estado.toLowerCase() === 'disponible')),
      );
      this.totalPrestamos.set(suma(prestamos));
      this.totalFallas.set(suma(fallas));

      this.datos = { estados, prestamos, fallas };
      this.repintar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  private repintar(): void {
    if (!this.datos) return;
    Chart.defaults.color = colorCss('--lc-ink-2');
    this.pintarEstados(this.datos.estados);
    this.pintarPrestamos(this.datos.prestamos);
    this.pintarFallas(this.datos.fallas);
  }

  private pintarEstados(
    datos: { estado: string; cantidad: number }[],
  ): void {
    const canvas = document.getElementById('chartEstados') as HTMLCanvasElement;
    if (!canvas) return;

    this.chartEstados?.destroy();
    this.chartEstados = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: datos.map((d) => nombreEstado(d.estado)),
        datasets: [
          {
            data: datos.map((d) => d.cantidad),
            backgroundColor: datos.map((d) => COLOR_ESTADO[d.estado.toLowerCase()] ?? '#64748b'),
            borderColor: colorCss('--lc-surface'),
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } },
        },
      },
    });
  }

  private pintarPrestamos(
    datos: { periodo: string; cantidad: number }[],
  ): void {
    const canvas = document.getElementById(
      'chartPrestamos',
    ) as HTMLCanvasElement;
    if (!canvas) return;

    this.chartPrestamos?.destroy();
    this.chartPrestamos = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: datos.map((d) => d.periodo),
        datasets: [
          {
            label: 'Préstamos',
            data: datos.map((d) => d.cantidad),
            backgroundColor: colorCss('--lc-brand'),
            borderRadius: 8,
            maxBarThickness: 44,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: colorCss('--lc-line') } },
        },
      },
    });
  }

  private pintarFallas(
    datos: { categoriaFalla: string; cantidad: number }[],
  ): void {
    const canvas = document.getElementById('chartFallas') as HTMLCanvasElement;
    if (!canvas) return;

    this.chartFallas?.destroy();
    this.chartFallas = new Chart(canvas, {
      type: 'pie',
      data: {
        labels: datos.map((d) => d.categoriaFalla),
        datasets: [
          {
            data: datos.map((d) => d.cantidad),
            backgroundColor: datos.map((_, i) => PALETA[i % PALETA.length]),
            borderColor: colorCss('--lc-surface'),
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } },
        },
      },
    });
  }
}
