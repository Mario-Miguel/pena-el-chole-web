// Avisos de error con toast (sonner), iguales en toda la app.

import { toast } from "sonner";

/** Mensaje de un error (`Error.message`) o `porDefecto` si no trae ninguno. */
export function errorMessage(error: unknown, porDefecto: string): string {
  return error instanceof Error && error.message ? error.message : porDefecto;
}

/** Toast con un título fijo y, debajo, el mensaje del error si lo hay. */
export function notifyError(error: unknown, texto = "No se pudo guardar"): void {
  const detalle = error instanceof Error && error.message ? error.message : undefined;
  toast.error(texto, detalle ? { description: detalle } : undefined);
}

/** Toast solo con el mensaje del error, o `porDefecto` si no trae ninguno. */
export function notifyFailure(error: unknown, porDefecto = "No se pudo guardar"): void {
  toast.error(errorMessage(error, porDefecto));
}
