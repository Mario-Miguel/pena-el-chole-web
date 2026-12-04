# Arquitectura del frontend

Propuesta para ir sustituyendo el frontend heredado de Base44: JSX con estilos
escritos a mano, `useEffect` + `useState` para los datos y páginas de más de
1.000 líneas. Se migra por **funcionalidades** (las que ya tienen backend),
sin parar la app: el código nuevo y el viejo conviven hasta terminar.

## Objetivos

1. **Theme único**: los colores, radios, sombras y el modo oscuro salen de
   tokens, no de clases puestas a mano en cada página.
2. **Móvil primero**: cada página se diseña para 360 px y se amplía con `sm:`/`md:`/`lg:`.
3. **TypeScript estricto** en todo el código nuevo.
4. **Datos con React Query**: caché, estados de carga y error, y tiempo real
   sin código repetido.
5. **Páginas pequeñas**: cada funcionalidad en su carpeta, con componentes de
   menos de unas 300 líneas.

## Estructura

```
src/
├── api/
│   ├── client.js          # HTTP + SSE (no cambia el contrato; ver backend/API.md)
│   ├── client.d.ts        # tipos del cliente: EntidadBase, EntityClient, Sesion…
│   ├── entidades.ts       # definirEntidad<T>() → hooks de React Query + tiempo real
│   └── configuracion.ts   # AppConfig: entidad, tipo y useValorConfig(clave)
├── shared/                # código común sin lógica de negocio
│   ├── ui/                # kit de la app (ver «Componentes compartidos»)
│   ├── hooks/             # useMediaQuery/useEsMovil, useEventoVentana/useValorSincronizado
│   └── lib/               # formato (euros, fechas), permisos, avisos (toasts de error), nombres (iniciales)
├── components/ui/         # primitivas shadcn (Button, Input, Select, Tabs…) en TS
├── features/
│   └── <funcionalidad>/   # loteria, cerveza, finanzas, tickets…
│       ├── tipos.ts       # interfaces de las entidades (campos en español, como en la API)
│       ├── api.ts         # definirEntidad<…>() de sus entidades y hooks de consulta
│       ├── logica.ts      # cálculos puros (sin React), fáciles de probar
│       ├── components/    # piezas de la funcionalidad
│       └── <Nombre>Page.tsx
├── pages/<Nombre>.tsx     # solo `export { default } from "@/features/…/<Nombre>Page"`
└── (Layout.jsx, App.jsx, lib/…)  # se migran al final
```

**Reglas de dependencias:**
- `features/x` puede importar de `shared`, `api`, `components/ui` y `lib`.
- Una funcionalidad no importa los componentes de otra. Si necesita sus datos,
  importa solo `features/otra/api.ts` y `tipos.ts`. Es el caso de Contabilidad,
  que suma lotería, cerveza, cuotas, etc.
- `shared` no importa nada de `features`.
- **Entidades compartidas:** cada entidad se define con `definirEntidad` en un
  solo sitio y las demás la importan de ahí (mismo tipo y misma caché):
  - `AppConfig` → `@/api/configuracion` (`ConfiguracionesApp`, tipo
    `AppConfig`, `useValorConfig(clave)`). Ninguna funcionalidad la redefine.
  - `Integrante` y `SesionUsuario` → `@/features/integrantes/api` y
    `@/features/integrantes/tipos`. Nada de tipos `IntegranteX` mínimos por
    funcionalidad.
  - El resto, en la funcionalidad dueña (`LoteCerveza` en cerveza,
    `TalonarioLoteria` en lotería, `Proveedor` en tickets…). Finanzas las
    re-exporta en `features/finanzas/fuentes.ts`.
- El shell (`app/layout`) sigue las mismas reglas que una funcionalidad.
- `pages/` contiene solo re-exports. Así `App.jsx` y `pagePrefetch.js` no
  cambian: importan `./pages/Loteria` sin extensión.

## Datos: `definirEntidad`

