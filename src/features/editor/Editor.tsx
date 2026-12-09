import { useEffect, useRef, useState, type CSSProperties } from "react";
import Moveable from "react-moveable";
import { toPng } from "html-to-image";
import {
  Camera,
  ImagePlus,
  Type,
  Shapes,
  Square,
  Circle,
  Minus,
  Download,
  Undo2,
  Redo2,
  Plus,
  Check,
  ChevronDown,
  Trash2,
  Copy,
  ArrowUpToLine,
  RotateCcw,
  X,
  Sparkles,
  Image,
  MousePointer2,
  ZoomIn,
  ZoomOut,
  Flower2,
  Layers,
  Bold,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import flowerAsset from "@/assets/flowers.png.asset.json";
import {
  createLayer,
  decodeProject,
  encodeProject,
  optimizeImage,
  resetPhotoLayers,
  STORAGE_KEY,
  type Layer,
  type LayerKind,
  type Photo,
} from "./model";
const fonts = ["DM Sans", "Playfair Display", "Dancing Script", "Arial", "Georgia"];
const palette = [
  "#ffffff",
  "#244b3a",
  "#151a17",
  "#f3bbbf",
  "#df5e63",
  "#e6c06a",
  "#829bba",
  "#a0b995",
];
function initialPhoto(): Photo {
  return {
    id: "example",
    name: "Flores para encantar",
    src: flowerAsset.url,
    layers: [
      {
        ...createLayer("text", "heading"),
        text: "Flores para\nencantar",
        x: 76,
        y: 68,
        width: 700,
        height: 250,
        font: "Playfair Display",
        fontSize: 108,
      },
      {
        ...createLayer("text", "subtitle"),
        text: "UM CARINHO EM FORMA DE BUQUÊ",
        x: 85,
        y: 335,
        width: 800,
        height: 45,
        fontSize: 25,
      },
      {
        ...createLayer("rectangle", "price-bg"),
        x: 695,
        y: 817,
        width: 315,
        height: 160,
        opacity: 0.94,
      },
      {
        ...createLayer("text", "price-caption"),
        text: "BUQUÊ DE TULIPAS",
        x: 719,
        y: 840,
        width: 270,
        height: 36,
        fontSize: 21,
      },
      {
        ...createLayer("text", "price"),
        text: "R$ 89,90",
        x: 719,
        y: 878,
        width: 285,
        height: 75,
        fontSize: 55,
        bold: true,
      },
    ],
  };
}
export default function Editor() {
  const [photos, setPhotos] = useState<Photo[]>(() => [initialPhoto()]);
  const [activeId, setActiveId] = useState("example");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState("photos");
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(true);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);
  const [boardSize, setBoardSize] = useState(540);
  const [history, setHistory] = useState<Layer[][]>([]);
  const [future, setFuture] = useState<Layer[][]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const fallbackRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const moveableRef = useRef<Moveable>(null);
  const photo = photos.find((p) => p.id === activeId) ?? photos[0];
  const selected = photo?.layers.find((l) => l.id === selectedId);
  const scale = boardSize / 1080;
  useEffect(() => {
    try {
      const data = decodeProject(localStorage.getItem(STORAGE_KEY));
      if (data?.photos.length) {
        setPhotos(data.photos);
        setActiveId(data.activeId);
      }
    } catch {
      setNotice("O navegador não permite salvar fotos neste momento.");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    setSaved(false);
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, encodeProject({ photos, activeId }));
        setSaved(true);
      } catch {
        setNotice(
          "O espaço deste navegador está cheio. Exporte seu card e exclua fotos antigas para continuar salvando.",
        );
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [photos, activeId, ready]);
  useEffect(() => {
    if (!ready) return;
    const flush = () => {
      try {
        localStorage.setItem(STORAGE_KEY, encodeProject({ photos, activeId }));
      } catch {
        /* The regular save already reports storage failures. */
      }
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [photos, activeId, ready]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 7000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(() =>
      setBoardSize((Math.min(area.clientWidth - 48, area.clientHeight - 28, 580) * zoom) / 100),
    );
    observer.observe(area);
    return () => observer.disconnect();
  }, [zoom]);
  useEffect(() => {
    setTarget(
      selectedId
        ? (canvasRef.current?.querySelector<HTMLElement>(`[data-layer="${selectedId}"]`) ?? null)
        : null,
    );
  }, [selectedId, activeId, photo?.layers.length]);
  useEffect(() => {
    moveableRef.current?.updateRect();
  }, [selected, boardSize]);
  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;
    setCameraReady(false);
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera unavailable");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1080 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch {
        setCameraOpen(false);
        setNotice(
          "Não foi possível abrir a câmera. Você pode tirar ou escolher uma foto pelo celular.",
        );
        fallbackRef.current?.click();
      }
    }
    void start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [cameraOpen]);
  function remember() {
    if (photo) {
      setHistory((h) => [...h.slice(-29), structuredClone(photo.layers)]);
      setFuture([]);
    }
  }
  function updateLayer(id: string, patch: Partial<Layer>) {
    setPhotos((ps) =>
      ps.map((p) =>
        p.id === photo?.id
          ? { ...p, layers: p.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)) }
          : p,
      ),
    );
  }
  function updateStyle(patch: Partial<Layer>) {
    if (selected) {
      remember();
      updateLayer(selected.id, patch);
    }
  }
  function setLayers(layers: Layer[]) {
    setPhotos((ps) => ps.map((p) => (p.id === photo?.id ? { ...p, layers } : p)));
  }
  function addLayer(kind: LayerKind) {
    if (!photo) return;
    remember();
    const layer = createLayer(kind, crypto.randomUUID());
    setLayers([...photo.layers, layer]);
    setSelectedId(layer.id);
  }
  function undo() {
    const prev = history.at(-1);
    if (!prev || !photo) return;
    setFuture((f) => [...f, structuredClone(photo.layers)]);
    setHistory((h) => h.slice(0, -1));
    setLayers(prev);
    setSelectedId(null);
  }
  function redo() {
    const next = future.at(-1);
    if (!next || !photo) return;
    setHistory((h) => [...h, structuredClone(photo.layers)]);
    setFuture((f) => f.slice(0, -1));
    setLayers(next);
    setSelectedId(null);
  }
  async function addPhoto(src: string, name: string) {
    setBusy(true);
    try {
      const optimized = await optimizeImage(src);
      const newPhoto = { id: crypto.randomUUID(), name, src: optimized, layers: [] };
      setPhotos((ps) => [...ps, newPhoto]);
      choosePhoto(newPhoto.id);
      setTool("photos");
    } catch {
      setNotice("Não foi possível abrir essa imagem. Tente uma foto JPG, PNG ou WebP.");
    } finally {
      setBusy(false);
    }
  }
  function choosePhoto(id: string) {
    setActiveId(id);
    setSelectedId(null);
    setEditing(null);
    setHistory([]);
    setFuture([]);
  }
  function readFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("Escolha um arquivo de imagem.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string")
        void addPhoto(reader.result, file.name.replace(/\.[^.]+$/, ""));
    };
    reader.readAsDataURL(file);
  }
  async function capture() {
    const video = videoRef.current;
    if (!video || !cameraReady) return;
    const canvas = document.createElement("canvas");
    const size = Math.min(video.videoWidth, video.videoHeight);
    canvas.width = 1080;
    canvas.height = 1080;
    canvas
      .getContext("2d")
      ?.drawImage(
        video,
        (video.videoWidth - size) / 2,
        (video.videoHeight - size) / 2,
        size,
        size,
        0,
        0,
        1080,
        1080,
      );
    setCameraOpen(false);
    await addPhoto(canvas.toDataURL("image/jpeg", 0.8), "Foto da câmera");
  }
  async function exportCard() {
    const board = canvasRef.current;
    if (!board) return;
    setSelectedId(null);
    setEditing(null);
    setBusy(true);
    try {
      await document.fonts.ready;
      await new Promise((resolve) => setTimeout(resolve, 100));
      const url = await toPng(board, {
        width: boardSize,
        height: boardSize,
        pixelRatio: 1080 / boardSize,
        cacheBust: false,
        filter: (node) => !(node instanceof HTMLElement && node.dataset["exportIgnore"] === "true"),
      });
      const link = document.createElement("a");
      link.download = `${photo?.name || "minha-vitrine"}.png`;
      link.href = url;
      link.click();
      setNotice("Seu card foi salvo em PNG, 1080 × 1080.");
    } catch {
      setNotice("Não foi possível salvar a imagem. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  function removePhoto(id: string) {
    if (!window.confirm("Excluir esta foto e suas edições?")) return;
    const remaining = photos.filter((p) => p.id !== id);
    setPhotos(remaining);
    choosePhoto(remaining[0]?.id ?? "");
  }
  return (
    <div className="studio-app">
      <header className="studio-header">
        <a href="/" className="brand">
          <span className="brand-mark">
            <Flower2 size={25} />
          </span>
          vitrine<span className="brand-dot">.</span>
          <span className="brand-studio">studio</span>
        </a>
        <div className="header-center">
          <span className="project-name">
            Minha vitrine <ChevronDown size={14} />
          </span>
          <span className="save-state">
            <Check size={14} />
            {saved ? "Tudo salvo" : "Salvando..."}
          </span>
        </div>
        <Button size="lg" onClick={() => void exportCard()} disabled={busy || !photo}>
          <Download /> <span>Salvar imagem</span>
        </Button>
      </header>
      <div className="studio-layout">
        <nav className="tool-rail" aria-label="Ferramentas">
          {[
            { id: "photos", label: "Suas fotos", icon: Image },
            { id: "text", label: "Texto", icon: Type },
            { id: "shapes", label: "Formas", icon: Shapes },
          ].map((t) => (
            <Button
              key={t.id}
              variant="ghost"
              className={`rail-button ${tool === t.id ? "is-active" : ""}`}
              onClick={() => setTool(t.id)}
            >
              <t.icon size={23} />
              <span>{t.label}</span>
            </Button>
          ))}
          <div className="rail-bottom">
            <Flower2 size={23} />
          </div>
        </nav>
        <aside className="library-panel">
          <div className="panel-title">
            <h2>
              {tool === "photos" ? "Suas fotos" : tool === "text" ? "Adicione texto" : "Formas"}
            </h2>
            {tool === "photos" && <span className="count">{photos.length}</span>}
          </div>
          {tool === "photos" ? (
            <>
              <div className="upload-actions">
                <Button
                  className="photo-upload"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  disabled={busy}
                >
                  <ImagePlus />
                  Adicionar foto
                </Button>
                <Button
                  variant="secondary"
                  className="camera-button"
                  onClick={() => setCameraOpen(true)}
                >
                  <Camera />
                  Usar câmera
                </Button>
              </div>
              <div className="library-label">
                SUA GALERIA
                <span>
                  {photos.length} {photos.length === 1 ? "foto" : "fotos"}
                </span>
              </div>
              <div className="photo-grid">
                {photos.map((p) => (
                  <div className={`photo-item ${photo?.id === p.id ? "chosen" : ""}`} key={p.id}>
                    <Button
                      variant="ghost"
                      className="photo-thumbnail"
                      onClick={() => choosePhoto(p.id)}
                      aria-label={`Abrir ${p.name}`}
                    >
                      <img src={p.src} alt={p.name} />
                      {photo?.id === p.id && (
                        <span className="photo-check">
                          <Check size={13} />
                        </span>
                      )}
                    </Button>
                    <div className="photo-item-caption">
                      <span>{p.id === "example" ? "Foto de exemplo" : p.name}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Excluir foto"
                        aria-label={`Excluir ${p.name}`}
                        onClick={() => removePhoto(p.id)}
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                ))}
                <Button
                  variant="ghost"
                  className="add-photo-tile"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Adicionar outra foto"
                >
                  <Plus size={25} />
                  <span>Nova foto</span>
                </Button>
              </div>
              <div className="library-footer">
                <span className="tiny-dot" />
                Salvo neste navegador
              </div>
            </>
          ) : tool === "text" ? (
            <div className="text-options">
              <Button variant="outline" onClick={() => addLayer("text")}>
                <Plus />
                <Type />
                Adicionar texto
              </Button>
              {["DM Sans", "Playfair Display", "Dancing Script"].map((font) => (
                <Button
                  variant="ghost"
                  className="font-example"
                  key={font}
                  style={{ fontFamily: font }}
                  onClick={() => {
                    addLayer("text");
                    setPhotos((ps) =>
                      ps.map((p) =>
                        p.id === photo?.id
                          ? {
                              ...p,
                              layers: p.layers.map((l, i) =>
                                i === p.layers.length - 1 ? { ...l, font } : l,
                              ),
                            }
                          : p,
                      ),
                    );
                  }}
                >
                  Seu texto aqui
                </Button>
              ))}
            </div>
          ) : (
            <div className="shape-options">
              {[
                { kind: "rectangle", label: "Retângulo", icon: Square },
                { kind: "circle", label: "Círculo", icon: Circle },
                { kind: "line", label: "Linha", icon: Minus },
              ].map((s) => (
                <Button
                  key={s.kind}
                  variant="outline"
                  onClick={() => addLayer(s.kind as LayerKind)}
                >
                  <s.icon size={35} />
                  <span>{s.label}</span>
                </Button>
              ))}
            </div>
          )}
        </aside>
        <main className="workspace">
          <div className="workspace-heading">
            <div>
              <span className="eyebrow">UM TOQUE SEU, UMA VITRINE ÚNICA</span>
              <h1>Crie. Encante. Compartilhe.</h1>
            </div>
            <span className="format-badge">
              <Square size={14} />
              Quadrado · 1:1
            </span>
          </div>
          <div className="canvas-toolbar">
            <div className="canvas-name">
              <span className="canvas-status" />
              {photo?.name || "Sua próxima criação"}
            </div>
            <div className="history-actions">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Desfazer"
                title="Desfazer"
                disabled={!history.length}
                onClick={undo}
              >
                <Undo2 />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Refazer"
                title="Refazer"
                disabled={!future.length}
                onClick={redo}
              >
                <Redo2 />
              </Button>
              <span className="toolbar-divider" />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Limpar edições da foto"
                title="Limpar edições da foto"
                disabled={!photo?.layers.length}
                onClick={() => {
                  if (
                    window.confirm(
                      "Limpar todas as edições desta foto? A foto original será mantida.",
                    )
                  ) {
                    remember();
                    setPhotos((ps) => resetPhotoLayers(ps, photo?.id ?? ""));
                    setSelectedId(null);
                  }
                }}
              >
                <RotateCcw />
              </Button>
            </div>
          </div>
          <div
            className="canvas-area"
            ref={areaRef}
            onClick={() => {
              setSelectedId(null);
              setEditing(null);
            }}
          >
            <div
              className="artboard"
              ref={canvasRef}
              style={{ width: boardSize, height: boardSize }}
              onClick={(e) => e.stopPropagation()}
            >
              {photo ? (
                <>
                  <img
                    className="base-photo"
                    src={photo.src}
                    alt="Foto em edição"
                    draggable={false}
                    onClick={() => {
                      setSelectedId(null);
                      setEditing(null);
                    }}
                  />
                  {photo.layers.map((l) => (
                    <div
                      key={l.id}
                      data-layer={l.id}
                      className={`design-layer layer-${l.kind} ${editing === l.id ? "is-editing" : ""}`}
                      style={
                        {
                          left: l.x * scale,
                          top: l.y * scale,
                          width: l.width * scale,
                          height: l.height * scale,
                          transform: `rotate(${l.rotation}deg)`,
                          opacity: l.opacity,
                          "--layer-color": l.color,
                          fontFamily: l.font,
                          fontSize: l.fontSize * scale,
                          fontWeight: l.bold ? 700 : 400,
                        } as CSSProperties
                      }
                      onPointerDown={() => {
                        if (editing !== l.id) setSelectedId(l.id);
                      }}
                      onDoubleClick={() => {
                        if (l.kind === "text") {
                          remember();
                          setEditing(l.id);
                        }
                      }}
                      contentEditable={editing === l.id}
                      suppressContentEditableWarning
                      onBlur={(e) => {
                        if (editing === l.id) {
                          updateLayer(l.id, { text: e.currentTarget.innerText });
                          setEditing(null);
                        }
                      }}
                    >
                      {l.kind === "text" ? l.text : null}
                    </div>
                  ))}
                </>
              ) : (
                <div className="empty-board">
                  <ImagePlus size={40} />
                  <Button variant="outline" onClick={() => fileRef.current?.click()}>
                    Adicionar foto
                  </Button>
                </div>
              )}
            </div>
            {target && selected && !editing && (
              <Moveable
                ref={moveableRef}
                target={target}
                container={areaRef.current}
                draggable
                resizable
                rotatable
                pinchable
                origin={false}
                keepRatio={selected.kind === "text"}
                throttleDrag={0}
                throttleResize={0}
                throttleRotate={0}
                onDragStart={remember}
                onResizeStart={(e) => {
                  remember();
                  e.set([selected.width * scale, selected.height * scale]);
                }}
                onRotateStart={(e) => {
                  remember();
                  e.set(selected.rotation);
                }}
                onDrag={(e) =>
                  updateLayer(selected.id, {
                    x: (selected.x * scale + (e.delta[0] ?? 0)) / scale,
                    y: (selected.y * scale + (e.delta[1] ?? 0)) / scale,
                  })
                }
                onResize={(e) =>
                  updateLayer(selected.id, {
                    width: Math.max(12, e.width / scale),
                    height: Math.max(8, e.height / scale),
                    x: selected.x + (e.drag.delta[0] ?? 0) / scale,
                    y: selected.y + (e.drag.delta[1] ?? 0) / scale,
                    ...(selected.kind === "text"
                      ? { fontSize: (selected.fontSize * (e.width / scale)) / selected.width }
                      : {}),
                  })
                }
                onRotate={(e) => updateLayer(selected.id, { rotation: e.rotation })}
              />
            )}
          </div>
          <div className="canvas-bottom">
            <span>
              <Square size={13} />
              1080 × 1080 px
            </span>
            <div className="zoom-controls">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Diminuir visualização"
                onClick={() => setZoom((z) => Math.max(50, z - 10))}
              >
                <ZoomOut />
              </Button>
              <span>{zoom}%</span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Aumentar visualização"
                onClick={() => setZoom((z) => Math.min(120, z + 10))}
              >
                <ZoomIn />
              </Button>
            </div>
          </div>
          <div className="quick-add">
            <Button variant="ghost" onClick={() => addLayer("text")} disabled={!photo}>
              <Type />
              Adicionar texto
            </Button>
            <span />
            <Button
              variant="ghost"
              onClick={() => {
                setTool("shapes");
              }}
              disabled={!photo}
            >
              <Shapes />
              Adicionar forma
            </Button>
            <span />
            <Button variant="ghost" onClick={() => fileRef.current?.click()}>
              <ImagePlus />
              Trocar de foto
            </Button>
          </div>
          <div className="workspace-note">
            <Sparkles size={15} />
            <span>Pequenos detalhes. Grandes encantos.</span>
          </div>
        </main>
        <aside className="properties-panel">
          <div className="panel-title">
            <h2>
              {selected
                ? selected.kind === "text"
                  ? "Seu texto"
                  : "Sua forma"
                : "Cada detalhe conta"}
            </h2>
            <Layers size={17} />
          </div>
          {selected ? (
            <div className="properties-content">
              {selected.kind === "text" && (
                <>
                  <label className="field-label">
                    Fonte
                    <select
                      value={selected.font}
                      onChange={(e) => updateStyle({ font: e.target.value })}
                    >
                      {fonts.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                  </label>
                  <div className="font-row">
                    <label className="field-label">
                      Tamanho
                      <input
                        type="number"
                        min="8"
                        max="500"
                        value={Math.round(selected.fontSize)}
                        onChange={(e) =>
                          updateStyle({
                            fontSize: Math.max(8, Math.min(500, Number(e.target.value))),
                          })
                        }
                      />
                    </label>
                    <Button
                      variant={selected.bold ? "secondary" : "outline"}
                      size="icon"
                      aria-label="Negrito"
                      title="Negrito"
                      onClick={() => updateStyle({ bold: !selected.bold })}
                    >
                      <Bold />
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      remember();
                      setEditing(selected.id);
                      requestAnimationFrame(() => target?.focus());
                    }}
                  >
                    <Type />
                    Editar texto
                  </Button>
                </>
              )}
              <label className="field-label">
                {selected.kind === "text" ? "Cor do texto" : "Cor da forma"}
                <div className="color-picker">
                  <input
                    type="color"
                    aria-label="Escolher cor"
                    value={selected.color}
                    onChange={(e) => updateStyle({ color: e.target.value })}
                  />
                  <span>{selected.color.toUpperCase()}</span>
                </div>
              </label>
              <div className="color-swatches">
                {palette.map((color) => (
                  <Button
                    key={color}
                    variant="ghost"
                    className={`color-swatch ${color === selected.color ? "selected-swatch" : ""}`}
                    style={{ "--swatch": color } as CSSProperties}
                    aria-label={`Cor ${color}`}
                    onClick={() => updateStyle({ color })}
                  />
                ))}
              </div>
              <label className="field-label">
                Transparência
                <span className="range-value">{Math.round((1 - selected.opacity) * 100)}%</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round((1 - selected.opacity) * 100)}
                  onChange={(e) => updateStyle({ opacity: 1 - Number(e.target.value) / 100 })}
                />
              </label>
              <label className="field-label">
                Rotação<span className="range-value">{Math.round(selected.rotation)}°</span>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={selected.rotation}
                  onChange={(e) => updateStyle({ rotation: Number(e.target.value) })}
                />
              </label>
              <div className="object-actions">
                <Button
                  variant="outline"
                  title="Duplicar"
                  aria-label="Duplicar item"
                  onClick={() => {
                    if (!photo) return;
                    remember();
                    const copy = {
                      ...selected,
                      id: crypto.randomUUID(),
                      x: selected.x + 30,
                      y: selected.y + 30,
                    };
                    setLayers([...photo.layers, copy]);
                    setSelectedId(copy.id);
                  }}
                >
                  <Copy />
                </Button>
                <Button
                  variant="outline"
                  title="Trazer para frente"
                  aria-label="Trazer para frente"
                  onClick={() => {
                    if (!photo) return;
                    remember();
                    setLayers([...photo.layers.filter((l) => l.id !== selected.id), selected]);
                  }}
                >
                  <ArrowUpToLine />
                </Button>
                <Button
                  variant="outline"
                  title="Excluir item"
                  aria-label="Excluir item"
                  onClick={() => {
                    if (!photo) return;
                    remember();
                    setLayers(photo.layers.filter((l) => l.id !== selected.id));
                    setSelectedId(null);
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          ) : (
            <div className="unselected-panel">
              <div className="detail-illustration">
                <MousePointer2 size={29} />
                <span />
                <span />
              </div>
              <h3>Do seu jeito.</h3>
              <p>Selecione um texto ou uma forma para dar seu toque.</p>
              <div className="detail-separator" />
              <span className="mini-heading">SUA CRIAÇÃO</span>
              <div className="project-detail">
                <Square size={16} />
                <span>Formato quadrado</span>
                <b>1:1</b>
              </div>
              <div className="project-detail">
                <Layers size={16} />
                <span>Textos e formas</span>
                <b>{photo?.layers.length ?? 0}</b>
              </div>
              <div className="saved-note">
                <Check size={15} />
                <span>
                  Suas edições ficam guardadas
                  <br />
                  para você continuar depois.
                </span>
              </div>
            </div>
          )}
          <div className="properties-footer">
            <Flower2 size={18} />
            <span>Feito para a sua vitrine.</span>
          </div>
        </aside>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          readFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={fallbackRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          readFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {notice && (
        <div role="status" className="notice">
          {notice}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Fechar aviso"
            onClick={() => setNotice("")}
          >
            <X />
          </Button>
        </div>
      )}
      {cameraOpen && (
        <div className="camera-overlay">
          <div className="camera-dialog" role="dialog" aria-modal="true" aria-label="Tirar foto">
            <div className="camera-heading">
              <h2>Sua foto, do seu jeito</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Fechar câmera"
                onClick={() => setCameraOpen(false)}
              >
                <X />
              </Button>
            </div>
            <video ref={videoRef} autoPlay muted playsInline />
            {!cameraReady && <p>Abrindo câmera...</p>}
            <Button size="lg" disabled={!cameraReady} onClick={() => void capture()}>
              <Camera />
              Tirar foto
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setCameraOpen(false);
                fileRef.current?.click();
              }}
            >
              <ImagePlus />
              Escolher da galeria
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
