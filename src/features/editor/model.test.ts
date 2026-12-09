import { describe, expect, it } from "vitest";
import {
  createLayer,
  decodeProject,
  encodeProject,
  squareCrop,
  IMAGE_SIZE,
  resetPhotoLayers,
} from "./model";
describe("Edições da vitrine", () => {
  it("cria novos textos em branco para ficarem legíveis sobre a foto", () => {
    expect(createLayer("text", "novo-texto").color).toBe("#ffffff");
  });
  it("restaura todas as propriedades das camadas de cada foto", () => {
    const layer = {
      ...createLayer("text", "text-1"),
      text: "Oferta especial",
      x: 152,
      y: 330,
      width: 480,
      height: 140,
      rotation: 23,
      color: "#ee1122",
      opacity: 0.45,
      font: "Georgia",
      fontSize: 82,
    };
    const project = {
      activeId: "p1",
      photos: [
        { id: "p1", name: "Minha foto", src: "data:image/jpeg;base64,a", layers: [layer] },
        { id: "p2", name: "Outra foto", src: "data:image/jpeg;base64,b", layers: [] },
      ],
    };
    expect(decodeProject(encodeProject(project))).toEqual(project);
  });
  it("recorta fotos horizontais para 1:1 sem distorcer", () => {
    expect(squareCrop(1600, 900)).toEqual({ x: 350, y: 0, size: 900 });
  });
  it("recorta fotos verticais para 1:1 sem distorcer", () => {
    expect(squareCrop(900, 1600)).toEqual({ x: 0, y: 350, size: 900 });
  });
  it("otimiza a imagem para 1080 por 1080", () => {
    expect(IMAGE_SIZE).toBe(1080);
  });
  it("permite recomeçar uma foto preservando as demais", () => {
    const photos = [
      { id: "a", name: "Foto A", src: "a.jpg", layers: [createLayer("circle", "c")] },
      { id: "b", name: "Foto B", src: "b.jpg", layers: [createLayer("text", "t")] },
    ];
    const reset = resetPhotoLayers(photos, "a");
    expect(reset[0]?.layers).toEqual([]);
    expect(reset[1]?.layers).toEqual(photos[1]?.layers);
  });
  it("ignora armazenamento inválido", () => {
    expect(decodeProject("{broken")).toBeNull();
  });
});
