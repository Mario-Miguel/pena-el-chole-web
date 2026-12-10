import { useState } from "react";
import { Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/shared/ui";
import { ADMIN_ID } from "@/app/auth/AuthContext";
import type { LoginUser } from "../types";

interface QuickMemberPickerProps {
  usuarios: LoginUser[];
  /** Recibe el `usuarioLogin` elegido (o `ADMIN_ID`). */
  onPick: (usuarioLogin: string) => void;
}

/** Rejilla de miembros con acceso: al pulsar uno se rellena «Usuario». */
export function QuickMemberPicker({ usuarios, onPick }: QuickMemberPickerProps) {
  const [busqueda, setBusqueda] = useState("");
  const texto = busqueda.trim().toLowerCase();
  const visibles = texto
    ? usuarios.filter(u => u.nombre.toLowerCase().includes(texto) || u.usuarioLogin.toLowerCase().includes(texto))
    : usuarios;

  return (
    <div className="space-y-3">
      <Input
        placeholder="Buscar miembro…"
        aria-label="Buscar miembro"
        value={busqueda}
        onChange={e => setBusqueda(e.target.value)}
      />
      <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto">
        {visibles.map(u => (
          <button
            key={u.id}
            type="button"
            onClick={() => onPick(u.usuarioLogin)}
            className="card card-interactive flex flex-col items-center gap-1.5 p-2.5"
          >
            <MemberAvatar name={u.nombre} size="md" />
            <span className="hint w-full truncate text-center font-medium">{u.nombre.split(" ")[0]}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPick(ADMIN_ID)}
          className="card card-interactive flex flex-col items-center gap-1.5 border-dashed p-2.5"
        >
          <span className="icon-box tone-warning rounded-full"><Shield className="h-5 w-5" /></span>
          <span className="hint font-medium">Admin</span>
        </button>
      </div>
      {visibles.length === 0 && <p className="hint py-2 text-center">No hay miembros con acceso activo</p>}
    </div>
  );
}
