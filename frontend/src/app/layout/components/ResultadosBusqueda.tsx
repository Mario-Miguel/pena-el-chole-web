import type { ReactNode } from "react";
import { FileText, LayoutGrid, Search, Users, type LucideIcon } from "lucide-react";
import { Cargando } from "@/shared/ui";
import { hayResultados, partirCoincidencia, type ResultadosBusqueda as Resultados } from "../logica";

interface ResultadosBusquedaProps {
  consulta: string;
  resultados: Resultados;
  cargando: boolean;
  onIr: (pagina: string) => void;
}

/** Lista de resultados de la búsqueda global, agrupados por tipo. */
export function ResultadosBusqueda({ consulta, resultados, cargando, onIr }: ResultadosBusquedaProps) {
  if (consulta.length === 0) {
    return (
      <div className="px-4 py-6 text-center">
        <Search className="mx-auto mb-2 h-8 w-8 text-muted-foreground/30" />
        <div className="text-sm text-muted-foreground">Escribe para buscar integrantes, documentos o secciones</div>
      </div>
    );
  }

  const resaltar = (texto: string | null | undefined) => <Resaltado texto={texto ?? ""} consulta={consulta} />;

  return (
    <div className="max-h-[60dvh] overflow-y-auto">
      {cargando && <Cargando className="py-6" />}
      {!cargando && !hayResultados(resultados) && (
        <div className="py-8 text-center text-sm text-muted-foreground">Sin resultados para "{consulta}"</div>
      )}

      {resultados.apartados.length > 0 && (
        <Grupo titulo="Apartados" icono={LayoutGrid}>
          {resultados.apartados.map(a => (
            <Fila key={a.etiqueta} onClick={() => onIr(a.pagina)} inicio={<Emoji>{a.emoji}</Emoji>}>
              <span className="text-sm font-medium text-foreground">{resaltar(a.etiqueta)}</span>
              <span className="ml-2 text-xs text-muted-foreground">en {a.etiquetaPagina}</span>
            </Fila>
          ))}
        </Grupo>
      )}

      {resultados.secciones.length > 0 && (
        <Grupo titulo="Secciones" icono={LayoutGrid}>
          {resultados.secciones.map(s => (
            <Fila key={s.pagina} onClick={() => onIr(s.pagina)} inicio={<Emoji>{s.emoji}</Emoji>}>
              <span className="text-sm font-medium text-foreground">{resaltar(s.etiqueta)}</span>
            </Fila>
          ))}
        </Grupo>
      )}

      {resultados.integrantes.length > 0 && (
        <Grupo titulo="Integrantes" icono={Users}>
          {resultados.integrantes.map(i => (
            <Fila
              key={i.id}
              onClick={() => onIr("Integrantes")}
              inicio={
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-marca">
                  {i.nombre?.[0]?.toUpperCase()}
                </span>
              }
            >
              <div className="text-sm font-medium text-foreground">{resaltar(i.nombre)}</div>
              {i.cargo && <div className="text-xs capitalize text-muted-foreground">{i.cargo}</div>}
            </Fila>
          ))}
        </Grupo>
      )}

      {resultados.documentos.length > 0 && (
        <Grupo titulo="Documentos" icono={FileText}>
          {resultados.documentos.map(d => (
            <Fila
              key={d.id}
              onClick={() => onIr("GestionDocumental")}
              inicio={<FileText className="h-5 w-5 shrink-0 text-muted-foreground/50" />}
            >
              <div className="text-sm font-medium text-foreground">{resaltar(d.nombre)}</div>
              {d.tipo && <div className="text-xs capitalize text-muted-foreground">{d.tipo}</div>}
            </Fila>
          ))}
        </Grupo>
      )}

      <div className="hidden border-t border-border px-4 py-2 text-center text-xs text-muted-foreground/60 md:block">
        Ctrl+K para abrir · Esc para cerrar
      </div>
    </div>
  );
}

function Grupo({ titulo, icono: Icono, children }: { titulo: string; icono: LucideIcon; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border bg-muted px-4 py-2">
        <Icono className="h-3.5 w-3.5 text-muted-foreground" />
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{titulo}</div>
      </div>
      {children}
    </div>
  );
}

function Fila({ onClick, inicio, children }: { onClick: () => void; inicio: ReactNode; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-primary/5"
    >
      {inicio}
      <div className="min-w-0">{children}</div>
    </button>
  );
}

function Emoji({ children }: { children: ReactNode }) {
  return <span className="w-7 text-center text-xl">{children}</span>;
}

function Resaltado({ texto, consulta }: { texto: string; consulta: string }) {
  const partes = partirCoincidencia(texto, consulta);
  if (!partes) return <>{texto}</>;
  return (
    <>
      {partes[0]}
      <mark className="rounded bg-aviso/25 px-0.5 text-foreground">{partes[1]}</mark>
      {partes[2]}
    </>
  );
}
