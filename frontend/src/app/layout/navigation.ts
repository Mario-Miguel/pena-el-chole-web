// Construcción de las entradas de navegación a partir de src/lib/menuConfig.js
// (ALL_PAGES, orden guardado) + páginas desactivadas + etiquetas personalizadas.
// Funciones puras salvo la lectura de localStorage del orden y la barra inferior.

import {
  Archive, BarChart2, Beer, BookOpen, Briefcase, Calculator, CalendarDays, ClipboardList,
  Coins, Compass, CreditCard, FileText, FolderOpen, Hammer, HeartPulse, HelpCircle, Home,
  Lightbulb, Link as IconoEnlace, ListChecks, Medal, MessageSquare, NotepadText, PartyPopper,
  PiggyBank, Receipt, ScrollText, Settings, Shield, StickyNote, Theater, Ticket, Trophy, Truck,
  User, Users, Users2, UsersRound, Wallet, Bell, type LucideIcon,
} from "lucide-react";
import type { Session } from "@/api/client";
import { ALL_PAGES, getSavedMenuOrder } from "@/lib/menuConfig";
import { writePreference } from "@/app/preferences";
import type { MenuItem } from "./types";

const ICONOS: Record<string, LucideIcon> = {
  Inicio: Home, Integrantes: Users, Calendario: CalendarDays, Memoria: BookOpen,
  Cuentas: Wallet, Cerveza: Beer, ToDo: ListChecks, Obra: Theater,
  Almacen: Archive, Concurso: Trophy, Resultados: Medal, Sugerencias: Lightbulb,
  NotasPersonales: StickyNote, Notificaciones: Bell, Chat: MessageSquare,
  Votaciones: BarChart2, Ajustes: Settings, Perfil: User, Ayuda: HelpCircle,
  Presupuesto: PiggyBank, Cuotas: CreditCard, Vehiculos: Truck, Enlaces: IconoEnlace,
  GruposTrabajo: UsersRound, LibroCaja: NotepadText, GestionDocumental: FileText,
  ActasReunion: ScrollText, TareasReunion: ClipboardList,
  Organizacion: ClipboardList, Desfile: PartyPopper, Finanzas: Coins, Secretaria: FolderOpen,
  Herramientas: Hammer, Seguridad: HeartPulse, Comunidad: Users2,
  Tesoreria: Wallet, Loteria: Ticket, Tickets: Receipt, DatosPena: FileText,
  Contabilidad: Calculator, TourGuia: Compass, Actividades: PartyPopper, Logros: Medal,
  GestionCargos: Briefcase, PanelCargos: Briefcase, Admin: Shield,
};

export function iconFor(pagina: string): LucideIcon {
  return ICONOS[pagina] ?? FileText;
}

/** Etiquetas de páginas que no están en ALL_PAGES (o que tenían otro nombre en la cabecera). */
const ETIQUETAS_EXTRA: Record<string, string> = {
  Calendario: "Calendario", Memoria: "Galería", Chat: "Chat", Notificaciones: "Notificaciones",
  NotasPersonales: "Notas personales", Admin: "Administración", PanelCargos: "Panel de cargos",
  GestionCargos: "Área de cargos", Tesoreria: "Tesorería", Secretaria: "Secretaría",
  GruposTrabajo: "Grupos de trabajo", LibroCaja: "Libro de Cuentas",
  GestionDocumental: "Documentación", ActasReunion: "Actas de Reunión",
  Sugerencias: "Sugerencias", Votaciones: "Votaciones", Cuotas: "Cuotas", Presupuesto: "Presupuesto",
};

export type Labels = Record<string, string>;

/** Nombre visible de una página: etiqueta personalizada > ALL_PAGES > extras. null si no se conoce. */
export function labelFor(pagina: string, etiquetas: Labels = {}): string | null {
  if (etiquetas[pagina]) return etiquetas[pagina];
  const info = ALL_PAGES.find(p => p.page === pagina);
  return info?.label ?? ETIQUETAS_EXTRA[pagina] ?? null;
}

/** Páginas del menú en el orden guardado, sin las desactivadas por el admin. */
export function menuItems(
  desactivadas: readonly string[], etiquetas: Labels, orden: readonly string[] = getSavedMenuOrder(),
): MenuItem[] {
  const elementos: MenuItem[] = [];
  for (const pagina of orden) {
    if (desactivadas.includes(pagina)) continue;
    const info = ALL_PAGES.find(p => p.page === pagina);
    if (!info) continue;
    elementos.push({
      pagina,
      etiqueta: etiquetas[pagina] || info.label,
      icono: iconFor(pagina),
      emoji: info.emoji,
      tipo: "normal",
    });
  }
  return elementos;
}

export const ROLES_WITH_PANEL = ["presidente", "vicepresidente", "secretario", "tesorero", "vocal"];

const NOMBRE_CARGO: Record<string, string> = {
  presidente: "Presidente", vicepresidente: "Vicepresidente",
  secretario: "Secretario", tesorero: "Tesorero", vocal: "Vocal",
};

