// Cálculos puros de Integrantes (sin React).

import { differenceInCalendarDays, parseISO, setYear, startOfDay } from "date-fns";
import type { Tone } from "@/shared/ui";
import type { Fee } from "@/features/finance/types";
import type { MemberRole, MemberCategory, PetSpecies, Member } from "./types";

// ── Categorías y cargos ──────────────────────────────────────────────────────

export interface CategoryInfo {
  clave: MemberCategory;
  /** Plural, para cabeceras ("Socios"). */
  etiqueta: string;
  /** Singular, para el perfil ("Socio"). */
  singular: string;
  emoji: string;
  tono: Tone;
}

export const CATEGORIES: readonly CategoryInfo[] = [
  { clave: "cargos", etiqueta: "Cargos", singular: "Cargo", emoji: "⚜️", tono: "brand" },
  { clave: "socios", etiqueta: "Socios", singular: "Socio", emoji: "🤝", tono: "warning" },
  { clave: "contribuyentes", etiqueta: "Contribuyentes", singular: "Contribuyente", emoji: "💚", tono: "success" },
  { clave: "socios_honorificos", etiqueta: "Socios Honoríficos", singular: "Socio Honorífico", emoji: "🏅", tono: "info" },
  { clave: "patitas", etiqueta: "Patitas de la Peña", singular: "Patitas de la Peña", emoji: "🐾", tono: "danger" },
];

export const categoryInfo = (clave: MemberCategory | null | undefined) =>
  CATEGORIES.find(c => c.clave === clave);

/** Orden de la junta: así se listan los cargos. */
export const ROLE_ORDER: readonly MemberRole[] = ["presidente", "vicepresidente", "secretario", "tesorero", "vocal"];

export const ROLE_LABELS: Record<string, string> = {
  presidente: "Presidente",
  vicepresidente: "Vicepresidente",
  secretario: "Secretario",
  tesorero: "Tesorero",
  vocal: "Vocal",
};

export const roleLabel = (cargo: MemberRole | null | undefined) =>
  cargo ? ROLE_LABELS[cargo] ?? cargo : "";

/** Al pasar a una categoría que no es `cargos`, el cargo se borra. */
export function roleOnMove(categoriaNueva: MemberCategory, cargoActual: MemberRole | null | undefined) {
  return categoriaNueva === "cargos" ? cargoActual ?? null : null;
}

// ── Listas ───────────────────────────────────────────────────────────────────

const normalizar = (s: string) => s.trim().toLowerCase();

export function nameMatches(i: Pick<Member, "nombre">, busqueda: string) {
  const b = normalizar(busqueda);
  return !b || (i.nombre ?? "").toLowerCase().includes(b);
}

export const byName = (a: Pick<Member, "nombre">, b: Pick<Member, "nombre">) =>
  (a.nombre ?? "").localeCompare(b.nombre ?? "");

/** Integrantes de una categoría que encajan con la búsqueda, ya ordenados. */
export function membersInCategory(integrantes: readonly Member[], categoria: MemberCategory, busqueda: string) {
  const lista = integrantes.filter(i => i.categoria === categoria && nameMatches(i, busqueda));
  if (categoria === "cargos") {
    const pos = (c: MemberRole | null | undefined) => ROLE_ORDER.indexOf(c ?? "");
    return lista.sort((a, b) => pos(a.cargo) - pos(b.cargo));
  }
  return lista.sort(byName);
}

/** Socios a efectos de la cabecera: categoría `socios` o `cargos`. */
export const countPartners = (integrantes: readonly Member[]) =>
  integrantes.filter(i => i.categoria === "socios" || i.categoria === "cargos").length;

// ── Cumpleaños ───────────────────────────────────────────────────────────────

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** true si la fecha trae un año real (no `0000`). */
const tieneAnio = (fechaNac: string) => !fechaNac.startsWith("0000");

