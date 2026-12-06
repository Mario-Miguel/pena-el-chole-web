import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadPhotos } from "../api";
import { PhotoViewer } from "./PhotoViewer";
import { notifyFailure } from "@/shared/lib/toasts";

interface PhotosEditorProps {
  fotos: readonly string[];
  onAnadir: (urls: string[]) => void;
  onQuitar: (indice: number) => void;
  /** Se suben nada más montar (foto hecha desde la cabecera de la página). */
  archivosIniciales?: File[];
  /** Avisa mientras hay fotos subiéndose (para no guardar a medias). */
  onSubiendo?: (subiendo: boolean) => void;
}

/**
 * Fotos de un ticket. En el móvil hay un botón que abre directamente la
 * cámara trasera y otro para elegir de la galería (varias a la vez).
 */
export function PhotosEditor({ fotos, onAnadir, onQuitar, archivosIniciales, onSubiendo }: PhotosEditorProps) {
  const camara = useRef<HTMLInputElement>(null);
  const galeria = useRef<HTMLInputElement>(null);
  const [pendientes, setPendientes] = useState(0);
  const [visor, setVisor] = useState<number | null>(null);
  const iniciales = useRef(archivosIniciales);

  const subir = async (archivos: File[]) => {
    if (archivos.length === 0) return;
    setPendientes(n => n + archivos.length);
    try {
      onAnadir(await uploadPhotos(archivos));
    } catch (e) {
      notifyFailure(e, "No se pudo subir la foto");
    } finally {
      setPendientes(n => n - archivos.length);
    }
  };

  useEffect(() => { onSubiendo?.(pendientes > 0); }, [pendientes, onSubiendo]);

  useEffect(() => {
    // Solo una vez, aunque React monte dos veces en desarrollo
    const archivos = iniciales.current;
    iniciales.current = undefined;
    if (archivos?.length) void subir(archivos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const alElegir = (e: ChangeEvent<HTMLInputElement>) => {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = "";
    void subir(archivos);
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="h-11 md:hidden" onClick={() => camara.current?.click()}>
          <Camera />Hacer foto
        </Button>
        <Button type="button" variant="outline" className="h-11 md:col-span-2" onClick={() => galeria.current?.click()}>
          <ImagePlus /><span className="md:hidden">Galería</span><span className="max-md:hidden">Añadir fotos</span>
        </Button>
      </div>
      <input ref={camara} type="file" accept="image/*" capture="environment" className="hidden" onChange={alElegir} />
      <input ref={galeria} type="file" accept="image/*" multiple className="hidden" onChange={alElegir} />

      {(fotos.length > 0 || pendientes > 0) && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {fotos.map((url, i) => (
            <div key={`${url}-${i}`} className="relative aspect-square overflow-hidden rounded-lg border border-border">
              <button type="button" className="h-full w-full" onClick={() => setVisor(i)} aria-label={`Ver foto ${i + 1}`}>
                <img src={url} alt="" className="h-full w-full object-cover" />
              </button>
              <button type="button" onClick={() => onQuitar(i)} aria-label="Quitar foto"
                className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-foreground shadow">
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          {Array.from({ length: pendientes }, (_, i) => (
            <div key={`subiendo-${i}`} className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-border bg-muted" role="status" aria-label="Subiendo foto">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
            </div>
          ))}
        </div>
      )}
      <PhotoViewer fotos={fotos} indice={visor} onCambiar={setVisor} />
    </div>
  );
}
