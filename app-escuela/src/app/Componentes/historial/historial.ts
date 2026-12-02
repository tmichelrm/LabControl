import { Component, OnInit, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { PrestamoDetalle, PrestamosService } from '../../Servicios/prestamos';

@Component({
  selector: 'app-historial',
  standalone: true,
  templateUrl: './historial.html',
  styleUrl: './historial.css',
})
export class Historial implements OnInit {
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
      const lista = await firstValueFrom(this.api.listar());
      const detalle = await Promise.all(lista.map((p) => firstValueFrom(this.api.obtener(p.id))));
      this.prestamos.set(detalle);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  protected async eliminar(prestamo: PrestamoDetalle): Promise<void> {
    if (!confirm('¿Eliminar este préstamo del historial?')) return;
    this.error.set('');
    try {
      await firstValueFrom(this.api.eliminar(prestamo.id));
      this.mensaje.set('Préstamo eliminado.');
      await this.cargar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    }
  }
}
