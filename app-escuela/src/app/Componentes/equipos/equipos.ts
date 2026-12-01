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

  // Filtros de la lista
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

  // Formulario "Agregar equipo"
  protected nombre = '';
  protected numeroSerie = '';
  protected idCategoria: number | null = null;
  protected estado: 'disponible' | 'reparacion' = 'disponible';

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

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [equipos, categorias] = await Promise.all([
        firstValueFrom(this.equiposApi.listar()),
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
      await this.cargar();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.guardando.set(false);
    }
  }
}