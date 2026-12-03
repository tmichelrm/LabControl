import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../Servicios/auth';
import { mensajeError } from '../../Utiles/errores';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly modoRegistro = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');

  protected correo = '';
  protected password = '';
  protected nombre = '';
  protected noControl = '';

  protected async enviar(): Promise<void> {
    this.error.set('');
    if (!this.correo || !this.password) {
      this.error.set('Escriba su correo y contraseña.');
      return;
    }
    if (this.modoRegistro() && (!this.nombre || !this.noControl)) {
      this.error.set('Complete todos los campos.');
      return;
    }

    this.enviando.set(true);
    try {
      if (this.modoRegistro()) {
        await firstValueFrom(
          this.auth.registro({
            noControl: this.noControl,
            nombre: this.nombre,
            correo: this.correo,
            password: this.password,
          }),
        );
      } else {
        await firstValueFrom(this.auth.login(this.correo, this.password));
      }
      await this.router.navigate([this.auth.esResponsable() ? '/estadisticas' : '/prestamos']);
    } catch (e: unknown) {
      this.error.set(mensajeError(e as never));
    } finally {
      this.enviando.set(false);
    }
  }
}