export const STORAGE_KEY = "vitrine-studio-v1";
export const IMAGE_SIZE = 1080;
export type LayerKind = "text" | "rectangle" | "circle" | "line";
export type Layer = {
  id: string;
  kind: LayerKind;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  color: string;
  opacity: number;
  font: string;
  fontSize: number;
  bold: boolean;
};
export type Photo = { id: string; name: string; src: string; layers: Layer[] };
export type SavedProject = { photos: Photo[]; activeId: string };
export function createLayer(kind: LayerKind, id: string): Layer {
  return {
    id,
    kind,
    text: kind === "text" ? "Seu texto aqui" : "",
    x: 270,
    y: 430,
    width: kind === "circle" ? 260 : 540,
    height: kind === "text" ? 120 : kind === "line" ? 12 : 260,
    rotation: 0,
    color: kind === "text" ? "#244b3a" : "#ffffff",
    opacity: 1,
    font: "DM Sans",
    fontSize: 70,
    bold: false,
  };
}
export function encodeProject(project: SavedProject) {
  return JSON.stringify({ version: 1, ...project });
}
export function decodeProject(raw: string | null): SavedProject | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (
      !data ||
      typeof data !== "object" ||
      !("photos" in data) ||
      !("activeId" in data) ||
      !Array.isArray(data.photos) ||
      typeof data.activeId !== "string"
    )
      return null;
    const photos = data.photos.filter(
      (p: unknown): p is Photo =>
        !!p &&
        typeof p === "object" &&
        "id" in p &&
        typeof p.id === "string" &&
        "src" in p &&
        typeof p.src === "string" &&
        "layers" in p &&
        Array.isArray(p.layers) &&
        p.layers.every(
          (l: unknown) =>
            !!l &&
            typeof l === "object" &&
            "id" in l &&
            "kind" in l &&
            "x" in l &&
            "y" in l &&
            "width" in l &&
            "height" in l &&
            "rotation" in l &&
            "opacity" in l &&
            "fontSize" in l,
        ),
    );
    return { photos, activeId: data.activeId };
  } catch {
    return null;
  }
}
export function squareCrop(width: number, height: number) {
  const size = Math.min(width, height);
  return { x: (width - size) / 2, y: (height - size) / 2, size };
}
export async function optimizeImage(src: string): Promise<string> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_SIZE;
  canvas.height = IMAGE_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível preparar a foto.");
  const crop = squareCrop(image.width, image.height);
  ctx.drawImage(image, crop.x, crop.y, crop.size, crop.size, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
  return canvas.toDataURL("image/jpeg", 0.78);
}

export function resetPhotoLayers(photos: Photo[], id: string): Photo[] {
  return photos.map((photo) => (photo.id === id ? { ...photo, layers: [] } : photo));
}
