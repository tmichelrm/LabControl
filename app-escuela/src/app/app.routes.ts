import { Routes } from '@angular/router';
import { Estadisticas } from './Componentes/estadisticas/estadisticas';
import { Mapa } from './Componentes/mapa/mapa';
import { NotFound } from './Componentes/not-found/not-found';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'estadisticas' },
  { path: 'estadisticas', component: Estadisticas },
  { path: 'mapa', component: Mapa },
  { path: '**', component: NotFound },
];
