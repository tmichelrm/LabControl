import { Routes } from '@angular/router';
import { Estadisticas } from './Componentes/estadisticas/estadisticas';
import { Mapa } from './Componentes/mapa/mapa';
import { Asistente } from './Componentes/asistente/asistente';
import { Equipos } from './Componentes/equipos/equipos';
import { SolicitarPrestamo } from './Componentes/prestamo/prestamo';
import { Catalogos } from './Componentes/catalogos/catalogos';
import { NotFound } from './Componentes/not-found/not-found';
import { Inicio } from './Componentes/inicio/inicio';
import { Incidencias } from './Componentes/incidencias/incidencias';
import { Devoluciones } from './Componentes/devoluciones/devoluciones';
import { Historial } from './Componentes/historial/historial';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'inicio', component: Inicio },
  { path: 'estadisticas', component: Estadisticas },
  { path: 'equipos', component: Equipos },
  { path: 'prestamos', component: SolicitarPrestamo },
  { path: 'devoluciones', component: Devoluciones },
  { path: 'historial', component: Historial },
  { path: 'incidencias', component: Incidencias },
  { path: 'catalogos', component: Catalogos },
  { path: 'mapa', component: Mapa },
  { path: 'asistente', component: Asistente },
  { path: '**', component: NotFound },
];
