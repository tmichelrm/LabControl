const BORRADOR_FALLA = 'lc-borrador-falla';

export function leerCookie(nombre: string): string | null {
  const prefijo = `${nombre}=`;
  const parte = document.cookie.split('; ').find((p) => p.startsWith(prefijo));
  return parte ? decodeURIComponent(parte.slice(prefijo.length)) : null;
}

export function guardarCookie(nombre: string, valor: string, dias: number): void {
  const expira = new Date(Date.now() + dias * 86400000).toUTCString();
  document.cookie = `${nombre}=${encodeURIComponent(valor)}; expires=${expira}; path=/; SameSite=Lax`;
}

export function leerBorradorFalla<T>(): T | null {
  const texto = sessionStorage.getItem(BORRADOR_FALLA);
  if (!texto) return null;
  try {
    return JSON.parse(texto) as T;
  } catch {
    return null;
  }
}

export function guardarBorradorFalla(valor: unknown): void {
  sessionStorage.setItem(BORRADOR_FALLA, JSON.stringify(valor));
}

export function borrarBorradorFalla(): void {
  sessionStorage.removeItem(BORRADOR_FALLA);
}
