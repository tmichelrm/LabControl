import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { mensajeError } from '../../Utiles/errores';
import { Categoria, CategoriasService } from '../../Servicios/categorias';
import { Usuario, UsuariosService } from '../../Servicios/usuarios';

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './catalogos.html',
  styleUrl: './catalogos.css',
})
export class Catalogos implements OnInit {
  private readonly categoriasApi = inject(CategoriasService);
  private readonly usuariosApi = inject(UsuariosService);

  protected readonly categorias = signal<Categoria[]>([]);
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);

  // Categorías
  protected readonly guardandoCategoria = signal(false);
  protected readonly errorCategoria = signal('');
  protected readonly mensajeCategoria = signal('');
  protected nombreCategoria = '';

  // Usuarios
  protected readonly guardandoUsuario = signal(false);
  protected readonly errorUsuario = signal('');
  protected readonly mensajeUsuario = signal('');
  protected noControl = '';
  protected nombreUsuario = '';
  protected correo = '';
  protected rol: 'solicitante' | 'responsable' = 'solicitante';

  // Error al cargar las listas
  protected readonly error = signal('');

  ngOnInit(): void {
    void this.cargar();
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
    if (!nombre) {
      this.errorCategoria.set('Escriba el nombre de la categoría.');
      return;
    }

    this.guardandoCategoria.set(true);
    try {
      const creada = await firstValueFrom(this.categoriasApi.crear(nombre));
      this.mensajeCategoria.set(`Categoría «${creada.nombre}» agregada.`);
      this.nombreCategoria = '';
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
      const creado = await firstValueFrom(
        this.usuariosApi.crear({ noControl, nombre, correo, rol: this.rol }),
      );
      this.mensajeUsuario.set(`Usuario «${creado.nombre}» agregado.`);
      this.noControl = '';
      this.nombreUsuario = '';
      this.correo = '';
      this.rol = 'solicitante';
      await this.cargar();
    } catch (e: unknown) {
      this.errorUsuario.set(mensajeError(e as never));
    } finally {
      this.guardandoUsuario.set(false);
    }
  }
}