export function hasRoleArea(sesion: Session | null | undefined): boolean {
  return !!sesion && (sesion.esAdmin || (!!sesion.cargo && ROLES_WITH_PANEL.includes(sesion.cargo)));
}

/**
 * Entradas extra según el rol: el área del cargo (admin o junta) y el panel de admin.
 * `formato` cambia el texto: "Área Presidente" (barra lateral) o "Mi área de Presidente" (menú).
 * Enlazan a GestionCargos directamente (/PanelCargos solo redirige allí).
 */
export function itemsForRole(sesion: Session | null | undefined, formato: "corto" | "largo"): MenuItem[] {
  if (!sesion || !hasRoleArea(sesion)) return [];
  const cargo = sesion.esAdmin ? NOMBRE_CARGO.presidente : NOMBRE_CARGO[sesion.cargo ?? ""];
  const etiqueta = cargo ? (formato === "corto" ? `Área ${cargo}` : `Mi área de ${cargo}`) : "Mi área";
  const elementos: MenuItem[] = [
    { pagina: "GestionCargos", etiqueta, icono: Briefcase, emoji: "💼", tipo: "cargo" },
  ];
  if (sesion.esAdmin) {
    elementos.push({ pagina: "Admin", etiqueta: "Panel Admin", icono: Shield, emoji: "🛡️", tipo: "admin" });
  }
  return elementos;
}

/** Agrupación visual de la barra lateral en escritorio. */
const SECCIONES_LATERAL: Array<{ titulo: string; paginas: ReadonlySet<string> }> = [
  { titulo: "Principal", paginas: new Set(["Inicio", "Calendario", "Notificaciones", "Chat", "Comunidad", "NotasPersonales"]) },
  { titulo: "Gestión", paginas: new Set(["Integrantes", "Almacen", "Organizacion", "Finanzas", "Tesoreria", "Cerveza", "Vehiculos", "Loteria", "Tickets", "Contabilidad", "DatosPena"]) },
  { titulo: "Cultura", paginas: new Set(["Desfile", "Memoria", "Actividades"]) },
  { titulo: "Utilidades", paginas: new Set(["Herramientas", "Seguridad", "Enlaces", "Ayuda", "Ajustes", "Perfil", "TourGuia"]) },
];

export interface MenuSection {
  titulo: string | null;
  elementos: MenuItem[];
}

/** Reparte los elementos en las secciones de la barra lateral; lo que no encaja va al final sin título. */
export function groupIntoSections(elementos: MenuItem[]): MenuSection[] {
  const secciones: MenuSection[] = SECCIONES_LATERAL
    .map(s => ({ titulo: s.titulo, elementos: elementos.filter(e => s.paginas.has(e.pagina)) }))
    .filter(s => s.elementos.length > 0);
  const resto = elementos.filter(e => !SECCIONES_LATERAL.some(s => s.paginas.has(e.pagina)));
  if (resto.length > 0) secciones.push({ titulo: null, elementos: resto });
  return secciones;
}

/** Página actual a partir de la ruta ("/Finanzas" → "Finanzas"). */
export function pageFromPath(pathname: string): string {
  return pathname.replace(/^\//, "").split("/")[0] ?? "";
}

// ── Barra inferior (móvil) ────────────────────────────────────────────────

export const BOTTOM_BAR_KEY = "pena_bottom_nav";
export const DEFAULT_BAR = ["Inicio", "Integrantes", "Almacen", "Comunidad", "Chat"];
export const MIN_BAR = 2;
export const MAX_BAR = 6;

export function readSavedBar(): string[] | null {
  try {
    const guardado = localStorage.getItem(BOTTOM_BAR_KEY);
    const claves: unknown = guardado ? JSON.parse(guardado) : null;
    return Array.isArray(claves) ? claves.filter((c): c is string => typeof c === "string") : null;
  } catch {
    return null;
  }
}

export function saveBar(claves: string[]) {
  writePreference(BOTTOM_BAR_KEY, JSON.stringify(claves));
  window.dispatchEvent(new Event("bottomNavUpdated"));
}

/**
 * Accesos de la barra inferior: los guardados que sigan activos; si quedan
 * menos de 2, los de por defecto; y si tampoco, las 5 primeras páginas.
 */
export function barItems(
  guardada: readonly string[] | null, desactivadas: readonly string[], etiquetas: Labels,
): MenuItem[] {
  const opciones = menuItems(desactivadas, etiquetas);
  const escoger = (claves: readonly string[]) =>
    claves.map(c => opciones.find(o => o.pagina === c)).filter((o): o is MenuItem => !!o);
  const guardados = escoger(guardada ?? []);
  if (guardados.length >= MIN_BAR) return guardados;
  const porDefecto = escoger(DEFAULT_BAR);
  return porDefecto.length >= MIN_BAR ? porDefecto : opciones.slice(0, 5);
}

