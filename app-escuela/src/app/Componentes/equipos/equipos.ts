import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { Equipo, EquiposService } from '../../Servicios/equipos';
import { Categoria, CategoriasService } from '../../Servicios/categorias';

const ETIQUETA_ESTADO: Record<string, string> = {
  disponible: 'Disponible',
  prestado: 'Prestado',
  reparacion: 'En reparación',
};

@Component({
  selector: 'app-equipos',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './equipos.html',
  styleUrl: './equipos.css',
})
export class Equipos implements OnInit {
  private readonly equiposApi = inject(EquiposService);
  private readonly categoriasApi = inject(CategoriasService);

  protected readonly equipos = signal<Equipo[]>([]);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');

  protected readonly soloDisponibles = signal(true);
  protected readonly busqueda = signal('');

  protected readonly totalDisponibles = computed(
    () => this.equipos().filter((e) => this.clave(e) === 'disponible').length,
  );

  protected readonly visibles = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    return this.equipos().filter((e) => {
      if (this.soloDisponibles() && this.clave(e) !== 'disponible') return false;
      if (!texto) return true;
      return (
        e.nombre.toLowerCase().includes(texto) ||
        e.numeroSerie.toLowerCase().includes(texto)
      );
    });
  });

  protected nombre = '';
  protected numeroSerie = '';
  protected idCategoria: number | null = null;
  protected estado: 'disponible' | 'reparacion' | 'prestado' = 'disponible';
  protected editandoId: number | null = null;
  private latitudEdicion: number | null = null;
  private longitudEdicion: number | null = null;

  ngOnInit(): void {
    void this.cargar();
  }

  protected clave(e: Equipo): string {
    return String(e.estado ?? '').toLowerCase();
  }

  protected etiqueta(e: Equipo): string {
    return ETIQUETA_ESTADO[this.clave(e)] ?? e.estado;
  }

  protected nombreCategoria(id: number): string {
    return this.categorias().find((c) => c.id === id)?.nombre ?? '—';
  }

  protected edificioCategoria(id: number): string {
    return this.categorias().find((c) => c.id === id)?.edificio ?? '';
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [equipos, categorias] = await Promise.all([
        firstValueFrom(this.equiposApi.conCategoria()),
        firstValueFrom(this.categoriasApi.listar()),
      ]);
      this.equipos.set(equipos);
      this.categorias.set(categorias);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  protected async agregar(): Promise<void> {
    this.error.set('');
    this.mensaje.set('');

    const nombre = this.nombre.trim();
    const serie = this.numeroSerie.trim();
    if (!nombre || !serie) {
      this.error.set('Escriba el nombre y el número de serie del equipo.');
      return;
    }
    if (this.idCategoria == null) {
      this.error.set('Elija una categoría.');
      return;
    }

    this.guardando.set(true);
    try {
      if (this.editandoId != null) {
        await firstValueFrom(
          this.equiposApi.actualizar({
            id: this.editandoId,
            nombre,
            numeroSerie: serie,
            idCategoria: this.idCategoria,
            estado: this.estado,
            latitud: this.latitudEdicion,
            longitud: this.longitudEdicion,
          }),
        );
        this.mensaje.set(`Equipo «${nombre}» actualizado.`);
        this.cancelarEdicion();
      } else {
        if (this.estado === 'prestado') {
          this.error.set('Un equipo nuevo no puede nacer prestado.');
          this.guardando.set(false);
          return;
        }
        const creado = await firstValueFrom(
          this.equiposApi.crear({
            nombre,
            numeroSerie: serie,
            idCategoria: this.idCategoria,
            estado: this.estado,
          }),
        );
        this.mensaje.set(`Equipo «${creado.nombre}» agregado al inventario.`);
        this.nombre = '';
        this.numeroSerie = '';
        this.idCategoria = null;
        this.estado = 'disponible';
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
    this.mensaje.set('');
    try {
      const equipo = await firstValueFrom(this.equiposApi.obtener(id));
      this.editandoId = equipo.id;
      this.nombre = equipo.nombre;
      this.numeroSerie = equipo.numeroSerie;
      this.idCategoria = equipo.idCategoria;
      this.estado = equipo.estado === 'prestado' || equipo.estado === 'reparacion'
        ? equipo.estado
        : 'disponible';
      this.latitudEdicion = equipo.latitud ?? null;
      this.longitudEdicion = equipo.longitud ?? null;
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    }
  }

  protected cancelarEdicion(): void {
    this.editandoId = null;
    this.nombre = '';
    this.numeroSerie = '';
    this.idCategoria = null;
    this.estado = 'disponible';
    this.latitudEdicion = null;
    this.longitudEdicion = null;
  }

  protected async eliminar(equipo: Equipo): Promise<void> {
    if (!confirm(`¿Eliminar «${equipo.nombre}»?`)) return;
    this.error.set('');
    try {
      await firstValueFrom(this.equiposApi.eliminar(equipo.id));
      if (this.editandoId === equipo.id) this.cancelarEdicion();
      this.mensaje.set(`Equipo «${equipo.nombre}» eliminado.`);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    }
  }
}