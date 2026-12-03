import { Routes } from '@angular/router';
import { Login } from './Componentes/login/login';
import { soloLogueado, soloResponsable } from './Utiles/guards-guard';
import { Estadisticas } from './Componentes/estadisticas/estadisticas';
import { Equipos } from './Componentes/equipos/equipos';
import { SolicitarPrestamo } from './Componentes/prestamo/prestamo';
import { Catalogos } from './Componentes/catalogos/catalogos';
import { Mapa } from './Componentes/mapa/mapa';
import { Asistente } from './Componentes/asistente/asistente';
import { NotFound } from './Componentes/not-found/not-found';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'estadisticas' },
  { path: 'login', component: Login },
  { path: 'estadisticas', component: Estadisticas, canActivate: [soloResponsable] },
  { path: 'equipos', component: Equipos, canActivate: [soloLogueado] },
  { path: 'prestamos', component: SolicitarPrestamo, canActivate: [soloLogueado] },
  { path: 'catalogos', component: Catalogos, canActivate: [soloResponsable] },
  { path: 'mapa', component: Mapa, canActivate: [soloResponsable] },
  { path: 'asistente', component: Asistente, canActivate: [soloResponsable] },
  { path: '**', component: NotFound },
];