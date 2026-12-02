import { Component, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { PrestamoDetalle, PrestamosService } from '../../Servicios/prestamos';

function ahoraLocal(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
}

@Component({
  selector: 'app-devoluciones',
  standalone: true,
  templateUrl: './devoluciones.html',
  styleUrl: './devoluciones.css',
})
export class Devoluciones implements OnInit {
  private readonly api = inject(PrestamosService);

  protected readonly prestamos = signal<PrestamoDetalle[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');

  ngOnInit(): void {
    void this.cargar();
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const lista = await firstValueFrom(this.api.detalle());
      this.prestamos.set(lista.filter((p) => p.fechaDevolucion == null));
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  protected async devolver(id: number): Promise<void> {
    this.error.set('');
    this.mensaje.set('');
    try {
      const actual = await firstValueFrom(this.api.obtener(id));
      await firstValueFrom(
        this.api.actualizar({
          id: actual.id,
          idEquipo: actual.idEquipo,
          idUsuario: actual.idUsuario,
          fechaSalida: actual.fechaSalida,
          fechaDevolucion: ahoraLocal(),
        }),
      );
      this.mensaje.set('Equipo devuelto. Ya está disponible.');
      await this.cargar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    }
  }
}
