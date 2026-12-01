/**
 * "IA" ligera que corre en el navegador (sin llaves ni servicios externos):
 *  - regresión lineal para pronosticar préstamos,
 *  - reglas que generan recomendaciones a partir de los datos,
 *  - comprensión de preguntas por intención (palabras clave ponderadas).
 */
import { Equipo } from '../Servicios/equipos';
import {
  EquipoPorEstado,
  FallaPorCategoria,
  PrestamoPorPeriodo,
} from '../Servicios/reportes';

export interface Datos {
  equipos: Equipo[];
  estados: EquipoPorEstado[];
  prestamos: PrestamoPorPeriodo[];
  fallas: FallaPorCategoria[];
}

export type Nivel = 'ok' | 'info' | 'warn' | 'bad';

export interface Hallazgo {
  nivel: Nivel;
  titulo: string;
  detalle: string;
}

export interface Pronostico {
  etiquetas: string[];
  real: number[];
  prediccion: (number | null)[];
  pendiente: number;
  siguiente: number;
}

const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const normalizar = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const nombreEstado = (e: string): string =>
  ({ disponible: 'Disponible', prestado: 'Prestado', reparacion: 'En reparación' } as Record<string, string>)[
    normalizar(e)
  ] ?? e;

/* ---------------- Regresión lineal simple (mínimos cuadrados) ---------------- */
export function pronosticar(datos: PrestamoPorPeriodo[], pasos = 3): Pronostico | null {
  const orden = [...datos].sort((a, b) => a.anio - b.anio || a.mes - b.mes);
  if (orden.length < 2) return null;

  const y = orden.map((d) => Number(d.cantidad));
  const n = y.length;
  const x = y.map((_, i) => i);
  const mx = suma(x) / n;
  const my = suma(y) / n;
  const den = suma(x.map((xi) => (xi - mx) ** 2)) || 1;
  const m = suma(x.map((xi, i) => (xi - mx) * (y[i] - my))) / den;
  const b = my - m * mx;
  const f = (xi: number) => Math.max(0, Math.round(m * xi + b));

  const ultimo = orden[n - 1];
  const etiquetas = orden.map((d) => d.periodo);
  let anio = ultimo.anio;
  let mes = ultimo.mes;
  for (let i = 1; i <= pasos; i++) {
    mes++;
    if (mes > 12) {
      mes = 1;
      anio++;
    }
    etiquetas.push(`${anio}-${String(mes).padStart(2, '0')}`);
  }

  return {
    etiquetas,
    real: [...y, ...Array(pasos).fill(null)] as number[],
    // La línea punteada arranca en el último dato real para que se vea continua
    prediccion: [...Array(n - 1).fill(null), y[n - 1], ...Array.from({ length: pasos }, (_, i) => f(n + i))],
    pendiente: m,
    siguiente: f(n),
  };
}

/* ---------------- Recomendaciones automáticas ---------------- */
export function analizar(d: Datos): Hallazgo[] {
  const out: Hallazgo[] = [];
  const total = suma(d.estados.map((e) => Number(e.cantidad)));
  const cant = (est: string) =>
    suma(d.estados.filter((e) => normalizar(e.estado) === est).map((e) => Number(e.cantidad)));

  if (total === 0) {
    return [{ nivel: 'info', titulo: 'Sin inventario', detalle: 'Aún no hay equipos registrados.' }];
  }

  const disp = cant('disponible');
  const rep = cant('reparacion');
  const pDisp = Math.round((disp / total) * 100);
  const pRep = Math.round((rep / total) * 100);

  if (pDisp < 30) {
    out.push({
      nivel: 'bad',
      titulo: `Disponibilidad baja (${pDisp}%)`,
      detalle: `Solo ${disp} de ${total} equipos están libres. Considere reforzar el inventario o acelerar las devoluciones.`,
    });
  } else if (pDisp < 55) {
    out.push({
      nivel: 'warn',
      titulo: `Disponibilidad moderada (${pDisp}%)`,
      detalle: `${disp} de ${total} equipos están libres.`,
    });
  } else {
    out.push({
      nivel: 'ok',
      titulo: `Buena disponibilidad (${pDisp}%)`,
      detalle: `${disp} de ${total} equipos están listos para prestarse.`,
    });
  }

  if (pRep >= 20) {
    out.push({
      nivel: 'warn',
      titulo: `${pRep}% del inventario en reparación`,
      detalle: `${rep} equipos fuera de servicio. Conviene priorizar su mantenimiento.`,
    });
  }

  if (d.fallas.length) {
    const top = [...d.fallas].sort((a, b) => b.cantidad - a.cantidad)[0];
    const criticas = suma(d.fallas.map((f) => Number(f.criticas)));
    out.push({
      nivel: criticas > 0 ? 'bad' : 'info',
      titulo: `Falla más frecuente: ${top.categoriaFalla}`,
      detalle:
        `${top.cantidad} reportes` +
        (criticas > 0 ? `. Hay ${criticas} falla(s) crítica(s) en total que requieren atención inmediata.` : '.'),
    });
  }

  const p = pronosticar(d.prestamos);
  if (p) {
    const sube = p.pendiente > 0.15;
    const baja = p.pendiente < -0.15;
    out.push({
      nivel: sube ? 'info' : 'ok',
      titulo: sube ? 'Demanda de préstamos al alza' : baja ? 'Demanda de préstamos a la baja' : 'Demanda estable',
      detalle: `El modelo estima ~${p.siguiente} préstamos para el próximo periodo (${p.etiquetas[p.etiquetas.length - 3]}).`,
    });
  }

  const sinUbic = d.equipos.filter((e) => e.latitud == null || e.longitud == null).length;
  if (sinUbic > 0) {
    out.push({
      nivel: 'info',
      titulo: `${sinUbic} equipo(s) sin ubicación`,
      detalle: 'Asígneles coordenadas desde la sección Mapa para tenerlos localizados.',
    });
  }
  return out;
}

