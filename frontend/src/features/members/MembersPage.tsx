import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Loading, ConfirmDialog, LoadError, Page } from "@/shared/ui";
import { usePermissions } from "@/shared/lib/permissions";
import { Members, UserSessions } from "./api";
import type { MemberRole, MemberCategory, Member } from "./types";
import { CATEGORIES, roleOnMove, countPartners, membersInCategory } from "./logic";
import { MemberCategorySection } from "./components/MemberCategorySection";
import { NewMemberDialog } from "./components/NewMemberDialog";
import { MoveCategoryDialog } from "./components/MoveCategoryDialog";
import { MemberProfile } from "./components/MemberProfile";
import { notifyFailure } from "@/shared/lib/toasts";

/** Listado de integrantes por categoría. Gestionan admin, presidente y vice. */
export default function MembersPage() {
  const { esPresidencia: puedeGestionar } = usePermissions();
  const { data: integrantes = [], isLoading, isError, error, refetch } = Members.useList();
  const { data: cuentas = [] } = UserSessions.useList();
  const crear = Members.useCreate();
  const actualizar = Members.useUpdate();
  const borrar = Members.useDelete();

  const [busqueda, setBusqueda] = useState("");
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [anadirEn, setAnadirEn] = useState<MemberCategory | null>(null);
  const [aEliminar, setAEliminar] = useState<Member | null>(null);
  const [aMover, setAMover] = useState<Member | null>(null);
  const [perfilId, setPerfilId] = useState<string | null>(null);

  const cuentaPorIntegrante = useMemo(
    () => new Map(cuentas.map(c => [c.integrante_id, c])),
    [cuentas],
  );
  const porCategoria = useMemo(
    () => new Map(CATEGORIES.map(c => [c.clave, membersInCategory(integrantes, c.clave, busqueda)])),
    [integrantes, busqueda],
  );
  const buscando = !!busqueda.trim();
  const perfil = integrantes.find(i => i.id === perfilId) ?? null;

  const anadir = async ({ nombre, cargo }: { nombre: string; cargo: MemberRole | null }) => {
    if (!anadirEn) return;
    try {
      await crear.mutateAsync({ nombre, categoria: anadirEn, cargo: cargo || null, cervezas: 0 });
      setAnadirEn(null);
    } catch (e) {
      notifyFailure(e, "No se pudo añadir el integrante");
    }
  };

  const eliminar = async () => {
    if (!aEliminar) return;
    try {
      await borrar.mutateAsync(aEliminar.id);
    } catch (e) {
      notifyFailure(e, "No se pudo eliminar el integrante");
    } finally {
      setAEliminar(null);
    }
  };

  const mover = async (categoria: MemberCategory) => {
    if (!aMover) return;
    try {
      await actualizar.mutateAsync({ id: aMover.id, changes: { categoria, cargo: roleOnMove(categoria, aMover.cargo) } });
      setAMover(null);
    } catch (e) {
      notifyFailure(e, "No se pudo cambiar la categoría");
    }
  };

  return (
    <Page
      title="Integrantes"
      icon={Users}
      help="integrantes"
      width="md"
      description={<>
        {integrantes.length} miembros en total · <span className="font-semibold text-brand">{countPartners(integrantes)} socios</span>
      </>}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar integrante..."
          className="h-10 rounded-xl bg-card pl-9" aria-label="Buscar integrante" />
      </div>

      {isLoading ? <Loading /> : isError ? <LoadError error={error} onRetry={() => void refetch()} /> : (
        <div className="space-y-3 md:space-y-4">
          {CATEGORIES.map(cat => (
            <MemberCategorySection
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

      <NewMemberDialog categoria={anadirEn} onCerrar={() => setAnadirEn(null)} onAnadir={anadir} />
      <MoveCategoryDialog integrante={aMover} onCerrar={() => setAMover(null)} onMover={mover} />
      <MemberProfile integrante={perfil} cuenta={perfil ? cuentaPorIntegrante.get(perfil.id) : null}
        onCerrar={() => setPerfilId(null)} />
      <ConfirmDialog
        open={!!aEliminar}
        message={`¿Eliminar a "${aEliminar?.nombre}" de los integrantes? Esta acción no se puede deshacer.`}
        confirmText="Eliminar"
        onConfirm={() => void eliminar()}
        onCancel={() => setAEliminar(null)}
      />
    </Page>
  );
}
