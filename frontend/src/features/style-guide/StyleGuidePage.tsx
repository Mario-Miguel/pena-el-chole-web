import { useState, type ReactNode } from "react";
import { Folder, Palette, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Field, Loading, Stepper, EmptyState, Stat, FieldRow, StatusBadge, Page, StatGrid,
  Section, SegmentedControl, Selector,
} from "@/shared/ui";

/*
 * Guía de estilo viva: cada ejemplo usa las clases reales de src/styles, así
 * que lo que se ve aquí es lo que se ve en la app (también en modo oscuro y
 * con el color de marca configurado). El catálogo escrito está en
 * docs/style-guide.md.
 */

function Codigo({ children }: { children: ReactNode }) {
  return <code className="panel px-1.5 py-0.5 font-mono text-[11px] text-foreground/80">{children}</code>;
}

/** Fila «ejemplo + clase que lo produce». */
function Muestra({ clase, children }: { clase: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-b border-border py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">{children}</div>
      <Codigo>{clase}</Codigo>
    </div>
  );
}

const COLORES: { nombre: string; clase: string; uso: string }[] = [
  { nombre: "background", clase: "bg-background", uso: "Fondo de la app" },
  { nombre: "card", clase: "bg-card", uso: "Tarjetas, diálogos" },
  { nombre: "muted", clase: "bg-muted", uso: "Recuadros grises, pistas" },
  { nombre: "primary", clase: "bg-primary", uso: "Botón principal, activo" },
  { nombre: "brand", clase: "bg-brand", uso: "Texto e iconos de marca (text-brand)" },
  { nombre: "gold", clase: "bg-gold", uso: "Color secundario" },
  { nombre: "success", clase: "bg-success", uso: "Pagado, completado" },
  { nombre: "warning", clase: "bg-warning", uso: "Pendiente, atención" },
  { nombre: "destructive", clase: "bg-destructive", uso: "Borrar, error, deuda" },
  { nombre: "info", clase: "bg-info", uso: "Información" },
  { nombre: "border", clase: "bg-border", uso: "Bordes y separadores" },
  { nombre: "muted-foreground", clase: "bg-muted-foreground", uso: "Texto secundario (text-muted-foreground)" },
];

const TONES = ["neutral", "brand", "success", "warning", "danger", "info"] as const;

