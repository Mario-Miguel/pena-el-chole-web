// Tipos de la lotería. Los campos son los del contrato JSON (backend/API.md,
// "Special rules for lotteries" y "lottery books").

import type { EntidadBase } from "@/api/client";

export type EstadoLoteria = "activa" | "cerrada";

export interface Loteria extends EntidadBase {
  nombre: string;
  descripcion?: string | null;
  estado: EstadoLoteria;
  /** Día ("2026-12-20"). */
  fecha_limite?: string | null;
  /** Texto: conserva los ceros a la izquierda. */
  numero_que_se_juega?: string | null;
  /** Parte de cada papeleta que se juega (premio). */
  precio_carroza: number;
  /** Precio total de cada papeleta. */
  precio_participacion: number;
  /** Papeletas que ha comprado la peña (límite para asignar). 0 = sin límite. */
  total_papeletas: number;
  imagen_papeleta_url?: string | null;
}

/** Campos que se editan en el formulario de lotería. */
export interface DatosLoteria {
  nombre: string;
  descripcion: string;
  estado: EstadoLoteria;
  fecha_limite: string;
  numero_que_se_juega: string;
  precio_carroza: number;
  precio_participacion: number;
  total_papeletas: number;
  imagen_papeleta_url: string;
}

/**
 * Números de papeleta: el backend los devuelve como texto (ceros a la
 * izquierda) y acepta números al escribir.
 */
export type NumeroPapeleta = string | number;

export interface TalonarioLoteria extends EntidadBase {
  loteria_id: string;
  /** null en los externos (o si se borró el integrante). */
  integrante_id?: string | null;
  /** Nombre del socio, o del titular si es externo. */
  integrante_nombre?: string | null;
  numeros_inicio: NumeroPapeleta;
  numeros_fin: NumeroPapeleta;
  cantidad_asignada: number;
  cantidad_vendida: number;
  cantidad_devuelta?: number;
  entregado?: boolean;
  devuelto?: boolean;
  /** Talonario de alguien de fuera de la peña (comercio, etc.). */
  externo?: boolean;
  contacto?: string | null;
}

/** Copia del talonario en el momento de entregarlo (historial). */
export interface EntregaTalonario extends EntidadBase {
  loteria_id?: string | null;
  loteria_nombre?: string | null;
  talonario_id?: string | null;
  integrante_id?: string | null;
  integrante_nombre?: string | null;
  numeros_inicio?: NumeroPapeleta | null;
  numeros_fin?: NumeroPapeleta | null;
  cantidad_asignada?: number | null;
  cantidad_vendida?: number | null;
  fecha_entrega: string;
  notas?: string | null;
}

export interface Notificacion extends EntidadBase {
  titulo: string;
  mensaje: string;
  tipo: string;
}

/** Talonarios de un mismo titular (socio o externo) en una lotería. */
export interface GrupoTitular {
  clave: string;
  nombre: string;
  talonarios: TalonarioLoteria[];
}

export type OrdenGrupos = "nombre" | "vendidas" | "talonarios" | "pendientes";
