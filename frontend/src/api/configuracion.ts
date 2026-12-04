// AppConfig: ajustes de la app guardados como filas clave/valor
// (`/api/entities/AppConfig`). Es la ÚNICA definición de la entidad: todas las
// funcionalidades y el shell la importan de aquí, así comparten caché y tipo.
//
//   import { ConfiguracionesApp, useValorConfig } from "@/api/configuracion";
//   const { valor } = useValorConfig("cerveza_precio");

import type { EntidadBase } from "@/api/client";
import { definirEntidad } from "@/api/entidades";

/** Fila clave/valor de AppConfig. `valor` es texto (a veces JSON). */
export interface AppConfig extends EntidadBase {
  clave: string;
  valor: string;
}

export const ConfiguracionesApp = definirEntidad<AppConfig>("AppConfig");

/** Valor de una clave de AppConfig (o undefined mientras carga / si no está). */
export function useValorConfig(clave: string) {
  const consulta = ConfiguracionesApp.useLista({ filtro: { clave } });
  return { ...consulta, valor: consulta.data?.[0]?.valor };
}
