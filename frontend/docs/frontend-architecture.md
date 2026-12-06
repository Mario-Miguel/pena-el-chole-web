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
│   ├── client.d.ts        # tipos del cliente: EntityBase, EntityClient, Session…
│   ├── entities.ts        # defineEntity<T>() → hooks de React Query + tiempo real
│   └── config.ts          # AppConfig: entidad, tipo y useConfigValue(clave)
├── shared/                # código común sin lógica de negocio
│   ├── ui/                # kit de la app (ver «Componentes compartidos»)
│   ├── hooks/             # useMediaQuery/useIsMobileScreen, useWindowEvent/useSyncedValue
│   └── lib/               # format (euros, fechas), permissions, toasts (errores), names (iniciales)
├── components/ui/         # primitivas shadcn (Button, Input, Select, Tabs…) en TS
├── styles/                # CSS de la app: tokens y clases (.btn, .card…); ver style-guide.md
├── features/
│   └── <feature>/         # lottery, beer, finance, members, tickets…
│       ├── types.ts       # interfaces de las entidades (campos en español, como en la API)
│       ├── api.ts         # defineEntity<…>() de sus entidades y hooks de consulta
│       ├── logic.ts       # cálculos puros (sin React), fáciles de probar
│       ├── components/    # piezas de la funcionalidad
│       └── <Name>Page.tsx
├── pages/<Name>.tsx       # solo `export { default } from "@/features/…/<Name>Page"`
└── (Layout.jsx, App.jsx, lib/…)  # se migran al final
```

**Reglas de dependencias:**
- `features/x` puede importar de `shared`, `api`, `components/ui` y `lib`.
- Una funcionalidad no importa los componentes de otra. Si necesita sus datos,
  importa solo `features/<otra>/api.ts` y `types.ts`. Es el caso de Contabilidad,
  que suma lotería, cerveza, cuotas, etc.
- `shared` no importa nada de `features`.
- **Entidades compartidas:** cada entidad se define con `defineEntity` en un
  solo sitio y las demás la importan de ahí (mismo tipo y misma caché):
  - `AppConfig` → `@/api/config` (`AppConfigs`, tipo
    `AppConfig`, `useConfigValue(clave)`). Ninguna funcionalidad la redefine.
  - `Member` y `UserSession` → `@/features/members/api` y
    `@/features/members/types`. Nada de tipos `MemberX` mínimos por
    funcionalidad.
  - El resto, en la funcionalidad dueña (`BeerBatch` en cerveza,
    `TicketBook` en lotería, `Supplier` en tickets…). Finanzas las
    re-exporta en `features/finance/sources.ts`.
- El shell (`app/layout`) sigue las mismas reglas que una funcionalidad.
- `pages/` contiene solo re-exports. Las rutas siguen en español (`/Loteria`),
  pero el archivo va en inglés: `App.jsx` y `pagePrefetch.js` importan
  `./pages/Lottery` para la ruta `/Loteria`.

## Datos: `defineEntity`

```ts
// features/lottery/api.ts
export const Lotteries = defineEntity<Lottery>("Loteria");
export const TicketBooks = defineEntity<TicketBook>("TalonarioLoteria");

