# Guía de estilo

Cómo se ve la app y cómo se escriben los estilos. La versión viva, con todos
los ejemplos renderizados, está en la página **`/GuiaEstilo`** (Admin →
Herramientas → «Guía de estilo»).

## Principio

> **El aspecto se define en `src/styles/`; los componentes solo lo usan.**

- **Aspecto** (color, tipografía, bordes, radios, sombras, estados hover/focus):
  clases de `src/styles/*.css` (`.btn`, `.card`, `.hint`…) o
  componentes de `@/shared/ui` (`<Page>`, `<Section>`, `<Field>`…), que a su
  vez usan esas clases.
- **Colocación** (flex, grid, `gap-*`, márgenes, anchos, `sm:`/`md:`):
  utilidades de Tailwind en el propio componente.
- Una utilidad de Tailwind en `className` **gana** a una clase de
  `src/styles` (estas están en `@layer components`), así que se puede ajustar
  un caso puntual (`className="btn btn-primary w-full"`) sin `!important`.

```jsx
// ✅ bien
<div className="card p-4 space-y-2">
  <p className="card-title">Cena de hermandad</p>
  <p className="hint">12 de marzo · 30 personas</p>
  <button className="btn btn-primary btn-sm">Apuntarme</button>
</div>

// ❌ mal: aspecto escrito a mano, colores fijos
<div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
  <p className="text-base font-bold text-[#1A1A1A]">Cena de hermandad</p>
  <p className="text-xs text-gray-400">12 de marzo</p>
  <button className="bg-[#630027] text-white rounded-xl px-3 py-1.5 text-xs">Apuntarme</button>
</div>
```

## Archivos

`src/index.css` solo importa, en este orden:

| Archivo | Contenido |
| --- | --- |
| `styles/tokens.css` | Variables del tema (claro y `.dark`). **Única fuente de colores.** |
| `styles/base.css` | Estilos de elementos HTML sin clase. |
| `styles/layout.css` | `.page`, `.page-header`, `.page-subtitle`. |
| `styles/typography.css` | Títulos y textos. |
| `styles/buttons.css` | Botones, enlaces, acciones de icono, zona táctil. |
| `styles/forms.css` | Campos, etiquetas, controles. |
| `styles/surfaces.css` | Tarjetas, paneles, caja de icono, cargador. |
| `styles/badges.css` | Tonos, insignias, chips, segmentado. |
| `styles/utilities.css` | Safe areas, huecos del shell, tour guiado. |
| `styles/legacy-dark.css` | Parches de modo oscuro para el código sin migrar. **No añadir nada**; se borrará. |

Cada archivo empieza con un comentario que lista sus clases.

## Colores

Solo tokens. Nunca hex (`#630027`), escala de grises (`gray-*`) ni `dark:`.
Así el color configurado en Ajustes y el modo oscuro funcionan solos.

| Token | Uso |
| --- | --- |
| `background` | Fondo de la app |
| `card` / `card-foreground` | Tarjetas y diálogos |
| `foreground` | Texto principal (`/80`, `/70` para atenuarlo) |
| `muted` / `muted-foreground` | Recuadros grises / texto secundario |
| `primary` / `primary-foreground` | Fondo de marca (botón principal, activo) y su texto |
| `brand` | Texto e iconos de marca (`text-brand`; en oscuro se aclara) |
| `gold` | Color secundario configurable |
| `success`, `warning`, `destructive`, `info` | Estados: pagado, pendiente, borrar/deuda, información |
| `border`, `input`, `ring` | Bordes, borde de controles, foco |

Fondo de marca → `bg-primary`; texto de marca → `text-brand` (no `text-primary`).

## Tipografía

| Clase | Uso |
| --- | --- |
| `.page-title` | h1 de la página (lo pone `<Page>`) |
| `.section-title` | Cabecera de sección en mayúsculas (lo pone `<Section>`) |
| `.card-title` | Nombre de un elemento en una tarjeta |
| `.headline` | Cifra o titular grande en marca (tamaño con `text-*`) |
| `.body-text` | Párrafo |
| `.muted-text` | Descripciones, listas vacías |
| `.hint` | Fechas, contadores, notas |
| `.numeric` | Importes y totales (negrita, dígitos tabulares) |

