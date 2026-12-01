import { AfterViewInit, Component, OnDestroy, inject, signal,} from '@angular/core';
import { Chart, registerables } from 'chart.js';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { ReportesService } from '../../Servicios/reportes';

Chart.register(...registerables);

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

      this.pintarEstados(estados);
      this.pintarPrestamos(prestamos);
      this.pintarFallas(fallas);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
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
        labels: datos.map((d) => d.estado),
        datasets: [
          {
            data: datos.map((d) => d.cantidad),
            backgroundColor: ['#198754', '#0d6efd', '#fd7e14'],
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          title: { display: true, text: 'Equipos por estado' },
          legend: { position: 'bottom' },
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
            backgroundColor: '#0d6efd',
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          title: { display: true, text: 'Préstamos por periodo' },
          legend: { display: false },
        },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 } },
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
            backgroundColor: [
              '#dc3545',
              '#6f42c1',
              '#20c997',
              '#ffc107',
              '#6610f2',
            ],
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          title: { display: true, text: 'Fallas por categoría' },
          legend: { position: 'bottom' },
        },
      },
    });
  }
}
