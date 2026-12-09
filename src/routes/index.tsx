import { createFileRoute } from "@tanstack/react-router";
import Editor from "@/features/editor/Editor";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vitrine Studio — Crie seu card" },
      {
        name: "description",
        content:
          "Crie cards quadrados para sua vitrine com suas fotos, textos e formas. Suas edições ficam salvas neste navegador.",
      },
      { property: "og:title", content: "Vitrine Studio — Crie seu card" },
      {
        property: "og:description",
        content: "Suas fotos, seu estilo. Crie e salve imagens para sua vitrine.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Editor,
});