## Botones y enlaces

`.btn` + variante + tamaño opcional. `<Button>` de `@/components/ui/button`
genera exactamente estas clases, así que da igual usar uno u otro.

| Variante | `<Button variant>` | Uso |
| --- | --- | --- |
| `.btn-primary` | (por defecto) | Acción principal; una por pantalla o grupo |
| `.btn-outline` | `outline` | Acciones secundarias, «Cancelar» |
| `.btn-secondary` | `secondary` | Secundaria con relleno gris |
| `.btn-soft` | — | Secundaria con tinte de marca |
| `.btn-ghost` | `ghost` | Acciones en barras y cabeceras |
| `.btn-success` | — | Confirmar un pago o completar |
| `.btn-danger` | `destructive` | Borrar (en el diálogo de confirmación) |
| `.btn-danger-soft` | — | Quitar algo sin tanto peso |

Tamaños: normal (40 px), `.btn-sm` (36 px), `.btn-lg` (44 px),
`.btn-icon` (40×40), `.btn-icon-sm` (36×36), `.btn-block` (ancho completo).

- `.link`: enlace de texto en marca, subrayado; `.link-subtle` lo pone gris.
- `.action`: icono discreto de 36×36 (editar, archivar…); `.action-danger`
  para borrar.
- `.touch-target`: amplía 8 px el área pulsable de algo pequeño (puntos,
  interruptores) sin cambiar su aspecto.

**Mínimo táctil: 36 px.** Nada pulsable más pequeño; si visualmente debe ser
pequeño, `.touch-target`.

## Formularios

Usa `<Field label help error>` con `<Input>`, `<Textarea>` o
`<Selector>` (nunca `<select>` nativo). Sus clases, para casos sueltos:
`.field`, `.label`, `.label-caps`, `.field-hint`, `.field-error`,
`.control` (input/textarea/desplegable de 40 px).

Opciones excluyentes → `<SegmentedControl>`; cantidades → `<Stepper>`.

## Superficies

| Clase | Uso |
| --- | --- |
| `.card` | Bloque de contenido (`<Section>` es una tarjeta con título) |
| `.card-interactive` | Añadir a una tarjeta pulsable entera |
| `.panel` | Recuadro gris dentro de una tarjeta |
| `.icon-box` | Cuadrado de 40 px con icono de marca (admite `.tone-*`) |
| `.divider` | Línea horizontal |
| `.spinner` | Spinner (o `<Loading>`); `.screen-loader` lo centra |

## Tonos, insignias y chips

- `.tone-neutral | marca | exito | aviso | peligro | info`: fondo tenue +
  texto del color. Para insignias, avisos y cajas de icono.
- `.badge` + tono → `<StatusBadge tone>`.
- `.chip`: filtro o carpeta; activo con `aria-pressed="true"` o `.chip-active`.

## Radios, sombras y espaciado

- Radios: `rounded-2xl` tarjetas, `rounded-xl` botones/paneles,
  `rounded-lg` controles e iconos pequeños, `rounded-full` insignias y chips.
  Ya vienen en las clases; no hace falta ponerlos.
- Sombras: solo `shadow-sm` (en las clases). Los diálogos y menús traen la suya.
- Espaciado: separación entre bloques de página `space-y-4 md:space-y-6`
  (`<Page>`); dentro de tarjetas `p-4` y `space-y-2`/`space-y-3`.

## Añadir un estilo nuevo

1. ¿Lo cubre una clase existente o un componente de `@/shared/ui`? Úsalo.
2. ¿Es un ajuste de colocación? Utilidades de Tailwind en el componente.
3. ¿Es un aspecto que se va a repetir (≥ 3 veces)? Añade la clase al archivo
   de `src/styles/` que toque, documéntala en su comentario de cabecera, aquí
   y con un ejemplo en `StyleGuidePage.tsx`.
4. ¿Un color nuevo? Token en `tokens.css` (claro y oscuro) y en
   `tailwind.config.js`.

## Código heredado

Las páginas aún no migradas ya usan tokens de color y las clases más comunes,
pero conservan utilidades sueltas (paddings, tamaños). Al tocar un archivo
heredado, sustituye lo que veas por las clases de esta guía.
