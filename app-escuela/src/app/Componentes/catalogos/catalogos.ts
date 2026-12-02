import { AfterViewInit, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { Categoria, CategoriasService } from '../../Servicios/categorias';
import { Usuario, UsuariosService } from '../../Servicios/usuarios';
import { CENTRO_TEC, EDIFICIOS_TEC, EdificioTec, iconoLeaflet } from '../../Utiles/edificios-tec';

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './catalogos.html',
  styleUrl: './catalogos.css',
})
export class Catalogos implements OnInit, AfterViewInit, OnDestroy {
  private readonly categoriasApi = inject(CategoriasService);
  private readonly usuariosApi = inject(UsuariosService);

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);

  protected readonly guardandoCategoria = signal(false);
  protected readonly errorCategoria = signal('');
  protected readonly mensajeCategoria = signal('');
  protected readonly edificiosTec = EDIFICIOS_TEC;
  protected editandoCategoriaId: number | null = null;
  protected editandoUsuarioId: number | null = null;
  protected nombreCategoria = '';
  protected edificioCategoria = '';
  protected latitud: number | null = null;
  protected longitud: number | null = null;

  private mapa?: L.Map;
  private marcador?: L.Marker;

  protected readonly guardandoUsuario = signal(false);
  protected readonly errorUsuario = signal('');
  protected readonly mensajeUsuario = signal('');
  protected noControl = '';
  protected nombreUsuario = '';
  protected correo = '';
  protected rol: 'solicitante' | 'responsable' = 'solicitante';

  protected readonly error = signal('');

  ngOnInit(): void {
    void this.cargar();
  }

  ngAfterViewInit(): void {
    L.Marker.prototype.options.icon = iconoLeaflet();
    this.mapa = L.map('mapaCategoria').setView([CENTRO_TEC.latitud, CENTRO_TEC.longitud], 17);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.mapa);

    this.mapa.on('click', (e: L.LeafletMouseEvent) => {
      this.latitud = e.latlng.lat;
      this.longitud = e.latlng.lng;
      this.ponerMarcador(e.latlng.lat, e.latlng.lng, this.edificioCategoria || 'Ubicación elegida');
    });
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }

  protected usarEdificio(edificio: EdificioTec): void {
    this.nombreCategoria = edificio.nombre;
    this.edificioCategoria = edificio.edificio;
    this.latitud = edificio.latitud;
    this.longitud = edificio.longitud;
    this.mapa?.setView([edificio.latitud, edificio.longitud], 18);
    this.ponerMarcador(edificio.latitud, edificio.longitud, edificio.edificio);
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [categorias, usuarios] = await Promise.all([
        firstValueFrom(this.categoriasApi.listar()),
        firstValueFrom(this.usuariosApi.listar()),
      ]);
      this.categorias.set(categorias);
      this.usuarios.set(usuarios);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  protected async agregarCategoria(): Promise<void> {
    this.errorCategoria.set('');
    this.mensajeCategoria.set('');

    const nombre = this.nombreCategoria.trim();
    const edificio = this.edificioCategoria.trim();
    if (!nombre) {
      this.errorCategoria.set('Escriba el nombre de la categoría.');
      return;
    }
    if (!edificio) {
      this.errorCategoria.set('Elija el edificio del Tec donde está esta categoría.');
      return;
    }
    if (this.latitud == null || this.longitud == null) {
      this.errorCategoria.set('Marque el edificio en el mapa.');
      return;
    }

    this.guardandoCategoria.set(true);
    try {
      if (this.editandoCategoriaId != null) {
        await firstValueFrom(
          this.categoriasApi.actualizar({
            id: this.editandoCategoriaId,
            nombre,
            edificio,
            latitud: this.latitud,
            longitud: this.longitud,
          }),
        );
        this.mensajeCategoria.set(`Categoría «${nombre}» actualizada.`);
        this.cancelarCategoria();
      } else {
        const creada = await firstValueFrom(
          this.categoriasApi.crear({
            nombre,
            edificio,
            latitud: this.latitud,
            longitud: this.longitud,
          }),
        );
        this.mensajeCategoria.set(`Categoría «${creada.nombre}» en ${creada.edificio}.`);
        this.nombreCategoria = '';
        this.edificioCategoria = '';
      }
      await this.cargar();
    } catch (e: unknown) {
      this.errorCategoria.set(mensajeError(e as never));
    } finally {
      this.guardandoCategoria.set(false);
    }
  }

  protected async agregarUsuario(): Promise<void> {
    this.errorUsuario.set('');
    this.mensajeUsuario.set('');

    const noControl = this.noControl.trim();
    const nombre = this.nombreUsuario.trim();
    const correo = this.correo.trim();
    if (!noControl || !nombre || !correo) {
      this.errorUsuario.set('Escriba el número de control, el nombre y el correo.');
      return;
    }
    if (!correo.includes('@')) {
      this.errorUsuario.set('El correo no es válido.');
      return;
    }

    this.guardandoUsuario.set(true);
    try {
      if (this.editandoUsuarioId != null) {
        await firstValueFrom(
          this.usuariosApi.actualizar({
            id: this.editandoUsuarioId,
            noControl,
            nombre,
            correo,
            rol: this.rol,
          }),
        );
        this.mensajeUsuario.set(`Usuario «${nombre}» actualizado.`);
        this.cancelarUsuario();
      } else {
        const creado = await firstValueFrom(
          this.usuariosApi.crear({ noControl, nombre, correo, rol: this.rol }),
        );
        this.mensajeUsuario.set(`Usuario «${creado.nombre}» agregado.`);
        this.noControl = '';
        this.nombreUsuario = '';
        this.correo = '';
        this.rol = 'solicitante';
      }
      await this.cargar();
    } catch (e: unknown) {
      this.errorUsuario.set(mensajeError(e as never));
    } finally {
      this.guardandoUsuario.set(false);
    }
  }

  protected async editarCategoria(id: number): Promise<void> {
    this.errorCategoria.set('');
    try {
      const categoria = await firstValueFrom(this.categoriasApi.obtener(id));
      this.editandoCategoriaId = categoria.id;
      this.nombreCategoria = categoria.nombre;
      this.edificioCategoria = categoria.edificio ?? '';
      this.latitud = categoria.latitud ?? null;
      this.longitud = categoria.longitud ?? null;
      if (this.latitud != null && this.longitud != null) {
        this.mapa?.setView([Number(this.latitud), Number(this.longitud)], 18);
        this.ponerMarcador(Number(this.latitud), Number(this.longitud), this.edificioCategoria);
      }
    } catch (e: unknown) {
      this.errorCategoria.set(mensajeError(e as never));
    }
  }

  protected cancelarCategoria(): void {
    this.editandoCategoriaId = null;
    this.nombreCategoria = '';
    this.edificioCategoria = '';
  }

  protected async eliminarCategoria(categoria: Categoria): Promise<void> {
    if (!confirm(`¿Eliminar la categoría «${categoria.nombre}»?`)) return;
    this.errorCategoria.set('');
    try {
      await firstValueFrom(this.categoriasApi.eliminar(categoria.id));
      if (this.editandoCategoriaId === categoria.id) this.cancelarCategoria();
      this.mensajeCategoria.set(`Categoría «${categoria.nombre}» eliminada.`);
      await this.cargar();
    } catch (e: unknown) {
      this.errorCategoria.set(mensajeError(e as never));
    }
  }

  protected async editarUsuario(id: number): Promise<void> {
    this.errorUsuario.set('');
    try {
      const usuario = await firstValueFrom(this.usuariosApi.obtener(id));
      this.editandoUsuarioId = usuario.id;
      this.noControl = usuario.noControl;
      this.nombreUsuario = usuario.nombre;
      this.correo = usuario.correo;
      this.rol = usuario.rol === 'responsable' ? 'responsable' : 'solicitante';
    } catch (e: unknown) {
      this.errorUsuario.set(mensajeError(e as never));
    }
  }

  protected cancelarUsuario(): void {
    this.editandoUsuarioId = null;
    this.noControl = '';
    this.nombreUsuario = '';
    this.correo = '';
    this.rol = 'solicitante';
  }

  protected async eliminarUsuario(usuario: Usuario): Promise<void> {
    if (!confirm(`¿Eliminar a «${usuario.nombre}»?`)) return;
    this.errorUsuario.set('');
    try {
      await firstValueFrom(this.usuariosApi.eliminar(usuario.id));
      if (this.editandoUsuarioId === usuario.id) this.cancelarUsuario();
      this.mensajeUsuario.set(`Usuario «${usuario.nombre}» eliminado.`);
      await this.cargar();
    } catch (e: unknown) {
      this.errorUsuario.set(mensajeError(e as never));
    }
  }

  private ponerMarcador(lat: number, lng: number, texto: string): void {
    if (!this.mapa) return;
    if (this.marcador) {
      this.marcador.setLatLng([lat, lng]);
      this.marcador.bindPopup(texto).openPopup();
      return;
    }
    this.marcador = L.marker([lat, lng]).addTo(this.mapa).bindPopup(texto).openPopup();
  }
}