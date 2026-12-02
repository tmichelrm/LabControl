import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { borrarBorradorFalla, guardarBorradorFalla, leerBorradorFalla } from '../../Utiles/almacen';
import { Equipo, EquiposService } from '../../Servicios/equipos';
import { Incidencia, IncidenciasService } from '../../Servicios/incidencias';

interface BorradorFalla {
  idEquipo: number | null;
  descripcion: string;
  categoriaFalla: string;
  esCritica: boolean;
}

function ahoraLocal(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}:${dos(d.getSeconds())}`;
}

@Component({
  selector: 'app-incidencias',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './incidencias.html',
  styleUrl: './incidencias.css',
})
export class Incidencias implements OnInit {
  private readonly api = inject(IncidenciasService);
  private readonly equiposApi = inject(EquiposService);

  protected readonly equipos = signal<Equipo[]>([]);
  protected readonly incidencias = signal<Incidencia[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');

  protected editandoId: number | null = null;
  protected idEquipo: number | null = null;
  protected descripcion = '';
  protected categoriaFalla = 'Hardware';
  protected esCritica = false;
  protected fecha = '';

  ngOnInit(): void {
    const borrador = leerBorradorFalla<BorradorFalla>();
    if (borrador) {
      this.idEquipo = borrador.idEquipo;
      this.descripcion = borrador.descripcion;
      this.categoriaFalla = borrador.categoriaFalla || 'Hardware';
      this.esCritica = borrador.esCritica;
    }
    void this.cargar();
  }

  protected guardarBorrador(): void {
    if (this.editandoId != null) return;
    guardarBorradorFalla({
      idEquipo: this.idEquipo,
      descripcion: this.descripcion,
      categoriaFalla: this.categoriaFalla,
      esCritica: this.esCritica,
    } satisfies BorradorFalla);
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [equipos, incidencias] = await Promise.all([
        firstValueFrom(this.equiposApi.listar()),
        firstValueFrom(this.api.detalle()),
      ]);
      this.equipos.set(equipos);
      this.incidencias.set(incidencias);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  protected async guardar(): Promise<void> {
    this.error.set('');
    this.mensaje.set('');
    const descripcion = this.descripcion.trim();
    const categoriaFalla = this.categoriaFalla.trim();
    if (this.idEquipo == null) {
      this.error.set('Elija el equipo.');
      return;
    }
    if (!descripcion || !categoriaFalla) {
      this.error.set('Escriba la descripción y la categoría de la falla.');
      return;
    }

    this.guardando.set(true);
    try {
      if (this.editandoId != null) {
        await firstValueFrom(
          this.api.actualizar({
            id: this.editandoId,
            idEquipo: this.idEquipo,
            descripcion,
            categoriaFalla,
            esCritica: this.esCritica,
            fecha: this.fecha || ahoraLocal(),
          }),
        );
        this.mensaje.set('Falla actualizada.');
        this.cancelar();
      } else {
        await firstValueFrom(
          this.api.crear({
            idEquipo: this.idEquipo,
            descripcion,
            categoriaFalla,
            esCritica: this.esCritica,
            fecha: ahoraLocal(),
          }),
        );
        this.mensaje.set(this.esCritica ? 'Falla crítica registrada. El equipo pasó a reparación.' : 'Falla registrada.');
        borrarBorradorFalla();
        this.descripcion = '';
        this.esCritica = false;
        this.idEquipo = null;
      }
      await this.cargar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.guardando.set(false);
    }
  }

  protected async editar(id: number): Promise<void> {
    this.error.set('');
    try {
      const incidencia = await firstValueFrom(this.api.obtener(id));
      this.editandoId = incidencia.id;
      this.idEquipo = incidencia.idEquipo;
      this.descripcion = incidencia.descripcion;
      this.categoriaFalla = incidencia.categoriaFalla;
      this.esCritica = incidencia.esCritica;
      this.fecha = incidencia.fecha;
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    }
  }

  protected cancelar(): void {
    this.editandoId = null;
    this.descripcion = '';
    this.categoriaFalla = 'Hardware';
    this.esCritica = false;
    this.idEquipo = null;
    this.fecha = '';
  }

  protected async eliminar(incidencia: Incidencia): Promise<void> {
    if (!confirm('¿Eliminar esta falla?')) return;
    this.error.set('');
    try {
      await firstValueFrom(this.api.eliminar(incidencia.id));
      if (this.editandoId === incidencia.id) this.cancelar();
      this.mensaje.set('Falla eliminada.');
      await this.cargar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    }
  }

  protected nombreEquipo(incidencia: Incidencia): string {
    return incidencia.idEquipoNavigation?.nombre ?? `Equipo ${incidencia.idEquipo}`;
  }
}
