// Reduce las fotos del móvil antes de subirlas (suelen pesar 3–10 MB).

const LADO_MAXIMO = 1600;
const CALIDAD = 0.82;
const TAMANO_MINIMO = 400 * 1024;

function cargarImagen(url: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const img = new Image();
    img.onload = () => resolver(img);
    img.onerror = () => rechazar(new Error("No se pudo leer la imagen"));
    img.src = url;
  });
}

/**
 * Devuelve una versión JPEG de como mucho 1600 px de lado. Si no es una foto,
 * ya es pequeña o algo falla, devuelve el archivo original.
 */
export async function comprimirImagen(archivo: File): Promise<File> {
  if (!archivo.type.startsWith("image/") || archivo.type === "image/gif" || archivo.size < TAMANO_MINIMO) return archivo;
  const url = URL.createObjectURL(archivo);
  try {
    const img = await cargarImagen(url);
    const escala = Math.min(1, LADO_MAXIMO / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.naturalWidth * escala);
    lienzo.height = Math.round(img.naturalHeight * escala);
    const ctx = lienzo.getContext("2d");
    if (!ctx) return archivo;
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise<Blob | null>(r => lienzo.toBlob(r, "image/jpeg", CALIDAD));
    if (!blob || blob.size >= archivo.size) return archivo;
    const nombre = archivo.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], nombre, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return archivo;
  } finally {
    URL.revokeObjectURL(url);
  }
}
