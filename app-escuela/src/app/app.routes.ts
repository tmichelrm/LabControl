import { Routes } from '@angular/router';
import { NotFound } from './Componentes/not-found/not-found';

export const routes: Routes = [
  { path: '**', component: NotFound }
];