/* ---------------- Preguntas en lenguaje natural ---------------- */
interface Intencion {
  id: string;
  claves: string[];
}

const INTENCIONES: Intencion[] = [
  { id: 'resumen', claves: ['resumen', 'general', 'estado general', 'como estamos', 'situacion', 'panorama'] },
  { id: 'total', claves: ['cuantos equipos', 'total', 'inventario', 'cuantos hay'] },
  { id: 'disponibles', claves: ['disponible', 'libres', 'puedo prestar', 'prestar'] },
  { id: 'prestados', claves: ['prestado', 'en prestamo', 'ocupado', 'fuera'] },
  { id: 'reparacion', claves: ['reparacion', 'descompuesto', 'danado', 'roto', 'mantenimiento'] },
  { id: 'fallas', claves: ['falla', 'incidencia', 'problema', 'categoria'] },
  { id: 'criticas', claves: ['critica', 'critico', 'grave', 'urgente'] },
  { id: 'prestamos', claves: ['prestamo', 'periodo', 'historial', 'mes'] },
  { id: 'pronostico', claves: ['pronostico', 'prediccion', 'predecir', 'futuro', 'proximo', 'tendencia', 'proyeccion'] },
  { id: 'ubicacion', claves: ['ubicacion', 'ubicado', 'mapa', 'coordenadas', 'donde'] },
  { id: 'recomendar', claves: ['recomienda', 'recomendacion', 'consejo', 'que hago', 'sugerencia', 'alerta'] },
  { id: 'ayuda', claves: ['ayuda', 'que puedes', 'hola', 'como funciona'] },
];

export const SUGERENCIAS = [
  'Dame un resumen general',
  '¿Cuántos equipos están disponibles?',
  '¿Cuál es la falla más común?',
  'Pronóstico de préstamos',
  '¿Qué equipos están en reparación?',
  '¿Qué me recomiendas?',
];

export interface Respuesta {
  texto: string;
  lista?: string[];
}

