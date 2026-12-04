// Cálculos puros del shell (sin React).

import { ALL_PAGES } from "@/lib/menuConfig";
import type { Integrante } from "@/features/integrantes/tipos";
import type { DocumentoBusqueda } from "./tipos";

// ── Hueco inferior del contenido ──────────────────────────────────────────
// Las burbujas (ChatBubble, NotasBubble) se colocan solas: 80px sobre el borde
// si la barra de accesos está activa y 24px si no; miden 44px y, con las dos
// activas, la de notas va 56px más arriba. La barra inferior mide 64px.

const ALTO_BARRA = 64;
const ALTO_BURBUJA = 44;
const SEPARACION_BURBUJAS = 56;
const MARGEN = 16;

export interface EntradaRelleno {
  /** Barra inferior horizontal visible (solo en móvil vertical). */
  barraInferior: boolean;
  /** Valor de `pena_bottom_nav_hidden` que usan las burbujas para colocarse. */
  accesosVisibles: boolean;
  burbujaChat: boolean;
  burbujaNotas: boolean;
}

/** Relleno inferior (px, sin contar el safe-area) para que nada tape el final del contenido. */
export function rellenoInferior(e: EntradaRelleno): { movil: number; escritorio: number } {
  const burbujas = e.burbujaChat || e.burbujaNotas;
  let topeBurbujas = 0;
  if (burbujas) {
    const base = e.accesosVisibles ? 80 : 24;
    topeBurbujas = base + ALTO_BURBUJA + (e.burbujaChat && e.burbujaNotas ? SEPARACION_BURBUJAS : 0);
  }
  const movil = Math.max(e.barraInferior ? ALTO_BARRA : 0, topeBurbujas);
  return {
    movil: movil > 0 ? movil + MARGEN : 0,
    escritorio: topeBurbujas > 0 ? topeBurbujas + MARGEN : 0,
  };
}

// ── Búsqueda global ───────────────────────────────────────────────────────

export interface Apartado {
  etiqueta: string;
  emoji: string;
  pagina: string;
  etiquetaPagina: string;
}

/** Secciones que viven dentro de páginas contenedor. */
const APARTADOS: Apartado[] = [
  { etiqueta: "Votaciones", emoji: "🗳️", pagina: "Comunidad", etiquetaPagina: "Comunidad" },
  { etiqueta: "Sugerencias", emoji: "💡", pagina: "Comunidad", etiquetaPagina: "Comunidad" },
  { etiqueta: "Libro de Caja", emoji: "📒", pagina: "Finanzas", etiquetaPagina: "Finanzas" },
  { etiqueta: "Cuotas", emoji: "💳", pagina: "Finanzas", etiquetaPagina: "Finanzas" },
  { etiqueta: "Presupuesto", emoji: "📊", pagina: "Finanzas", etiquetaPagina: "Finanzas" },
  { etiqueta: "Tareas", emoji: "✅", pagina: "Organizacion", etiquetaPagina: "Organización" },
  { etiqueta: "Grupos de trabajo", emoji: "👷", pagina: "Organizacion", etiquetaPagina: "Organización" },
  { etiqueta: "Plazos", emoji: "📅", pagina: "Organizacion", etiquetaPagina: "Organización" },
  { etiqueta: "Actas de reunión", emoji: "📋", pagina: "Secretaria", etiquetaPagina: "Secretaría" },
  { etiqueta: "Documentación", emoji: "🗂️", pagina: "Secretaria", etiquetaPagina: "Secretaría" },
  { etiqueta: "Obra", emoji: "🎪", pagina: "Desfile", etiquetaPagina: "Desfile" },
  { etiqueta: "Concurso", emoji: "🏆", pagina: "Desfile", etiquetaPagina: "Desfile" },
  { etiqueta: "Resultados", emoji: "🥇", pagina: "Desfile", etiquetaPagina: "Desfile" },
  { etiqueta: "Notas personales", emoji: "📝", pagina: "Perfil", etiquetaPagina: "Mi perfil" },
];

export interface SeccionEncontrada {
  pagina: string;
  etiqueta: string;
  emoji: string;
}

export interface ResultadosBusqueda {
  apartados: Apartado[];
  secciones: SeccionEncontrada[];
  integrantes: Integrante[];
  documentos: DocumentoBusqueda[];
}

const contiene = (texto: string | null | undefined, q: string) => !!texto && texto.toLowerCase().includes(q);

/** Secciones con 1 letra; apartados, integrantes y documentos con 2. */
export function buscar(
  consulta: string, integrantes: Integrante[], documentos: DocumentoBusqueda[],
): ResultadosBusqueda {
  const q = consulta.trim().toLowerCase();
  const largo = q.length >= 2;
  return {
    apartados: largo ? APARTADOS.filter(a => contiene(a.etiqueta, q)).slice(0, 4) : [],
    secciones: q.length >= 1
      ? ALL_PAGES.filter(p => contiene(p.label, q) || contiene(p.page, q)).slice(0, 5)
        .map(p => ({ pagina: p.page, etiqueta: p.label, emoji: p.emoji }))
      : [],
    integrantes: largo ? integrantes.filter(i => contiene(i.nombre, q)).slice(0, 4) : [],
    documentos: largo
      ? documentos.filter(d => contiene(d.nombre, q) || contiene(d.descripcion, q)).slice(0, 4)
      : [],
  };
}

export function hayResultados(r: ResultadosBusqueda): boolean {
  return r.apartados.length + r.secciones.length + r.integrantes.length + r.documentos.length > 0;
}

/** Parte un texto en [antes, coincidencia, después] para resaltar la búsqueda. */
export function partirCoincidencia(texto: string, consulta: string): [string, string, string] | null {
  const q = consulta.trim();
  if (!q) return null;
  const i = texto.toLowerCase().indexOf(q.toLowerCase());
  if (i === -1) return null;
  return [texto.slice(0, i), texto.slice(i, i + q.length), texto.slice(i + q.length)];
}
