// Cálculos puros de la lotería (sin React). src/lib/loteria.js re-exporta
// claveTitular y nombresExternos para el código antiguo.

import type { CambiosEntidad, NuevaEntidad } from "@/api/client";
import { aNumero } from "@/shared/lib/formato";
import type { TonoBarra } from "@/shared/ui";
import type {
  GrupoTitular, Loteria, NumeroPapeleta, OrdenGrupos, TalonarioLoteria,
} from "./tipos";
import type { Integrante } from "@/features/integrantes/tipos";

type TalonarioMin = Pick<TalonarioLoteria, "externo" | "integrante_id" | "integrante_nombre">;

/**
 * Clave del titular de un talonario, para agruparlos por persona.
 * Los de un socio se agrupan por integrante_id; los externos (comercios, etc.)
 * no tienen integrante, así que se agrupan por su nombre.
 */
export function claveTitular(talonario: TalonarioMin): string {
  if (talonario.externo) {
    return `externo:${(talonario.integrante_nombre || "").trim().toLowerCase()}`;
  }
  return talonario.integrante_id || `sin-integrante:${talonario.integrante_nombre || ""}`;
}

/** Nombres de los externos que ya tienen talonarios (para sugerirlos al asignar). */
export function nombresExternos(talonarios: readonly TalonarioMin[] | null | undefined): string[] {
  const nombres = new Set<string>();
  (talonarios || []).forEach(t => {
    if (t.externo && t.integrante_nombre) nombres.add(t.integrante_nombre.trim());
  });
  return [...nombres].sort((a, b) => a.localeCompare(b, "es"));
}

// ─── Números y cantidades ──────────────────────────────────────────────────

/** Número de papeleta (el backend lo manda como texto) a número. */
export const numeroPapeleta = (v: NumeroPapeleta | null | undefined) => aNumero(v);

/** "7" → "007" (como se muestran los números de talonario). */
export const numeroConCeros = (v: NumeroPapeleta | null | undefined) => String(v ?? "").padStart(3, "0");

/** Precio por papeleta; 0 o vacío cuenta como 1 € (como siempre ha hecho la app). */
export const precioPapeleta = (l: Pick<Loteria, "precio_participacion"> | null | undefined) =>
  l?.precio_participacion || 1;

/** Lo que gana la peña por papeleta: precio − parte que se juega. */
export const beneficioPorPapeleta = (l: Pick<Loteria, "precio_participacion" | "precio_carroza"> | null | undefined) =>
  precioPapeleta(l) - (l?.precio_carroza || 0);

type CampoCantidad = "cantidad_asignada" | "cantidad_vendida" | "cantidad_devuelta";
export const sumar = (tals: readonly TalonarioLoteria[], campo: CampoCantidad) =>
  tals.reduce((s, t) => s + (t[campo] || 0), 0);

/** Papeletas sin vender ni devolver. */
export const pendientesTalonario = (t: TalonarioLoteria) =>
  Math.max(0, (t.cantidad_asignada || 0) - (t.cantidad_vendida || 0) - (t.cantidad_devuelta || 0));

/** Primer número sin usar después del último talonario. */
export function siguienteNumeroLibre(tals: readonly TalonarioLoteria[]): number {
  if (tals.length === 0) return 1;
  return Math.max(...tals.map(t => numeroPapeleta(t.numeros_fin))) + 1;
}

export const talonariosDe = (tals: readonly TalonarioLoteria[], loteriaId: string) =>
  tals.filter(t => t.loteria_id === loteriaId);

export const porcentaje = (parte: number, total: number) => (total > 0 ? Math.round((parte / total) * 100) : 0);

/** true si la fecha límite ya ha pasado. */
export function estaVencida(l: Pick<Loteria, "fecha_limite"> | null | undefined, ahora = new Date()): boolean {
  return !!l?.fecha_limite && new Date(l.fecha_limite) < ahora;
}

// ─── Años y filtros ────────────────────────────────────────────────────────

/** Año de la campaña: el de la fecha límite o, si no hay, el de creación. */
export function anioLoteria(l: Loteria): number | null {
  const f = l.fecha_limite || l.created_date;
  if (!f) return null;
  const anio = new Date(f).getFullYear();
  return Number.isFinite(anio) ? anio : null;
}

export function aniosLoterias(loterias: readonly Loteria[]): number[] {
  const anios = new Set<number>();
  loterias.forEach(l => { const a = anioLoteria(l); if (a) anios.add(a); });
  return [...anios].sort((a, b) => b - a);
}

export const filtrarPorAnio = (loterias: readonly Loteria[], anio: number | null) =>
  anio ? loterias.filter(l => anioLoteria(l) === anio) : [...loterias];

export type FiltroEstado = "todas" | "activa" | "cerrada";

