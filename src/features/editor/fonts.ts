import bella from "@/assets/fonts/bella-elegante.otf.asset.json";
import billion from "@/assets/fonts/billion-dreams.ttf.asset.json";
import birds from "@/assets/fonts/birds-of-paradise.ttf.asset.json";
import chapter from "@/assets/fonts/chapter-twelve.otf.asset.json";
import cream from "@/assets/fonts/cream-cake.otf.asset.json";
import valentina from "@/assets/fonts/hello-valentina.ttf.asset.json";
import muthiara from "@/assets/fonts/muthiara.otf.asset.json";
import philanthropy from "@/assets/fonts/philanthropy.ttf.asset.json";
import spooky from "@/assets/fonts/spooky-pumpkins.ttf.asset.json";

const custom = [
  ["Bella Elegante", bella.url],
  ["Billion Dreams", billion.url],
  ["Birds of Paradise", birds.url],
  ["Chapter Twelve", chapter.url],
  ["Cream Cake", cream.url],
  ["Hello Valentina", valentina.url],
  ["Muthiara", muthiara.url],
  ["Philanthropy", philanthropy.url],
  ["Spooky Pumpkins", spooky.url],
] as const;

export const fonts = [
  "DM Sans",
  "Playfair Display",
  "Dancing Script",
  "Arial",
  "Georgia",
  ...custom.map(([name]) => name),
];

export const fontFaceCss = custom
  .map(([name, url]) => `@font-face{font-family:"${name}";src:url("${url}");font-display:swap;}`)
  .join("\n");