// en un componente
const { data: loterias = [], isLoading, isError, refetch } = Lotteries.useList({ sort: "-created_date" });
const actualizar = TicketBooks.useUpdate();
await actualizar.mutateAsync({ id, changes: { cantidad_vendida: 10 } });
```

- Las listas se suscriben solas al SSE de su entidad. Cuando llega un evento,
  se invalidan y se vuelven a pedir. No se escribe `subscribe` a mano.
- Las mutaciones invalidan las consultas de su entidad. No hace falta `onRefresh()`.
- Los cálculos derivados (totales, agrupaciones) van en `logic.ts` como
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
| `Page` | Raíz de cada página: título, descripción y acciones. |
| `Section` | Tarjeta de contenido con título y acciones. |
| `CollapsibleSection` | Tarjeta con cabecera que pliega su contenido (`defaultOpen`, `icon`). |
| `Stat`, `StatGrid` | Cifras destacadas (2 columnas en móvil, 4 en escritorio). |
| `StatusBadge` | Etiqueta pequeña con tono (`success`, `warning`…). |
| `Loading`, `EmptyState`, `LoadError` | Estados de una consulta. |
| `ResponsiveDialog` | Formularios y detalles: modal en escritorio, hoja inferior en móvil. |
| `ConfirmDialog` | Confirmación antes de una acción (`variant` `"destructive"` o `"default"`). |
| `Stepper` | Selector − n + (`size` `"normal"` o `"large"`). |
| `SegmentedControl` | Botones de opción excluyente. |
| `Selector` | Desplegable del tema; se usa como un `<select>` (hijos `<option>`, `onChange` con `e.target.value`). No uses `<select>` nativo. |
| `Field`, `FieldRow` | Etiqueta + control de formulario. |
| `ResponsiveTable` | Tabla en escritorio, tarjetas en móvil. |
| `ProgressBar` | Barra de progreso (`pct`, `tone`, `height`). |
| `MemberAvatar` | Foto del integrante o sus iniciales (`size` `sm`/`md`/`lg`). |

Helpers que acompañan:
- `@/shared/lib/toasts`: `notifyError(e, "No se pudo …")` (título + detalle
  del error) y `notifyFailure(e, "…")` (solo el mensaje del error, o el texto
  por defecto); `errorMessage(e, porDefecto)` para tener el texto.
- `@/shared/hooks/useWindowEvent`: `useWindowEvent(eventos, fn)` y
  `useSyncedValue(leer, eventos)` para valores de `localStorage` que se
  anuncian con eventos de `window`.

`src/components/ConfirmDialog.jsx` queda solo como adaptador de la API vieja
para el código JSX que aún no se ha migrado.

## Theme y estilos

**La guía de estilo es [`docs/style-guide.md`](style-guide.md)** (y la página
viva `/GuiaEstilo`): el aspecto sale de las clases de `src/styles/`
(`.btn`, `.card`, `.hint`, `.control`…) o de `@/shared/ui`; en los
componentes, las utilidades de Tailwind solo colocan (flex, gap, márgenes,
anchos).

Los tokens están en `src/styles/tokens.css` (`:root` y `.dark`) y se exponen en
`tailwind.config.js`. El color primario y el secundario configurados en
Ajustes se convierten a `--brand-h/s/l` y `--gold-h/s/l` en `lib/appConfig.js`.
Por eso todo lo que use los tokens cambia de color y de modo claro/oscuro solo.

| En lugar de…                         | usa                                   |
|--------------------------------------|---------------------------------------|
| `bg-[#630027]`, `bg-[var(--app-primary)]` | `bg-primary` / `text-primary-foreground` |
| `text-[#630027]`                     | `text-brand` (se aclara en oscuro)    |
| `bg-[#630027]/10`                    | `bg-primary/10`                       |
| `bg-white`                           | `bg-card`                             |
| `bg-gray-50`, `bg-gray-100`          | `bg-muted`                            |
| `text-gray-800/900`                  | `text-foreground`                     |
| `text-gray-400/500/600`              | `text-muted-foreground`               |
| `border-gray-100/200`                | `border-border`                       |
| `text-green-600`, `bg-green-50`      | `text-success`, `bg-success/10`           |
| `text-amber-600`, `bg-amber-50`      | `text-warning`, `bg-warning/10`           |
| `text-red-500`, `bg-red-50`          | `text-destructive`, `bg-destructive/10` |
| `text-blue-600`, `bg-blue-50`        | `text-info`, `bg-info/10`             |
| `dark:…`                             | nada: los tokens ya cambian           |
| `toFixed(2) + "€"`                   | `euros(n)` de `@/shared/lib/format`  |

Los parches `.dark .bg-white {…}` de `src/styles/legacy-dark.css` se quedan mientras quede
código viejo. Se borrarán cuando ya nadie use esas clases.

## Móvil

- **Corte principal: `md` (768 px).** Es el mismo que usa `Layout` para
  cambiar la barra lateral por la barra inferior. Para estilos se usan clases
  responsive. `useIsMobileScreen()` solo se usa para cambiar de componente.
- **Formularios y detalles:** `ResponsiveDialog` (modal en escritorio, hoja
  inferior en móvil). No se abren formularios en línea que empujan el contenido.
- **Tablas:** `ResponsiveTable` (tabla en escritorio, tarjetas en móvil). Nada
  de scroll horizontal.
- **Cifras:** `StatGrid` (2 columnas en móvil, 4 en escritorio).
- **Zonas táctiles de 32–40 px como mínimo.** Las acciones de cada fila van
  en botones visibles o en un menú `⋯`, nunca solo al pasar el ratón.
- **Cabecera:** `Page` pone las acciones bajo el título y a todo el ancho en móvil.
- Los inputs ya tienen 16 px (evita el zoom de iOS). `<main>` deja hueco a la
  barra inferior y a las burbujas con `.app-bottom-padding`. Para elementos
  fijos abajo hay `pb-safe` y `.safe-floating-layer` (en `src/styles/utilities.css`).

## Permisos

`usePermissions()` (`@/shared/lib/permissions`) devuelve `esAdmin`, `esJunta`,
`esPresidencia` y `hasRole([...])`. Sustituye las listas `CARGOS_EDIT`,
`CARGOS_PERMITIDOS`… que se repiten en cada página. Los usuarios `soloLectura`
nunca tienen permisos de edición. El backend sigue siendo quien decide: la UI
solo oculta lo que no se puede hacer.

## Convenciones

- **Nombres en inglés**: carpetas, archivos, componentes, hooks, tipos,
  funciones y constantes exportadas, props de los componentes compartidos y
  clases CSS (`MemberProfile`, `useMonthlyFee`, `features/lottery/logic.ts`,
  `.btn-primary`).
- **En español**: textos de la UI, comentarios y variables locales; y siempre
  lo que viene del contrato con el backend (nombres de entidad como
  `"Integrante"`, campos como `nombre` o `cantidad_vendida`, claves de
  `AppConfig`) y las rutas y claves de página (`/Finanzas`,
  `createPageUrl("Finanzas")`, `ALL_PAGES`).
- Componentes en PascalCase, un componente exportado por archivo, `function` con nombre.
- Props tipadas con `interface`. Nada de `any` salvo en el límite con código JS viejo.
- Nada de `window.confirm`/`alert`: `ConfirmDialog` y `toast` (sonner),
  con los helpers de `@/shared/lib/toasts` para los errores.
- `logAction` (`lib/auditLog`) y `lib/notifications` se siguen usando igual.

## Plan de migración

1. **Base** (hecho): TypeScript, tokens del theme, `api/entities.ts`,
   `shared/ui` y `shared/lib`; shadcn pasado a TS.
2. **Funcionalidades con backend**, una carpeta por funcionalidad, en paralelo:
   lotería, cerveza, finanzas (cuotas, libro de caja, presupuesto,
   contabilidad, tesorería), tickets y proveedores, integrantes, almacén y
   compras, organización y calendario, secretaría, comunidad, desfile,
   vehículos, enlaces, notas, galería, chat, notificaciones y logros.
3. **Shell**: `Layout`, `Sidebar`, `BottomNav`, cabecera y `Home`, con los
   mismos tokens. Después `App.jsx` → `app/` (router y providers en TS).
4. **Limpieza**: borrar las páginas que ya son solo redirecciones, los
   parches de `src/styles/legacy-dark.css`, `theme/tokens.js`, `pages.config.js` y los
   componentes viejos sin uso.

Comprobación de cada paso: `pnpm run typecheck` y `pnpm run build`.