/**
 * Loterías de la pestaña Gestión según estado y búsqueda (nombre de la
 * campaña o de algún titular). Con búsqueda, en cada lotería quedan solo los
 * talonarios cuyo titular coincide.
 */
export function filtrarGestion(
  loterias: readonly Loteria[], talonarios: readonly TalonarioLoteria[], estado: FiltroEstado, busqueda: string,
): Array<{ loteria: Loteria; talonarios: TalonarioLoteria[] }> {
  const q = busqueda.trim().toLowerCase();
  const coincide = (t: TalonarioLoteria) => !!t.integrante_nombre?.toLowerCase().includes(q);
  return loterias
    .filter(l => estado === "todas" || l.estado === estado)
    .filter(l => !q || l.nombre.toLowerCase().includes(q) || talonariosDe(talonarios, l.id).some(coincide))
    .map(l => ({
      loteria: l,
      talonarios: talonariosDe(talonarios, l.id).filter(t => !q || coincide(t)),
    }));
}

// ─── Grupos por titular ───────────────────────────────────────────────────

export function agruparPorTitular(tals: readonly TalonarioLoteria[]): GrupoTitular[] {
  const grupos = new Map<string, GrupoTitular>();
  tals.forEach(t => {
    const clave = claveTitular(t);
    let g = grupos.get(clave);
    if (!g) { g = { clave, nombre: t.integrante_nombre || "", talonarios: [] }; grupos.set(clave, g); }
    g.talonarios.push(t);
  });
  return [...grupos.values()];
}

const pendientesSinDevueltas = (tals: readonly TalonarioLoteria[]) =>
  tals.reduce((s, t) => s + Math.max(0, (t.cantidad_asignada || 0) - (t.cantidad_vendida || 0)), 0);

export function ordenarGrupos(grupos: readonly GrupoTitular[], orden: OrdenGrupos): GrupoTitular[] {
  return [...grupos].sort((a, b) => {
    if (orden === "vendidas") return sumar(b.talonarios, "cantidad_vendida") - sumar(a.talonarios, "cantidad_vendida");
    if (orden === "talonarios") return b.talonarios.length - a.talonarios.length;
    if (orden === "pendientes") return pendientesSinDevueltas(b.talonarios) - pendientesSinDevueltas(a.talonarios);
    return a.nombre.localeCompare(b.nombre, "es");
  });
}

export function resumenGrupo(tals: readonly TalonarioLoteria[], precio: number) {
  const asignado = sumar(tals, "cantidad_asignada");
  const vendido = sumar(tals, "cantidad_vendida");
  const devuelto = sumar(tals, "cantidad_devuelta");
  return {
    asignado, vendido, devuelto,
    pendientes: Math.max(0, asignado - vendido - devuelto),
    recaudado: vendido * precio,
    todoEntregado: tals.every(t => t.entregado),
    pct: porcentaje(vendido, asignado),
  };
}

// ─── Asignar talonarios ────────────────────────────────────────────────────

export interface ExternoAuto {
  nombre: string;
  contacto: string;
  /** Talonarios que se le asignan. */
  n: number;
}

export type NuevoTalonario = NuevaEntidad<TalonarioLoteria>;

/**
 * Talonarios del modo automático: primero los socios (en el orden de la
 * lista) y después los externos, con números consecutivos desde `inicio`.
 */
export function planificarAutomatico(args: {
  loteriaId: string;
  papeletasPorTalonario: number;
  inicio: number;
  socios: ReadonlyArray<{ integrante: Integrante; n: number }>;
  externos: readonly ExternoAuto[];
}): NuevoTalonario[] {
  const { loteriaId, papeletasPorTalonario: ppp, socios, externos } = args;
  let inicio = args.inicio;
  const filas: NuevoTalonario[] = [];
  const bloque = (titular: Partial<NuevoTalonario>, n: number) => {
    for (let i = 0; i < n; i++) {
      const fin = inicio + ppp - 1;
      filas.push({
        loteria_id: loteriaId, ...titular,
        numeros_inicio: inicio, numeros_fin: fin,
        cantidad_asignada: ppp, cantidad_vendida: 0,
      });
      inicio = fin + 1;
    }
  };
  socios.forEach(({ integrante, n }) => bloque({ integrante_id: integrante.id, integrante_nombre: integrante.nombre || "" }, n));
  externos.filter(e => e.n > 0).forEach(e => bloque({ externo: true, integrante_nombre: e.nombre, contacto: e.contacto }, e.n));
  return filas;
}

/** Papeletas de un rango manual (0 si no es válido). */
export function cantidadRango(inicio: string, fin: string): number {
  if (!inicio || !fin) return 0;
  return Math.max(0, parseInt(fin) - parseInt(inicio) + 1);
}