export function responder(pregunta: string, d: Datos): Respuesta {
  const q = normalizar(pregunta).trim();
  if (!q) return { texto: 'Escriba una pregunta o elija una de las sugerencias.' };

  // 1) ¿Menciona un equipo concreto (por nombre o número de serie)?
  const equipo = d.equipos.find(
    (e) => q.includes(normalizar(e.numeroSerie)) || (e.nombre.length > 3 && q.includes(normalizar(e.nombre))),
  );
  if (equipo) {
    const ubic =
      equipo.latitud != null && equipo.longitud != null
        ? `Ubicación: ${Number(equipo.latitud).toFixed(5)}, ${Number(equipo.longitud).toFixed(5)}.`
        : 'Aún no tiene ubicación asignada.';
    return {
      texto: `${equipo.nombre} (serie ${equipo.numeroSerie}) está «${nombreEstado(equipo.estado)}». ${ubic}`,
    };
  }

  // 2) Intención con mayor puntaje
  let mejor: { id: string; puntos: number } = { id: '', puntos: 0 };
  for (const it of INTENCIONES) {
    const puntos = it.claves.reduce((acc, c) => acc + (q.includes(c) ? c.split(' ').length : 0), 0);
    if (puntos > mejor.puntos) mejor = { id: it.id, puntos };
  }

  const porEstado = (est: string) => d.equipos.filter((e) => normalizar(e.estado) === est);
  const total = d.equipos.length || suma(d.estados.map((e) => Number(e.cantidad)));

  switch (mejor.id) {
    case 'total':
      return { texto: `Hay ${total} equipos registrados en el inventario.` };

    case 'disponibles': {
      const l = porEstado('disponible');
      return {
        texto: l.length ? `Hay ${l.length} equipo(s) disponibles para préstamo.` : 'Por ahora no hay equipos disponibles.',
        lista: l.slice(0, 8).map((e) => `${e.nombre} · ${e.numeroSerie}`),
      };
    }
    case 'prestados': {
      const l = porEstado('prestado');
      return {
        texto: l.length ? `${l.length} equipo(s) están actualmente prestados.` : 'No hay equipos prestados en este momento.',
        lista: l.slice(0, 8).map((e) => `${e.nombre} · ${e.numeroSerie}`),
      };
    }
    case 'reparacion': {
      const l = porEstado('reparacion');
      return {
        texto: l.length ? `${l.length} equipo(s) están en reparación.` : 'Ningún equipo está en reparación. ¡Buenas noticias!',
        lista: l.slice(0, 8).map((e) => `${e.nombre} · ${e.numeroSerie}`),
      };
    }
    case 'fallas':
    case 'criticas': {
      if (!d.fallas.length) return { texto: 'No hay fallas registradas todavía.' };
      const ord = [...d.fallas].sort((a, b) => b.cantidad - a.cantidad);
      const crit = suma(d.fallas.map((f) => Number(f.criticas)));
      return {
        texto: `La categoría con más fallas es «${ord[0].categoriaFalla}» (${ord[0].cantidad}). En total hay ${crit} falla(s) crítica(s).`,
        lista: ord.map((f) => `${f.categoriaFalla}: ${f.cantidad} (${f.criticas} críticas)`),
      };
    }
    case 'prestamos': {
      const t = suma(d.prestamos.map((p) => Number(p.cantidad)));
      if (!t) return { texto: 'Aún no hay préstamos registrados.' };
      const top = [...d.prestamos].sort((a, b) => b.cantidad - a.cantidad)[0];
      return {
        texto: `Se han registrado ${t} préstamos. El mejor periodo fue ${top.periodo} con ${top.cantidad}.`,
      };
    }
    case 'pronostico': {
      const p = pronosticar(d.prestamos);
      if (!p) return { texto: 'Necesito al menos dos periodos de préstamos para estimar una tendencia.' };
      const dir = p.pendiente > 0.15 ? 'creciente' : p.pendiente < -0.15 ? 'decreciente' : 'estable';
      return {
        texto: `La tendencia es ${dir}. Estimo ${p.siguiente} préstamos para el próximo periodo (regresión lineal sobre ${p.real.filter((v) => v != null).length} periodos).`,
      };
    }
    case 'ubicacion': {
      const sin = d.equipos.filter((e) => e.latitud == null || e.longitud == null);
      return {
        texto: sin.length
          ? `${d.equipos.length - sin.length} equipo(s) ya tienen ubicación y ${sin.length} aún no.`
          : 'Todos los equipos tienen ubicación asignada.',
        lista: sin.slice(0, 8).map((e) => `Sin ubicación: ${e.nombre}`),
      };
    }
    case 'recomendar':
    case 'resumen': {
      const h = analizar(d);
      return { texto: 'Esto es lo que observo en sus datos:', lista: h.map((x) => `${x.titulo}. ${x.detalle}`) };
    }
    case 'ayuda':
      return {
        texto:
          'Puedo responder sobre disponibilidad, equipos en reparación, fallas, préstamos, ubicaciones y pronósticos. También puede escribir el nombre o número de serie de un equipo.',
      };
    default:
      return {
        texto: 'No estoy seguro de haber entendido. Pruebe con «resumen», «equipos en reparación» o «pronóstico de préstamos».',
      };
  }
}
