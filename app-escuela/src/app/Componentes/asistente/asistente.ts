import { AfterViewInit, Component, OnDestroy, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { EquiposService } from '../../Servicios/equipos';
import { ReportesService } from '../../Servicios/reportes';
import { TemaService, colorCss } from '../../Servicios/tema';
import { Datos, Hallazgo, Pronostico, SUGERENCIAS, Respuesta, analizar, pronosticar, responder } from '../../Utiles/ia';

Chart.register(...registerables);

interface Mensaje {
  autor: 'yo' | 'ia';
  texto: string;
  lista?: string[];
}

@Component({
  selector: 'app-asistente',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './asistente.html',
  styleUrl: './asistente.css',
})
export class Asistente implements AfterViewInit, OnDestroy {
  private readonly equiposApi = inject(EquiposService);
  private readonly reportes = inject(ReportesService);
  private readonly tema = inject(TemaService);

  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly hallazgos = signal<Hallazgo[]>([]);
  protected readonly pensando = signal(false);
  protected readonly sugerencias = SUGERENCIAS;
  protected readonly mensajes = signal<Mensaje[]>([
    {
      autor: 'ia',
      texto: 'Hola, soy el asistente de LabControl. Analizo su inventario, préstamos y fallas. Pregúnteme lo que necesite.',
    },
  ]);
  protected pregunta = '';

  private datos?: Datos;
  private pronostico: Pronostico | null = null;
  private grafica?: Chart;

  constructor() {
    // Repinta la gráfica cuando cambia el tema claro/oscuro
    effect(() => {
      this.tema.oscuro();
      untracked(() => {
        if (this.datos) this.pintar();
      });
    });
  }

  ngAfterViewInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.grafica?.destroy();
  }

  protected recargar(): void {
    this.cargar();
  }

  protected enviar(texto?: string): void {
    const q = (texto ?? this.pregunta).trim();
    if (!q || !this.datos) return;
    this.pregunta = '';
    this.mensajes.update((m) => [...m, { autor: 'yo', texto: q }]);
    this.pensando.set(true);
    const datos = this.datos;
    setTimeout(() => {
      const r: Respuesta = responder(q, datos);
      this.mensajes.update((m) => [...m, { autor: 'ia', texto: r.texto, lista: r.lista }]);
      this.pensando.set(false);
      setTimeout(() => {
        const caja = document.getElementById('chatLista');
        caja?.scrollTo({ top: caja.scrollHeight, behavior: 'smooth' });
      });
    }, 450);
  }

  private async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [equipos, estados, prestamos, fallas] = await Promise.all([
        firstValueFrom(this.equiposApi.listar()),
        firstValueFrom(this.reportes.equiposPorEstado()),
        firstValueFrom(this.reportes.prestamosPorPeriodo()),
        firstValueFrom(this.reportes.fallasPorCategoria()),
      ]);
      this.datos = { equipos, estados, prestamos, fallas };
      this.hallazgos.set(analizar(this.datos));
      this.pronostico = pronosticar(prestamos);
      this.pintar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  private pintar(): void {
    const canvas = document.getElementById('chartPronostico') as HTMLCanvasElement | null;
    this.grafica?.destroy();
    if (!canvas || !this.pronostico) return;

    const p = this.pronostico;
    const texto = colorCss('--lc-ink-2');
    const rejilla = colorCss('--lc-line');
    const marca = colorCss('--lc-brand');
    Chart.defaults.color = texto;

    this.grafica = new Chart(canvas, {
      type: 'line',
      data: {
        labels: p.etiquetas,
        datasets: [
          {
            label: 'Real',
            data: p.real,
            borderColor: marca,
            backgroundColor: marca,
            tension: 0.35,
            pointRadius: 4,
          },
          {
            label: 'Pronóstico (IA)',
            data: p.prediccion,
            borderColor: colorCss('--lc-warn'),
            backgroundColor: colorCss('--lc-warn'),
            borderDash: [6, 6],
            tension: 0.35,
            pointRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } } },
        scales: {
          x: { grid: { display: false } },
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: rejilla } },
        },
      },
    });
  }
}
