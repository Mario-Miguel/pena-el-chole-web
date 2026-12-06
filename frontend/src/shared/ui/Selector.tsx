import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** Radix no admite value="" en un ítem: el vacío se guarda con este centinela. */
const VACIO = "__vacio__";

interface Opcion { valor: string; etiqueta: ReactNode; deshabilitada: boolean }

type PropsOpcion = { value?: string | number; children?: ReactNode; disabled?: boolean };

/** Texto plano de los hijos de un <option> (para opciones sin value). */
function texto(nodo: ReactNode): string {
  return Children.toArray(nodo).map(n => (typeof n === "string" || typeof n === "number" ? String(n) : "")).join("");
}

/** Recorre los hijos (arrays, fragments, condicionales) y saca los <option>. */
function leerOpciones(hijos: ReactNode, salida: Opcion[] = []): Opcion[] {
  Children.forEach(hijos, hijo => {
    if (!isValidElement(hijo)) return;
    const el = hijo as ReactElement<PropsOpcion>;
    if (el.type === "option") {
      const { value, children, disabled } = el.props;
      salida.push({ valor: value != null ? String(value) : texto(children), etiqueta: children, deshabilitada: !!disabled });
    } else if (el.type === Fragment || el.type === "optgroup") {
      leerOpciones(el.props.children, salida);
    }
  });
  return salida;
}

export interface SelectorProps {
  value?: string | number | null;
  /** Mismo contrato que un <select>: se recibe `e.target.value`. */
  onChange?: (e: { target: { value: string } }) => void;
  /** Alternativa a onChange que recibe directamente el valor. */
  onValueChange?: (valor: string) => void;
  /** Hijos <option> (también dentro de arrays, fragments u <optgroup>). */
  children?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  className?: string;
  /** Clases del panel desplegable. */
  menuClassName?: string;
  "aria-label"?: string;
}

/**
 * Sustituto de <select> con el desplegable del tema (Radix). Se usa igual que
 * un <select>: `<Selector value onChange={e => …e.target.value}><option…/></Selector>`.
 */
export function Selector({
  value, onChange, onValueChange, children, placeholder, disabled, required, id, name,
  className, menuClassName, "aria-label": ariaLabel,
}: SelectorProps) {
  const opciones = leerOpciones(children);
  const actual = value == null || value === "" ? VACIO : String(value);
  const hayVacia = opciones.some(o => o.valor === "");

  const cambiar = (v: string) => {
    const valor = v === VACIO ? "" : v;
    onChange?.({ target: { value: valor } });
    onValueChange?.(valor);
  };

  return (
    <Select value={actual === VACIO && !hayVacia ? "" : actual} onValueChange={cambiar}
      disabled={disabled} required={required} name={name}>
      <SelectTrigger id={id} aria-label={ariaLabel} className={cn("text-left", className)}>
        <SelectValue placeholder={placeholder ?? "Seleccionar…"} />
      </SelectTrigger>
      <SelectContent className={menuClassName}>
        {opciones.map(o => (
          <SelectItem key={o.valor || VACIO} value={o.valor === "" ? VACIO : o.valor} disabled={o.deshabilitada}
            className={cn(o.valor === "" && "text-muted-foreground")}>
            {o.etiqueta}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
