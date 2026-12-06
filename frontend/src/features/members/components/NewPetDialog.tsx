import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Field, ResponsiveDialog, FieldRow } from "@/shared/ui";
import { Pets } from "../api";
import type { PetSpecies, Member } from "../types";
import { SPECIES } from "../logic";
import { notifyFailure } from "@/shared/lib/toasts";

const SIN_DUENIO = "__sin_duenio__";

interface NewPetDialogProps {
  abierto: boolean;
  onCerrar: () => void;
  /** Posibles dueños. */
  integrantes: readonly Member[];
}

export function NewPetDialog({ abierto, onCerrar, integrantes }: NewPetDialogProps) {
  const [nombre, setNombre] = useState("");
  const [especie, setEspecie] = useState<PetSpecies>("perro");
  const [raza, setRaza] = useState("");
  const [duenioId, setDuenioId] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const fotoRef = useRef<HTMLInputElement>(null);
  const crear = Pets.useCreate();
  const guardando = subiendo || crear.isPending;

  const cerrar = () => {
    setNombre(""); setEspecie("perro"); setRaza(""); setDuenioId(""); setDescripcion(""); setFoto(null);
    onCerrar();
  };

  const guardar = async () => {
    if (!nombre.trim() || guardando) return;
    try {
      let foto_url = "";
      if (foto) {
        setSubiendo(true);
        foto_url = (await api.uploadFile({ file: foto })).file_url;
        setSubiendo(false);
      }
      const duenio = integrantes.find(i => i.id === duenioId);
      await crear.mutateAsync({
        nombre: nombre.trim(),
        especie,
        raza: raza.trim(),
        duenio_id: duenioId || null,
        duenio_nombre: duenio?.nombre ?? "",
        descripcion: descripcion.trim(),
        foto_url,
      });
      cerrar();
    } catch (e) {
      setSubiendo(false);
      notifyFailure(e, "No se pudo guardar la mascota");
    }
  };

  return (
    <ResponsiveDialog
      open={abierto}
      onOpenChange={a => { if (!a) cerrar(); }}
      title="Nueva mascota"
      footer={<>
        <Button variant="outline" onClick={cerrar}>Cancelar</Button>
        <Button onClick={() => void guardar()} disabled={!nombre.trim() || guardando}>
          {guardando ? <><Loader2 className="h-4 w-4 animate-spin" />Guardando…</> : "Añadir mascota"}
        </Button>
      </>}
    >
      <div className="space-y-3">
        <FieldRow>
          <Field label="Nombre *" htmlFor="mascota-nombre">
            <Input id="mascota-nombre" value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Ej: Rocky" />
          </Field>
          <Field label="Especie">
            <Select value={especie} onValueChange={setEspecie}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {SPECIES.map(e => <SelectItem key={e.valor} value={e.valor}>{e.emoji} {e.etiqueta}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </FieldRow>
        <FieldRow>
          <Field label="Raza" htmlFor="mascota-raza">
            <Input id="mascota-raza" value={raza} onChange={e => setRaza(e.target.value)} placeholder="Opcional" />
          </Field>
          <Field label="Dueño">
            <Select value={duenioId || SIN_DUENIO} onValueChange={v => setDuenioId(v === SIN_DUENIO ? "" : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={SIN_DUENIO}>Sin asignar</SelectItem>
                {integrantes.map(i => <SelectItem key={i.id} value={i.id}>{i.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </FieldRow>
        <Field label="Descripción / Curiosidades" htmlFor="mascota-descripcion">
          <Input id="mascota-descripcion" value={descripcion} onChange={e => setDescripcion(e.target.value)} placeholder="Opcional" />
        </Field>
        <Field label="Foto">
          <button type="button" onClick={() => fotoRef.current?.click()}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl border-2 border-dashed border-border px-4 py-2.5 text-left transition-colors hover:border-primary/30">
            <Upload className="h-4 w-4 text-muted-foreground" />
            <span className="truncate text-xs text-muted-foreground">{foto ? foto.name : "Subir foto"}</span>
          </button>
          <input ref={fotoRef} type="file" accept="image/*" className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) setFoto(f); }} />
        </Field>
      </div>
    </ResponsiveDialog>
  );
}