/** Otro talonario para el mismo titular que `modelo`, a continuación del último. */
export function talonarioSiguienteDelTitular(modelo: TalonarioLoteria, talLoteria: readonly TalonarioLoteria[]): NuevoTalonario {
  const delTitular = talLoteria.filter(t => claveTitular(t) === claveTitular(modelo));
  const ppp = delTitular.length > 0 ? (delTitular[0].cantidad_asignada || 20) : 20;
  const inicio = siguienteNumeroLibre(talLoteria);
  const titular = modelo.externo
    ? { externo: true, integrante_nombre: modelo.integrante_nombre, contacto: modelo.contacto || "" }
    : { integrante_id: modelo.integrante_id, integrante_nombre: modelo.integrante_nombre };
  return {
    loteria_id: modelo.loteria_id, ...titular,
    numeros_inicio: inicio, numeros_fin: inicio + ppp - 1,
    cantidad_asignada: ppp, cantidad_vendida: 0,
  };
}

/** Talonario con los números más altos del titular de `modelo` (el que se quita con "−"). */
export function ultimoTalonarioDelTitular(modelo: TalonarioLoteria, talLoteria: readonly TalonarioLoteria[]) {
  return talLoteria
    .filter(t => claveTitular(t) === claveTitular(modelo))
    .sort((a, b) => numeroPapeleta(b.numeros_fin) - numeroPapeleta(a.numeros_fin))[0] ?? null;
}

/**
 * Cambia el rango de un talonario y corre los siguientes (los que empiezan en
 * `ini` o después) para que queden consecutivos y conserven su tamaño.
 * Devuelve null si el rango no es válido.
 */
export function renumerar(
  talonario: TalonarioLoteria, ini: number, fin: number, talLoteria: readonly TalonarioLoteria[],
): Array<{ id: string; cambios: CambiosEntidad<TalonarioLoteria> }> | null {
  if (!Number.isFinite(ini) || !Number.isFinite(fin) || ini > fin) return null;
  const cambios: Array<{ id: string; cambios: CambiosEntidad<TalonarioLoteria> }> = [
    { id: talonario.id, cambios: { numeros_inicio: ini, numeros_fin: fin, cantidad_asignada: fin - ini + 1 } },
  ];
  const siguientes = talLoteria
    .filter(t => t.id !== talonario.id && numeroPapeleta(t.numeros_inicio) >= ini)
    .sort((a, b) => numeroPapeleta(a.numeros_inicio) - numeroPapeleta(b.numeros_inicio));
  let inicio = fin + 1;
  for (const t of siguientes) {
    const tam = numeroPapeleta(t.numeros_fin) - numeroPapeleta(t.numeros_inicio);
    cambios.push({ id: t.id, cambios: { numeros_inicio: inicio, numeros_fin: inicio + tam, cantidad_asignada: tam + 1 } });
    inicio += tam + 1;
  }
  return cambios;
}

/** true si al pasar a `nuevas` vendidas el talonario se completa (para avisar). */
export const seCompleta = (t: TalonarioLoteria, nuevas: number) => {
  const asignadas = t.cantidad_asignada || 0;
  return asignadas > 0 && (t.cantidad_vendida || 0) < asignadas && nuevas >= asignadas;
};

// ─── Resúmenes de la pestaña Gestión ───────────────────────────────────────

export function resumenLoteria(l: Loteria, tals: readonly TalonarioLoteria[]) {
  const propios = talonariosDe(tals, l.id);
  const asignadas = sumar(propios, "cantidad_asignada");
  const vendidas = sumar(propios, "cantidad_vendida");
  const devueltas = sumar(propios, "cantidad_devuelta");
  return {
    id: l.id, nombre: l.nombre, estado: l.estado,
    asignadas, vendidas, devueltas,
    pendientes: Math.max(0, asignadas - vendidas - devueltas),
    recaudado: vendidas * precioPapeleta(l),
    entregados: propios.filter(t => t.entregado).length,
    total: propios.length,
  };
}

export function disponibilidad(loterias: readonly Loteria[], tals: readonly TalonarioLoteria[]) {
  return loterias
    .filter(l => (l.total_papeletas || 0) > 0)
    .map(l => {
      const asignadas = sumar(talonariosDe(tals, l.id), "cantidad_asignada");
      return {
        loteria: l, asignadas,
        disponibles: l.total_papeletas - asignadas,
        pct: porcentaje(asignadas, l.total_papeletas),
        sobrepasado: asignadas > l.total_papeletas,
      };
    });
}

