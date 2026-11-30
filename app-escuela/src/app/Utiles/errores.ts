import { HttpErrorResponse } from "@angular/common/http";

export function mensajeError(e : HttpErrorResponse): string{
    if (e.status ===0)
        return"Sin conexion a api: revisar internet y cors";
    if(typeof e.error === 'string')
        return e.error;
    return e.error?.title ?? 'Ocurrrio un error inesperado';
}