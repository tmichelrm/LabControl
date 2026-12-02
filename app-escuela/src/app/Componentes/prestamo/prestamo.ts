import { AfterViewInit, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { guardarCookie, leerCookie } from '../../Utiles/almacen';
import { Equipo, EquiposService } from '../../Servicios/equipos';
import { Categoria, CategoriasService } from '../../Servicios/categorias';
import { Usuario, UsuariosService } from '../../Servicios/usuarios';
import { PrestamosService } from '../../Servicios/prestamos';
import { CENTRO_TEC, iconoLeaflet } from '../../Utiles/edificios-tec';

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
export class SolicitarPrestamo implements OnInit, AfterViewInit, OnDestroy {
  private readonly equiposApi = inject(EquiposService);
  private readonly usuariosApi = inject(UsuariosService);
  private readonly categoriasApi = inject(CategoriasService);
  private readonly prestamosApi = inject(PrestamosService);
  private readonly ruta = inject(ActivatedRoute);

  protected readonly disponibles = signal<Equipo[]>([]);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly cargando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');

  protected idEquipo: number | null = null;
  protected idUsuario: number | null = null;
  protected fechaSalida = ahoraLocal();

  private mapa?: L.Map;
  private marcador?: L.Marker;

  protected readonly hayDisponibles = computed(() => this.disponibles().length > 0);

  ngOnInit(): void {
    void this.cargar(true);
  }

  ngAfterViewInit(): void {
    L.Marker.prototype.options.icon = iconoLeaflet();
    this.mapa = L.map('mapaPrestamo').setView([CENTRO_TEC.latitud, CENTRO_TEC.longitud], 17);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);
    queueMicrotask(() => this.mostrarEdificio());
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }

  protected categoriaElegida(): Categoria | undefined {
    const equipo = this.equipoElegido();
    if (!equipo) return undefined;
    return this.categorias().find((c) => c.id === equipo.idCategoria);
  }

  protected alElegirEquipo(): void {
    queueMicrotask(() => this.mostrarEdificio());
  }

  protected equipoElegido(): Equipo | undefined {
    return this.disponibles().find((e) => e.id === this.idEquipo);
  }

  private async cargar(usarParametro: boolean): Promise<void> {
    this.cargando.set(true);
    try {
      const [equipos, usuarios, categorias] = await Promise.all([
        firstValueFrom(this.equiposApi.listar()),
        firstValueFrom(this.usuariosApi.listar()),
        firstValueFrom(this.categoriasApi.listar()),
      ]);
      this.disponibles.set(
        equipos.filter((e) => String(e.estado ?? '').toLowerCase() === 'disponible'),
      );
      this.usuarios.set(usuarios);
      this.categorias.set(categorias);
      if (this.idUsuario == null) {
        const guardado = Number(leerCookie('lc-solicitante'));
        if (usuarios.some((u) => u.id === guardado)) this.idUsuario = guardado;
      }

      const parametro = Number(this.ruta.snapshot.queryParamMap.get('equipo'));
      if (usarParametro && parametro) {
        if (this.disponibles().some((e) => e.id === parametro)) {
          this.idEquipo = parametro;
        } else {
          this.error.set('El equipo que eligió ya no está disponible.');
        }
      }
      this.mostrarEdificio();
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
      guardarCookie('lc-solicitante', String(this.idUsuario), 30);
      this.mensaje.set(
        `Préstamo registrado: ${equipo?.nombre ?? 'equipo'} para ${usuario?.nombre ?? 'el usuario'}.`,
      );
      this.idEquipo = null;
      this.fechaSalida = ahoraLocal();
      this.mostrarEdificio();
      await this.cargar(false);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.enviando.set(false);
    }
  }

  private mostrarEdificio(): void {
    const categoria = this.categoriaElegida();
    if (!this.mapa || categoria?.latitud == null || categoria.longitud == null) return;

    const lat = Number(categoria.latitud);
    const lng = Number(categoria.longitud);
    const texto = `${categoria.nombre}<br>${categoria.edificio ?? ''}`;
    this.mapa.setView([lat, lng], 18);
    if (this.marcador) {
      this.marcador.setLatLng([lat, lng]);
      this.marcador.bindPopup(texto).openPopup();
      return;
    }
    this.marcador = L.marker([lat, lng]).addTo(this.mapa).bindPopup(texto).openPopup();
  }
}