```ts
// features/loteria/api.ts
export const Loterias = definirEntidad<Loteria>("Loteria");
export const Talonarios = definirEntidad<TalonarioLoteria>("TalonarioLoteria");

// en un componente
const { data: loterias = [], isLoading, isError, refetch } = Loterias.useLista({ sort: "-created_date" });
const actualizar = Talonarios.useActualizar();
await actualizar.mutateAsync({ id, cambios: { cantidad_vendida: 10 } });
```

- Las listas se suscriben solas al SSE de su entidad. Cuando llega un evento,
  se invalidan y se vuelven a pedir. No se escribe `subscribe` a mano.
- Las mutaciones invalidan las consultas de su entidad. No hace falta `onRefresh()`.
- Los cálculos derivados (totales, agrupaciones) van en `logica.ts` como
  funciones puras, y en el componente se usan con `useMemo`.
- Los tipos se escriben a partir de lo que leen y escriben los componentes
  actuales y de `backend/API.md`. Si `API.md` no aclara algo, se mira el DTO
  del backend (`backend/src/main/java/.../<paquete>/*Dto.java`).

## Componentes compartidos (`@/shared/ui`)

Todo se importa desde `@/shared/ui` (`src/shared/ui/index.ts`). Antes de crear
un componente en una funcionalidad, mira si ya está aquí; si una pieza se
repite en dos funcionalidades, súbela.

| Componente | Para qué |
|------------|----------|
| `Pagina` | Raíz de cada página: título, descripción y acciones. |
| `Seccion` | Tarjeta de contenido con título y acciones. |
| `SeccionPlegable` | Tarjeta con cabecera que pliega su contenido (`inicialAbierta`, `icono`). |
| `Estadistica`, `RejillaEstadisticas` | Cifras destacadas (2 columnas en móvil, 4 en escritorio). |
| `Insignia` | Etiqueta pequeña con tono (`exito`, `aviso`…). |
| `Cargando`, `EstadoVacio`, `ErrorCarga` | Estados de una consulta. |
| `DialogoAdaptable` | Formularios y detalles: modal en escritorio, hoja inferior en móvil. |
| `DialogoConfirmar` | Confirmación antes de una acción (`variante` `"destructiva"` o `"normal"`). |
| `Contador` | Selector − n + (`tamano` `"normal"` o `"grande"`). |
| `Segmentado` | Botones de opción excluyente. |
| `Campo`, `FilaCampos` | Etiqueta + control de formulario. |
| `TablaAdaptable` | Tabla en escritorio, tarjetas en móvil. |
| `BarraProgreso` | Barra de progreso (`pct`, `tono`, `alto`). |
| `AvatarIntegrante` | Foto del integrante o sus iniciales (`tamano` `sm`/`md`/`lg`). |

Helpers que acompañan:
- `@/shared/lib/avisos`: `avisarError(e, "No se pudo …")` (título + detalle
  del error) y `avisarFallo(e, "…")` (solo el mensaje del error, o el texto
  por defecto); `mensajeError(e, porDefecto)` para tener el texto.
- `@/shared/hooks/useEventoVentana`: `useEventoVentana(eventos, fn)` y
  `useValorSincronizado(leer, eventos)` para valores de `localStorage` que se
  anuncian con eventos de `window`.

`src/components/ConfirmDialog.jsx` queda solo como adaptador de la API vieja
para el código JSX que aún no se ha migrado.

## Theme

Los tokens están en `src/index.css` (`:root` y `.dark`) y se exponen en
`tailwind.config.js`. El color primario y el secundario configurados en
Ajustes se convierten a `--marca-h/s/l` y `--dorado-h/s/l` en `lib/appConfig.js`.
Por eso todo lo que use los tokens cambia de color y de modo claro/oscuro solo.

