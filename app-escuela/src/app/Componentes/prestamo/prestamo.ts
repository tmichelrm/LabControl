import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { Equipo, EquiposService } from '../../Servicios/equipos';
import { Usuario, UsuariosService } from '../../Servicios/usuarios';
import { PrestamosService } from '../../Servicios/prestamos';

/** Fecha y hora actual en el formato de <input type="datetime-local">: 2026-12-01T10:30 */
function ahoraLocal(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

@Component({
  selector: 'app-solicitar-prestamo',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './prestamo.html',
  styleUrl: './prestamo.css',
})
export class SolicitarPrestamo implements OnInit {
  private readonly equiposApi = inject(EquiposService);
  private readonly usuariosApi = inject(UsuariosService);
  private readonly prestamosApi = inject(PrestamosService);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly disponibles = signal<Equipo[]>([]);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');

  protected idEquipo: number | null = null;
  protected idUsuario: number | null = null;
  protected fechaSalida = ahoraLocal();

  protected readonly hayDisponibles = computed(() => this.disponibles().length > 0);

  ngOnInit(): void {
    void this.cargar(true);
  }

  protected equipoElegido(): Equipo | undefined {
    return this.disponibles().find((e) => e.id === this.idEquipo);
  }

  private async cargar(usarParametro: boolean): Promise<void> {
    this.cargando.set(true);
    try {
      const [equipos, usuarios] = await Promise.all([
        firstValueFrom(this.equiposApi.listar()),
        firstValueFrom(this.usuariosApi.listar()),
      ]);
      this.disponibles.set(
        equipos.filter((e) => String(e.estado ?? '').toLowerCase() === 'disponible'),
      );
      this.usuarios.set(usuarios);

      // Si se llegó desde la lista con "Pedir préstamo", el equipo ya viene elegido (?equipo=3)
      const parametro = Number(this.ruta.snapshot.queryParamMap.get('equipo'));
      if (usarParametro && parametro) {
        if (this.disponibles().some((e) => e.id === parametro)) {
          this.idEquipo = parametro;
        } else {
          this.error.set('El equipo que eligió ya no está disponible.');
        }
      }
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  protected async solicitar(): Promise<void> {
    this.error.set('');
    this.mensaje.set('');

    if (this.idEquipo == null) {
      this.error.set('Elija el equipo que desea pedir.');
      return;
    }
    if (this.idUsuario == null) {
      this.error.set('Elija quién solicita el préstamo.');
      return;
    }
    if (!this.fechaSalida) {
      this.error.set('Indique la fecha y hora de salida.');
      return;
    }

    const equipo = this.equipoElegido();
    const usuario = this.usuarios().find((u) => u.id === this.idUsuario);
    // El API recibe un DateTime: "2026-12-01T10:30" -> "2026-12-01T10:30:00"
    const salida = this.fechaSalida.length === 16 ? `${this.fechaSalida}:00` : this.fechaSalida;

    this.enviando.set(true);
    try {
      await firstValueFrom(
        this.prestamosApi.crear({
          idEquipo: this.idEquipo,
          idUsuario: this.idUsuario,
          fechaSalida: salida,
        }),
      );
      this.mensaje.set(
        `Préstamo registrado: ${equipo?.nombre ?? 'equipo'} para ${usuario?.nombre ?? 'el usuario'}.`,
      );
      this.idEquipo = null;
      this.fechaSalida = ahoraLocal();
      await this.cargar(false); // el equipo prestado deja de aparecer como disponible
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.enviando.set(false);
    }
  }
}