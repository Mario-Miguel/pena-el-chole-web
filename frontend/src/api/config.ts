// AppConfig: ajustes de la app guardados como filas clave/valor
// (`/api/entities/AppConfig`). Es la ÚNICA definición de la entidad: todas las
// funcionalidades y el shell la importan de aquí, así comparten caché y tipo.
//
//   import { AppConfigs, useConfigValue } from "@/api/config";
//   const { valor } = useConfigValue("cerveza_precio");

import type { EntityBase } from "@/api/client";
import { defineEntity } from "@/api/entities";

/** Fila clave/valor de AppConfig. `valor` es texto (a veces JSON). */
export interface AppConfig extends EntityBase {
  clave: string;
  valor: string;
}

export const AppConfigs = defineEntity<AppConfig>("AppConfig");

/** Valor de una clave de AppConfig (o undefined mientras carga / si no está). */
export function useConfigValue(clave: string) {
  const consulta = AppConfigs.useList({ filter: { clave } });
  return { ...consulta, valor: consulta.data?.[0]?.valor };
}
