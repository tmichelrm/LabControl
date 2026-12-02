import {
  AfterViewInit,
  Component,
  OnDestroy,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { Equipo, EquiposService } from '../../Servicios/equipos';

const ETIQUETA_ESTADO: Record<string, string> = {
  disponible: 'Disponible',
  prestado: 'Prestado',
  reparacion: 'En reparación',
};

const esc = (t: unknown) =>
  String(t ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string,
  );

const pin = (clase: string) =>
  L.divIcon({
    className: 'lc-pin-wrap',
    html: `<span class="lc-pin lc-pin--${clase}"></span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
    popupAnchor: [0, -26],
  });

@Component({
  selector: 'app-mapa',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './mapa.html',
  styleUrl: './mapa.css',
})
export class Mapa implements AfterViewInit, OnDestroy {
  private readonly equiposApi = inject(EquiposService);

  protected readonly equipos = signal<Equipo[]>([]);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');
  protected readonly latitud = signal<number | null>(null);
  protected readonly longitud = signal<number | null>(null);
  protected equipoSeleccionado: number | null = null;

  private mapa?: L.Map;
  private capaMarcadores?: L.LayerGroup;
  private marcadorActual?: L.Marker;

  ngAfterViewInit(): void {
    this.iniciarMapa();
    this.cargarEquipos();
  }

  ngOnDestroy(): void {
    this.mapa?.remove();
  }

  protected obtenerMiUbicacion(): void {
    this.error.set('');
    this.mensaje.set('');

    if (!navigator.geolocation) {
      this.error.set('Este navegador no soporta geolocalización');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        this.latitud.set(lat);
        this.longitud.set(lng);
        this.mapa?.setView([lat, lng], 16);
        this.mostrarMarcadorActual(lat, lng, 'Mi ubicación');
        this.mensaje.set('Ubicación obtenida del navegador');
      },
      (err) => {
        const causas: Record<number, string> = {
          1: 'Permiso de ubicación denegado. Actívelo en el candado de la barra de direcciones.',
          2: 'No fue posible determinar su posición en este momento.',
          3: 'Se agotó el tiempo de espera para obtener la ubicación.',
        };
        this.error.set(
          causas[err.code] ??
            'No se pudo obtener la ubicación. Revise los permisos del navegador.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  protected async guardarUbicacion(): Promise<void> {
    this.error.set('');
    this.mensaje.set('');

    if (this.equipoSeleccionado == null) {
      this.error.set('Seleccione un equipo');
      return;
    }

    const lat = this.latitud();
    const lng = this.longitud();
    if (lat == null || lng == null) {
      this.error.set('Primero obtén tu ubicación o haz clic en el mapa');
      return;
    }

    this.guardando.set(true);
    try {
      await firstValueFrom(
        this.equiposApi.actualizarUbicacion(this.equipoSeleccionado, lat, lng),
      );
      this.mensaje.set('Ubicación guardada en la API');
      await this.cargarEquipos();
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.guardando.set(false);
    }
  }

  private iniciarMapa(): void {
    const iconRetina = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
    const icon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
    const shadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';
    L.Marker.prototype.options.icon = L.icon({
      iconRetinaUrl: iconRetina,
      iconUrl: icon,
      shadowUrl: shadow,
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41],
    });

    this.mapa = L.map('mapaLab').setView([19.883692116523605, -97.39338070974249], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(this.mapa);

    this.capaMarcadores = L.layerGroup().addTo(this.mapa);

    this.mapa.on('click', (e: L.LeafletMouseEvent) => {
      this.latitud.set(e.latlng.lat);
      this.longitud.set(e.latlng.lng);
      this.mostrarMarcadorActual(e.latlng.lat, e.latlng.lng, 'Posición elegida');
      this.mensaje.set('Coordenadas tomadas del mapa');
    });
  }

  protected async alElegirEquipo(): Promise<void> {
    const id = this.equipoSeleccionado;
    if (id == null) return;
    try {
      const ubicacion = await firstValueFrom(this.equiposApi.obtenerUbicacion(id));
      if (ubicacion.latitud == null || ubicacion.longitud == null) return;
      const lat = Number(ubicacion.latitud);
      const lng = Number(ubicacion.longitud);
      this.latitud.set(lat);
      this.longitud.set(lng);
      this.mostrarMarcadorActual(lat, lng, ubicacion.nombre);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    }
  }

  private async cargarEquipos(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [lista, ubicados] = await Promise.all([
        firstValueFrom(this.equiposApi.listar()),
        firstValueFrom(this.equiposApi.conUbicacion()),
      ]);
      this.equipos.set(lista);
      this.pintarEquiposEnMapa(ubicados);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.cargando.set(false);
    }
  }

  private pintarEquiposEnMapa(conUbicacion: Equipo[]): void {
    this.capaMarcadores?.clearLayers();

    for (const equipo of conUbicacion) {
      const clave = String(equipo.estado ?? '').toLowerCase();
      const marker = L.marker([Number(equipo.latitud), Number(equipo.longitud)], {
        icon: pin(clave in ETIQUETA_ESTADO ? clave : 'disponible'),
      });
      marker.bindPopup(
        `<div class="lc-popup"><strong>${esc(equipo.nombre)}</strong>` +
          `<span class="serie">${esc(equipo.numeroSerie)}</span>` +
          `<span class="lc-chip lc-chip--${esc(clave)}">${esc(ETIQUETA_ESTADO[clave] ?? equipo.estado)}</span></div>`,
      );
      this.capaMarcadores?.addLayer(marker);
    }
  }

  private mostrarMarcadorActual(lat: number, lng: number, texto: string): void {
    if (!this.mapa) return;

    if (this.marcadorActual) {
      this.marcadorActual.setLatLng([lat, lng]);
      this.marcadorActual.bindPopup(esc(texto)).openPopup();
      return;
    }

    this.marcadorActual = L.marker([lat, lng], { icon: pin('actual') })
      .addTo(this.mapa)
      .bindPopup(esc(texto))
      .openPopup();
  }
}