| En lugar de…                         | usa                                   |
|--------------------------------------|---------------------------------------|
| `bg-[#630027]`, `bg-[var(--app-primary)]` | `bg-primary` / `text-primary-foreground` |
| `text-[#630027]`                     | `text-marca` (se aclara en oscuro)    |
| `bg-[#630027]/10`                    | `bg-primary/10`                       |
| `bg-white`                           | `bg-card`                             |
| `bg-gray-50`, `bg-gray-100`          | `bg-muted`                            |
| `text-gray-800/900`                  | `text-foreground`                     |
| `text-gray-400/500/600`              | `text-muted-foreground`               |
| `border-gray-100/200`                | `border-border`                       |
| `text-green-600`, `bg-green-50`      | `text-exito`, `bg-exito/10`           |
| `text-amber-600`, `bg-amber-50`      | `text-aviso`, `bg-aviso/10`           |
| `text-red-500`, `bg-red-50`          | `text-destructive`, `bg-destructive/10` |
| `text-blue-600`, `bg-blue-50`        | `text-info`, `bg-info/10`             |
| `dark:…`                             | nada: los tokens ya cambian           |
| `toFixed(2) + "€"`                   | `euros(n)` de `@/shared/lib/formato`  |

Los parches `.dark .bg-white {…}` de `index.css` se quedan mientras quede
código viejo. Se borrarán cuando ya nadie use esas clases.

## Móvil

- **Corte principal: `md` (768 px).** Es el mismo que usa `Layout` para
  cambiar la barra lateral por la barra inferior. Para estilos se usan clases
  responsive. `useEsMovil()` solo se usa para cambiar de componente.
- **Formularios y detalles:** `DialogoAdaptable` (modal en escritorio, hoja
  inferior en móvil). No se abren formularios en línea que empujan el contenido.
- **Tablas:** `TablaAdaptable` (tabla en escritorio, tarjetas en móvil). Nada
  de scroll horizontal.
- **Cifras:** `RejillaEstadisticas` (2 columnas en móvil, 4 en escritorio).
- **Zonas táctiles de 32–40 px como mínimo.** Las acciones de cada fila van
  en botones visibles o en un menú `⋯`, nunca solo al pasar el ratón.
- **Cabecera:** `Pagina` pone las acciones bajo el título y a todo el ancho en móvil.
- Los inputs ya tienen 16 px (evita el zoom de iOS). `<main>` deja hueco a la
  barra inferior y a las burbujas con `.relleno-inferior-app`. Para elementos
  fijos abajo hay `pb-safe` y `.capa-flotante-segura` (en `index.css`).

## Permisos

`usePermisos()` (`@/shared/lib/permisos`) devuelve `esAdmin`, `esJunta`,
`esPresidencia` y `tieneCargo([...])`. Sustituye las listas `CARGOS_EDIT`,
`CARGOS_PERMITIDOS`… que se repiten en cada página. Los usuarios `soloLectura`
nunca tienen permisos de edición. El backend sigue siendo quien decide: la UI
solo oculta lo que no se puede hacer.

## Convenciones

- Español en identificadores, textos y comentarios (como el resto del frontend).
- Componentes en PascalCase, un componente exportado por archivo, `function` con nombre.
- Props tipadas con `interface`. Nada de `any` salvo en el límite con código JS viejo.
- Nada de `window.confirm`/`alert`: `DialogoConfirmar` y `toast` (sonner),
  con los helpers de `@/shared/lib/avisos` para los errores.
- `registrarLog` y `lib/notificaciones` se siguen usando igual.

## Plan de migración

1. **Base** (hecho): TypeScript, tokens del theme, `api/entidades.ts`,
   `shared/ui` y `shared/lib`; shadcn pasado a TS.
2. **Funcionalidades con backend**, una carpeta por funcionalidad, en paralelo:
   lotería, cerveza, finanzas (cuotas, libro de caja, presupuesto,
   contabilidad, tesorería), tickets y proveedores, integrantes, almacén y
   compras, organización y calendario, secretaría, comunidad, desfile,
   vehículos, enlaces, notas, galería, chat, notificaciones y logros.
3. **Shell**: `Layout`, `Sidebar`, `BottomNav`, cabecera y `Inicio`, con los
   mismos tokens. Después `App.jsx` → `app/` (router y providers en TS).
4. **Limpieza**: borrar las páginas que ya son solo redirecciones, los
   parches `.dark` de `index.css`, `theme/tokens.js`, `pages.config.js` y los
   componentes viejos sin uso.

Comprobación de cada paso: `pnpm run typecheck` y `pnpm run build`.
