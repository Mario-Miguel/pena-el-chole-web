import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Cargando, DialogoConfirmar, ErrorCarga, Pagina } from "@/shared/ui";
import { usePermisos } from "@/shared/lib/permisos";
import { Integrantes, SesionesUsuario } from "./api";
import type { CargoIntegrante, CategoriaIntegrante, Integrante } from "./tipos";
import { CATEGORIAS, cargoAlMover, contarSocios, integrantesDeCategoria } from "./logica";
import { CategoriaIntegrantes } from "./components/CategoriaIntegrantes";
import { DialogoNuevoIntegrante } from "./components/DialogoNuevoIntegrante";
import { DialogoMoverCategoria } from "./components/DialogoMoverCategoria";
import { PerfilIntegrante } from "./components/PerfilIntegrante";
import { avisarFallo } from "@/shared/lib/avisos";

/** Listado de integrantes por categoría. Gestionan admin, presidente y vice. */
export default function IntegrantesPage() {
  const { esPresidencia: puedeGestionar } = usePermisos();
  const { data: integrantes = [], isLoading, isError, error, refetch } = Integrantes.useLista();
  const { data: cuentas = [] } = SesionesUsuario.useLista();
  const crear = Integrantes.useCrear();
  const actualizar = Integrantes.useActualizar();
  const borrar = Integrantes.useBorrar();

  const [busqueda, setBusqueda] = useState("");
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [anadirEn, setAnadirEn] = useState<CategoriaIntegrante | null>(null);
  const [aEliminar, setAEliminar] = useState<Integrante | null>(null);
  const [aMover, setAMover] = useState<Integrante | null>(null);
  const [perfilId, setPerfilId] = useState<string | null>(null);

  const cuentaPorIntegrante = useMemo(
    () => new Map(cuentas.map(c => [c.integrante_id, c])),
    [cuentas],
  );
  const porCategoria = useMemo(
    () => new Map(CATEGORIAS.map(c => [c.clave, integrantesDeCategoria(integrantes, c.clave, busqueda)])),
    [integrantes, busqueda],
  );
  const buscando = !!busqueda.trim();
  const perfil = integrantes.find(i => i.id === perfilId) ?? null;

  const anadir = async ({ nombre, cargo }: { nombre: string; cargo: CargoIntegrante | null }) => {
    if (!anadirEn) return;
    try {
      await crear.mutateAsync({ nombre, categoria: anadirEn, cargo: cargo || null, cervezas: 0 });
      setAnadirEn(null);
    } catch (e) {
      avisarFallo(e, "No se pudo añadir el integrante");
    }
  };

  const eliminar = async () => {
    if (!aEliminar) return;
    try {
      await borrar.mutateAsync(aEliminar.id);
    } catch (e) {
      avisarFallo(e, "No se pudo eliminar el integrante");
    } finally {
      setAEliminar(null);
    }
  };

  const mover = async (categoria: CategoriaIntegrante) => {
    if (!aMover) return;
    try {
      await actualizar.mutateAsync({ id: aMover.id, cambios: { categoria, cargo: cargoAlMover(categoria, aMover.cargo) } });
      setAMover(null);
    } catch (e) {
      avisarFallo(e, "No se pudo cambiar la categoría");
    }
  };

  return (
    <Pagina
      titulo="Integrantes"
      icono={Users}
      ayuda="integrantes"
      ancho="md"
      descripcion={<>
        {integrantes.length} miembros en total · <span className="font-semibold text-marca">{contarSocios(integrantes)} socios</span>
      </>}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar integrante..."
          className="h-10 rounded-xl bg-card pl-9" aria-label="Buscar integrante" />
      </div>

      {isLoading ? <Cargando /> : isError ? <ErrorCarga error={error} onReintentar={() => void refetch()} /> : (
        <div className="space-y-3 md:space-y-4">
          {CATEGORIAS.map(cat => (
            <CategoriaIntegrantes
              key={cat.clave}
              categoria={cat}
              integrantes={porCategoria.get(cat.clave) ?? []}
              abierta={buscando || !!abiertas[cat.clave]}
              onAlternar={() => setAbiertas(a => ({ ...a, [cat.clave]: !a[cat.clave] }))}
              puedeGestionar={puedeGestionar}
              avatarDe={id => cuentaPorIntegrante.get(id)?.avatar_url}
              onAnadir={() => setAnadirEn(cat.clave)}
              onPerfil={i => setPerfilId(i.id)}
              onMover={setAMover}
              onEliminar={setAEliminar}
            />
          ))}
        </div>
      )}

      <DialogoNuevoIntegrante categoria={anadirEn} onCerrar={() => setAnadirEn(null)} onAnadir={anadir} />
      <DialogoMoverCategoria integrante={aMover} onCerrar={() => setAMover(null)} onMover={mover} />
      <PerfilIntegrante integrante={perfil} cuenta={perfil ? cuentaPorIntegrante.get(perfil.id) : null}
        onCerrar={() => setPerfilId(null)} />
      <DialogoConfirmar
        abierto={!!aEliminar}
        mensaje={`¿Eliminar a "${aEliminar?.nombre}" de los integrantes? Esta acción no se puede deshacer.`}
        textoConfirmar="Eliminar"
        onConfirmar={() => void eliminar()}
        onCancelar={() => setAEliminar(null)}
      />
    </Pagina>
  );
}