/** Ventas de las campañas activas, en total y por socio (por su primer nombre). */
export function progresoActivas(loterias: readonly Loteria[], tals: readonly TalonarioLoteria[]) {
  const activas = new Set(loterias.filter(l => l.estado === "activa").map(l => l.id));
  const propios = tals.filter(t => activas.has(t.loteria_id));
  const asignadas = sumar(propios, "cantidad_asignada");
  const vendidas = sumar(propios, "cantidad_vendida");
  const porSocio = new Map<string, { nombre: string; Vendidas: number; Pendientes: number }>();
  propios.forEach(t => {
    const nombre = t.integrante_nombre?.split(" ")[0] || "?";
    const s = porSocio.get(nombre) ?? { nombre, Vendidas: 0, Pendientes: 0 };
    s.Vendidas += t.cantidad_vendida || 0;
    s.Pendientes += Math.max(0, (t.cantidad_asignada || 0) - (t.cantidad_vendida || 0));
    porSocio.set(nombre, s);
  });
  return {
    asignadas, vendidas,
    pendientes: Math.max(0, asignadas - vendidas),
    pct: porcentaje(vendidas, asignadas),
    porSocio: [...porSocio.values()],
  };
}

// ─── Herramientas ──────────────────────────────────────────────────────────

export interface ResumenTitular {
  clave: string;
  nombre: string;
  talonarios: TalonarioLoteria[];
  totalAsignado: number;
  totalVendido: number;
  totalDevuelto: number;
  /** Nº de talonarios entregados. */
  totalEntregado: number;
}

export const pendientesTitular = (s: ResumenTitular) => s.totalAsignado - s.totalVendido - s.totalDevuelto;

/** Titulares de los talonarios, del que menos ha vendido (en %) al que más. */
export function resumenTitulares(tals: readonly TalonarioLoteria[]): ResumenTitular[] {
  return agruparPorTitular(tals)
    .map(g => ({
      clave: g.clave,
      nombre: g.talonarios[0].integrante_nombre || "",
      talonarios: g.talonarios,
      totalAsignado: sumar(g.talonarios, "cantidad_asignada"),
      totalVendido: sumar(g.talonarios, "cantidad_vendida"),
      totalDevuelto: sumar(g.talonarios, "cantidad_devuelta"),
      totalEntregado: g.talonarios.filter(t => t.entregado).length,
    }))
    .sort((a, b) => {
      const pa = a.totalAsignado > 0 ? a.totalVendido / a.totalAsignado : 0;
      const pb = b.totalAsignado > 0 ? b.totalVendido / b.totalAsignado : 0;
      return pa - pb;
    });
}

/** Han vendido todo pero les queda algún talonario sin entregar. */
export const listosParaEntregar = (titulares: readonly ResumenTitular[]) =>
  titulares.filter(s => s.totalVendido >= s.totalAsignado && s.totalEntregado < s.talonarios.length);

/** Recaudación de las campañas activas: si se vendiera todo vs lo vendido. */
export function recaudacionActivas(loterias: readonly Loteria[], tals: readonly TalonarioLoteria[]) {
  const activas = new Map(loterias.filter(l => l.estado === "activa").map(l => [l.id, l]));
  let esperada = 0, real = 0;
  tals.forEach(t => {
    const l = activas.get(t.loteria_id);
    if (!l) return;
    esperada += (t.cantidad_asignada || 0) * precioPapeleta(l);
    real += (t.cantidad_vendida || 0) * precioPapeleta(l);
  });
  return { esperada, real };
}

/** Dinero que tiene que entregar un titular (vendidas × precio de su lotería). */
export function importeTitular(s: ResumenTitular, loterias: readonly Loteria[]): number {
  return s.talonarios.reduce((acc, t) =>
    acc + (t.cantidad_vendida || 0) * precioPapeleta(loterias.find(l => l.id === t.loteria_id)), 0);
}

/** Tono de una barra de ocupación: rojo si se pasa, ámbar desde el 90 %. */
export const tonoOcupacion = (pct: number, sobrepasado: boolean): TonoBarra =>
  sobrepasado ? "peligro" : pct >= 90 ? "aviso" : "marca";

/**
 * Copia de un talonario para el historial de entregas (EntregaTalonario).
 * `loteria` puede faltar si ya no está en la lista: se usa el id del talonario.
 */
export function registroEntrega(t: TalonarioLoteria, loteria: Pick<Loteria, "id" | "nombre"> | undefined, ahora = new Date()) {
  return {
    loteria_id: loteria?.id || t.loteria_id,
    loteria_nombre: loteria?.nombre || "",
    talonario_id: t.id,
    integrante_id: t.integrante_id,
    integrante_nombre: t.integrante_nombre,
    numeros_inicio: t.numeros_inicio,
    numeros_fin: t.numeros_fin,
    cantidad_vendida: t.cantidad_vendida || 0,
    cantidad_asignada: t.cantidad_asignada || 0,
    fecha_entrega: ahora.toISOString(),
  };
}
