import * as L from 'leaflet';

export interface EdificioTec {
  nombre: string;
  edificio: string;
  latitud: number;
  longitud: number;
}

export const CENTRO_TEC = { latitud: 19.88283, longitud: -97.39337 };

export const EDIFICIOS_TEC: EdificioTec[] = [
  {
    nombre: 'Medición',
    edificio: 'Talleres de Mecatrónica',
    latitud: 19.88355,
    longitud: -97.3927,
  },
  {
    nombre: 'Alimentación',
    edificio: 'Talleres de Mecatrónica',
    latitud: 19.88355,
    longitud: -97.3927,
  },
  {
    nombre: 'Soldadura',
    edificio: 'Talleres de Mecatrónica',
    latitud: 19.88355,
    longitud: -97.3927,
  },
  {
    nombre: 'Prototipado',
    edificio: 'Talleres de Mecatrónica',
    latitud: 19.88355,
    longitud: -97.3927,
  },
  {
    nombre: 'Herramientas',
    edificio: 'Talleres de Mecatrónica',
    latitud: 19.88355,
    longitud: -97.3927,
  },
  {
    nombre: 'Cómputo',
    edificio: 'Edificio D',
    latitud: 19.88265,
    longitud: -97.39293,
  },
  {
    nombre: 'Redes',
    edificio: 'Edificio D',
    latitud: 19.88265,
    longitud: -97.39293,
  },
  {
    nombre: 'Accesorios',
    edificio: 'Edificio D',
    latitud: 19.88265,
    longitud: -97.39293,
  },
  {
    nombre: 'Audiovisual',
    edificio: 'Edificio E',
    latitud: 19.88315,
    longitud: -97.39255,
  },
];

export function iconoLeaflet(): L.Icon {
  return L.icon({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });
}