export default function StyleGuidePage() {
  const [segmento, setSegmento] = useState<"mes" | "anio">("mes");
  const [cantidad, setCantidad] = useState(2);
  const [carpeta, setCarpeta] = useState("todas");
  const [opcion, setOpcion] = useState("");

  return (
    <Page title="Guía de estilo" icon={Palette} width="lg"
      description="Colores, textos y componentes de la app. Usa estas clases en vez de escribir estilos a mano.">

      <Section title="Reglas" description="Resumen; el detalle está en docs/style-guide.md">
        <ul className="body-text list-disc space-y-1.5 pl-5">
          <li>El <b>aspecto</b> (color, tipografía, bordes, radios, sombras) sale de las clases de <Codigo>src/styles/</Codigo> o de los componentes de <Codigo>@/shared/ui</Codigo>.</li>
          <li>Las utilidades de Tailwind se usan para <b>colocar</b>: <Codigo>flex</Codigo>, <Codigo>gap-*</Codigo>, <Codigo>m*-*</Codigo>, <Codigo>w-*</Codigo>, <Codigo>grid-cols-*</Codigo>, <Codigo>sm:/md:</Codigo>.</li>
          <li>Colores solo con tokens (<Codigo>bg-card</Codigo>, <Codigo>text-brand</Codigo>…). Nunca hex, <Codigo>gray-*</Codigo> ni <Codigo>dark:</Codigo>.</li>
          <li>Nada pulsable por debajo de 36 px.</li>
          <li>Si un patrón se repite tres veces, va a <Codigo>src/styles/</Codigo> o a <Codigo>@/shared/ui</Codigo>.</li>
        </ul>
      </Section>

      <Section title="Colores (tokens)" description="src/styles/tokens.css · cambian solos con el color configurado y el modo oscuro">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {COLORES.map(c => (
            <div key={c.nombre} className="card overflow-hidden shadow-none">
              <div className={`h-12 ${c.clase}`} />
              <div className="space-y-0.5 p-2">
                <p className="text-xs font-bold text-foreground">{c.nombre}</p>
                <p className="hint">{c.uso}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tipografía" description="src/styles/typography.css">
        <Muestra clase=".page-title"><p className="page-title">Libro de cuentas</p></Muestra>
        <Muestra clase=".section-title"><p className="section-title">Movimientos del mes</p></Muestra>
        <Muestra clase=".card-title"><p className="card-title">Cena de hermandad</p></Muestra>
        <Muestra clase=".headline text-3xl"><p className="headline text-3xl">1.250 €</p></Muestra>
        <Muestra clase=".body-text"><p className="body-text">Texto normal de párrafo.</p></Muestra>
        <Muestra clase=".muted-text"><p className="muted-text">Descripción o mensaje de lista vacía.</p></Muestra>
        <Muestra clase=".hint"><p className="hint">12 de marzo · 3 participantes</p></Muestra>
        <Muestra clase=".numeric"><p className="numeric text-lg text-foreground">8.420,50 €</p></Muestra>
      </Section>

      <Section title="Botones" description="src/styles/buttons.css · <Button> usa las mismas clases">
        <Muestra clase=".btn .btn-primary  ·  <Button>">
          <button type="button" className="btn btn-primary"><Plus />Nuevo</button>
        </Muestra>
        <Muestra clase=".btn .btn-outline  ·  variant=&quot;outline&quot;">
          <button type="button" className="btn btn-outline">Cancelar</button>
        </Muestra>
        <Muestra clase=".btn .btn-secondary  ·  variant=&quot;secondary&quot;">
          <button type="button" className="btn btn-secondary">Secundario</button>
        </Muestra>
        <Muestra clase=".btn .btn-soft">
          <button type="button" className="btn btn-soft"><Wallet />Ver cuotas</button>
        </Muestra>
        <Muestra clase=".btn .btn-ghost  ·  variant=&quot;ghost&quot;">
          <button type="button" className="btn btn-ghost">Fantasma</button>
        </Muestra>
        <Muestra clase=".btn .btn-success">
          <button type="button" className="btn btn-success">Marcar pagado</button>
        </Muestra>
        <Muestra clase=".btn .btn-danger  ·  variant=&quot;destructive&quot;">
          <button type="button" className="btn btn-danger"><Trash2 />Eliminar</button>
        </Muestra>
        <Muestra clase=".btn .btn-danger-soft">
          <button type="button" className="btn btn-danger-soft">Quitar</button>
        </Muestra>
        <Muestra clase=".btn-sm · (normal) · .btn-lg">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary btn-sm">Pequeño</button>
            <button type="button" className="btn btn-primary">Normal</button>
            <button type="button" className="btn btn-primary btn-lg">Grande</button>
          </div>
        </Muestra>
        <Muestra clase=".btn-icon · .btn-icon-sm">
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-outline btn-icon" aria-label="Añadir"><Plus /></button>
            <button type="button" className="btn btn-outline btn-icon-sm" aria-label="Añadir"><Plus /></button>
          </div>
        </Muestra>
        <Muestra clase=".btn-block">
          <button type="button" className="btn btn-primary btn-block sm:w-64">Todo el ancho</button>
        </Muestra>
        <Muestra clase="disabled">
          <Button disabled>Guardando…</Button>
        </Muestra>
      </Section>

      <Section title="Enlaces y acciones" description="src/styles/buttons.css">
        <Muestra clase=".link"><a href="#" className="link text-sm">Ver todo →</a></Muestra>
        <Muestra clase=".link .link-subtle"><a href="#" className="link link-subtle text-xs">Cambiar contraseña</a></Muestra>
        <Muestra clase=".action · .action .action-danger">
          <div className="flex gap-1">
            <button type="button" className="action" aria-label="Editar"><Pencil /></button>
            <button type="button" className="action action-danger" aria-label="Borrar"><Trash2 /></button>
          </div>
        </Muestra>
        <Muestra clase=".touch-target (área de 8 px extra, invisible)">
          <button type="button" className="touch-target h-2.5 w-2.5 rounded-full bg-primary" aria-label="Punto" />
        </Muestra>
      </Section>

      <Section title="Formularios" description="src/styles/forms.css · <Field>, <Input>, <Textarea>, <Selector>">
        <div className="space-y-4">
          <FieldRow>
            <Field label="Nombre" htmlFor="ge-nombre" help="Como aparecerá en la lista.">
              <Input id="ge-nombre" placeholder="Ej: Cena de hermandad" />
            </Field>
            <Field label="Categoría" htmlFor="ge-cat" error={opcion ? undefined : "Elige una categoría"}>
              <Selector id="ge-cat" value={opcion} onChange={e => setOpcion(e.target.value)} placeholder="Elige…">
                <option value="comida">Comida</option>
                <option value="bebida">Bebida</option>
                <option value="material">Material</option>
              </Selector>
            </Field>
          </FieldRow>
          <Field label="Notas" htmlFor="ge-notas">
            <Textarea id="ge-notas" placeholder="Opcional" />
          </Field>
          <Muestra clase=".label · .label-caps · .field-hint · .field-error · .control">
            <div className="space-y-1">
              <span className="label-caps">Etiqueta en mayúsculas</span>
              <input className="control" placeholder="<input className=&quot;control&quot;>" />
            </div>
          </Muestra>
          <Muestra clase="<SegmentedControl> (.segmented)">
            <SegmentedControl value={segmento} onChange={setSegmento}
              options={[{ value: "mes", label: "Mensual" }, { value: "anio", label: "Anual" }]} />
          </Muestra>
          <Muestra clase="<Stepper>">
            <Stepper value={cantidad} onChange={setCantidad} label="Cantidad" />
          </Muestra>
        </div>
      </Section>

      <Section title="Superficies" description="src/styles/surfaces.css · <Section> es una .card con título">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card p-4">
            <p className="card-title">.card</p>
            <p className="hint">Bloque básico de contenido.</p>
          </div>
          <div className="card card-interactive p-4">
            <p className="card-title">.card .card-interactive</p>
            <p className="hint">Cuando toda la tarjeta es pulsable.</p>
          </div>
          <div className="panel p-4">
            <p className="card-title">.panel</p>
            <p className="hint">Recuadro gris dentro de una tarjeta.</p>
          </div>
          <div className="card flex items-center gap-3 p-4">
            <div className="icon-box"><Wallet className="h-5 w-5" /></div>
            <div>
              <p className="card-title">.icon-box</p>
              <p className="hint">Icono destacado; admite .tone-*</p>
            </div>
          </div>
        </div>
        <div className="divider my-4" />
        <StatGrid>
          <Stat label="Saldo" value="1.250 €" icon={Wallet} />
          <Stat label="Pagado" value="830 €" tone="success" />
          <Stat label="Pendiente" value="420 €" tone="warning" />
          <Stat label="Deuda" value="95 €" tone="danger" detail="3 socios" />
        </StatGrid>
      </Section>

      <Section title="Tonos, insignias y chips" description="src/styles/badges.css">
        <Muestra clase=".badge .tone-*  ·  <StatusBadge tone>">
          <div className="flex flex-wrap gap-1.5">
            {TONES.map(t => <StatusBadge key={t} tone={t}>{t}</StatusBadge>)}
          </div>
        </Muestra>
        <Muestra clase=".tone-* en un aviso">
          <div className="tone-warning rounded-xl px-3 py-2 text-sm font-medium">Quedan 3 cuotas sin pagar</div>
        </Muestra>
        <Muestra clase=".chip · aria-pressed / .chip-active">
          <div className="flex flex-wrap gap-2">
            {["todas", "facturas", "tickets"].map(c => (
              <button key={c} type="button" className="chip" aria-pressed={carpeta === c} onClick={() => setCarpeta(c)}>
                <Folder className="h-3.5 w-3.5" />{c}
              </button>
            ))}
          </div>
        </Muestra>
      </Section>

      <Section title="Estados" description="<Loading>, <EmptyState>, <LoadError> · .spinner">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="panel"><Loading text="Cargando movimientos…" /></div>
          <div className="panel"><EmptyState title="Sin movimientos" description="Cuando registres uno aparecerá aquí." /></div>
        </div>
      </Section>
    </Page>
  );
}