/** Días que faltan para el próximo cumpleaños (0 = hoy), o `null` sin fecha. */
export function daysUntilBirthday(fechaNac: string | null | undefined, hoy = new Date()): number | null {
  if (!fechaNac) return null;
  const nac = parseISO(fechaNac);
  if (Number.isNaN(nac.getTime())) return null;
  const dia = startOfDay(hoy);
  let diff = differenceInCalendarDays(setYear(nac, dia.getFullYear()), dia);
  if (diff < 0) diff = differenceInCalendarDays(setYear(nac, dia.getFullYear() + 1), dia);
  return diff;
}

/** Edad cumplida hoy, o `null` sin fecha o sin año. */
export function currentAge(fechaNac: string | null | undefined, hoy = new Date()): number | null {
  if (!fechaNac || !tieneAnio(fechaNac)) return null;
  const nac = parseISO(fechaNac);
  if (Number.isNaN(nac.getTime())) return null;
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad;
}

/** "5 de marzo" o "5 de marzo de 1990" (sin año si es `0000`). */
export function longBirthdayDate(fechaNac: string | null | undefined, conAnio = true): string {
  if (!fechaNac) return "";
  const p = fechaNac.split("-");
  if (p.length !== 3) return fechaNac;
  const etiqueta = `${parseInt(p[2], 10)} de ${MESES[parseInt(p[1], 10) - 1] ?? "?"}`;
  return conAnio && p[0] !== "0000" ? `${etiqueta} de ${p[0]}` : etiqueta;
}

/** Ordena por cercanía del cumpleaños y separa los de los próximos 30 días. */
export function groupBirthdays<T extends Pick<Member, "fecha_nacimiento">>(integrantes: readonly T[], hoy = new Date()) {
  const conDias = integrantes.map(i => ({ integrante: i, dias: daysUntilBirthday(i.fecha_nacimiento, hoy) }));
  conDias.sort((a, b) => {
    if (a.dias === null && b.dias === null) return 0;
    if (a.dias === null) return 1;
    if (b.dias === null) return -1;
    return a.dias - b.dias;
  });
  return {
    proximos: conDias.filter(x => x.dias !== null && x.dias <= 30),
    resto: conDias.filter(x => x.dias === null || x.dias > 30),
  };
}

// ── Cuotas (GestionSocios) ───────────────────────────────────────────────────

export function feeSummary(totalIntegrantes: number, cuotas: readonly Fee[]) {
  return {
    total: totalIntegrantes,
    /** Integrantes con al menos una cuota pagada. */
    alDia: new Set(cuotas.filter(c => c.pagada).map(c => c.integrante_id)).size,
    /** Integrantes con al menos una cuota pendiente. */
    pendientes: new Set(cuotas.filter(c => !c.pagada).map(c => c.integrante_id)).size,
  };
}

export function feesByMember(cuotas: readonly Fee[]) {
  const mapa = new Map<string, Fee[]>();
  for (const c of cuotas) {
    const lista = mapa.get(c.integrante_id);
    if (lista) lista.push(c);
    else mapa.set(c.integrante_id, [c]);
  }
  return mapa;
}

/** Hoy como `"YYYY-MM-DD"` en hora local. */
export function todayISO(hoy = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${hoy.getFullYear()}-${p(hoy.getMonth() + 1)}-${p(hoy.getDate())}`;
}

// ── Mascotas ─────────────────────────────────────────────────────────────────

export const SPECIES: readonly { valor: PetSpecies; etiqueta: string; emoji: string }[] = [
  { valor: "perro", etiqueta: "Perro", emoji: "🐕" },
  { valor: "gato", etiqueta: "Gato", emoji: "🐱" },
  { valor: "conejo", etiqueta: "Conejo", emoji: "🐇" },
  { valor: "pajaro", etiqueta: "Pájaro", emoji: "🐦" },
  { valor: "reptil", etiqueta: "Reptil", emoji: "🦎" },
  { valor: "otro", etiqueta: "Otro", emoji: "🐾" },
];

export const speciesEmoji = (e: PetSpecies) => SPECIES.find(x => x.valor === e)?.emoji ?? "🐾";
export const speciesLabel = (e: PetSpecies) => SPECIES.find(x => x.valor === e)?.etiqueta ?? e;
