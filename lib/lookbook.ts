import { borderColour } from "./cutout";
import { loadImage } from "./image";
import { cutOut } from "./segment";
import type { Garment, Look } from "./types";

export const PAPERS = { Pearl: "#eee6e4", Rose: "#dcc3c1", Sage: "#cbcfc0", Mist: "#ccd2d9" } as const;
export type Paper = keyof typeof PAPERS;

const W = 1080, H = 1350, INK = "#2a141b";
const SERIF = '"Playfair Display Variable", Georgia, serif', SANS = '"Manrope Variable", system-ui, sans-serif';

const layer = (w = W, h = H) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return { c, ctx: c.getContext("2d", { willReadFrequently: true })! };
};

/** Where each piece sits, as x, y, width, height out of 100. */
const PLACES: Record<string, Partial<Record<Garment["category"], number[]>>> = {
  dress: { Dress: [6, 13, 52, 57], Jacket: [54, 16, 40, 32], Shoes: [62, 54, 26, 20], Bag: [62, 38, 24, 16], Accessory: [72, 15, 18, 12] },
  layered: { Jacket: [50, 14, 44, 33], Top: [6, 14, 41, 29], Bottom: [19, 38, 36, 33], Shoes: [62, 54, 26, 19], Bag: [66, 46, 20, 12], Accessory: [4, 47, 16, 11] },
  pair: { Top: [42, 14, 50, 36], Bottom: [6, 28, 42, 42], Shoes: [60, 53, 27, 19], Bag: [50, 74, 20, 14], Accessory: [12, 15, 20, 12] },
};

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
/** The largest size, up to the given one, at which every line fits. */
function fitted(ctx: CanvasRenderingContext2D, text: string, width: number, size: number, maxLines: number) {
  for (; size > 34; size -= 4) {
    ctx.font = `400 ${size}px ${SERIF}`;
    const lines = wrap(ctx, text, width);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= width)) return { lines, size };
  }
  return { lines: wrap(ctx, text, width).slice(0, maxLines), size };
}

/** Draws a look as a magazine cover, with the title standing behind the person. */
export async function lookbookCover(look: Look, items: Garment[], paper: Paper): Promise<Blob> {
  await Promise.all([document.fonts.load(`400 90px ${SERIF}`), document.fonts.load(`500 26px ${SANS}`)]);
  const { c, ctx } = layer(), title = layer();
  ctx.fillStyle = PAPERS[paper];
  ctx.fillRect(0, 0, W, H);

  const picture = look.aiPreview ? await loadImage(look.aiPreview) : undefined;
  let photoCover = false, person: HTMLCanvasElement | undefined, mask: HTMLCanvasElement | undefined;
  let box = { x: 0, y: 0, w: W, h: H };
  if (picture) {
    const small = layer(picture.naturalWidth, picture.naturalHeight);
    small.ctx.drawImage(picture, 0, 0);
    photoCover = Math.min(...borderColour(small.ctx.getImageData(0, 0, small.c.width, small.c.height))) < 232; // a real background, not a white studio
    const cut = await cutOut(small.c).catch(() => undefined);
    if (cut) {
      const px = new Uint8ClampedArray(cut.data);
      // Gaps between arm and body are still white studio, so let the paper colour through there.
      if (!photoCover) for (let i = 0; i < px.length; i += 4) px[i + 3] *= Math.min(1, Math.max(0, (246 - Math.min(px[i], px[i + 1], px[i + 2])) / 22));
      mask = layer(cut.width, cut.height).c;
      mask.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(cut.data), cut.width, cut.height), 0, 0);
      person = small.c;
      small.ctx.putImageData(new ImageData(px, cut.width, cut.height), 0, 0);
    }
    const k = photoCover ? Math.max(W / picture.naturalWidth, H / picture.naturalHeight) : 1240 / picture.naturalHeight;
    const w = picture.naturalWidth * k, h = picture.naturalHeight * k;
    box = photoCover ? { x: (W - w) / 2, y: (H - h) * 0.25, w, h } : { x: W * 0.64 - w / 2, y: 92, w, h };
    if (!photoCover) { ctx.globalCompositeOperation = "multiply"; ctx.filter = "brightness(1.07)"; } // an almost white studio becomes fully white, so no edge shows
    ctx.drawImage(picture, box.x, box.y, box.w, box.h);
    ctx.filter = "none";
    ctx.globalCompositeOperation = "source-over";
  }
  const colour = photoCover ? "#fffaf7" : INK;
  if (photoCover) {
    const shade = ctx.createLinearGradient(0, H * 0.55, 0, H);
    shade.addColorStop(0, "rgb(25 10 15 / 0)"); shade.addColorStop(1, "rgb(25 10 15 / .72)");
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
  }

  // The name goes on its own layer, so the person can stand in front of it.
  title.ctx.fillStyle = colour;
  title.ctx.textAlign = "center";
  title.ctx.font = `400 246px ${SERIF}`;
  title.ctx.letterSpacing = "-9px";
  title.ctx.fillText("StyleLab", W / 2 - 4, 250, W - 90);
  if (mask) {
    title.ctx.globalCompositeOperation = "destination-out";
    title.ctx.drawImage(mask, box.x, box.y, box.w, box.h);
  }
  ctx.drawImage(title.c, 0, 0);
  if (person && !photoCover) ctx.drawImage(person, box.x, box.y, box.w, box.h); // keeps white clothes white

  if (!picture) {
    const has = (k: Garment["category"]) => items.some((g) => g.category === k);
    const places = PLACES[has("Dress") ? "dress" : has("Jacket") ? "layered" : "pair"];
    for (const g of items) {
      const p = places[g.category];
      if (!p) continue;
      const [x, y, w, h] = [p[0] * W, p[1] * H, p[2] * W, p[3] * H].map((v) => v / 100);
      const img = await loadImage(g.image), k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      ctx.save();
      ctx.shadowColor = "rgb(50 20 30 / .24)"; ctx.shadowBlur = 26; ctx.shadowOffsetY = 14;
      ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
      ctx.restore();
    }
  }

  // Look name, pieces and colours, from the bottom up.
  const left = 60, column = picture ? 400 : 640;
  ctx.fillStyle = colour;
  let y = H - 64;
  if (look.aiPreview) { ctx.font = `500 20px ${SANS}`; ctx.fillText("Picture made with AI", left, y); y -= 46; }
  items.slice(0, 6).forEach((g, i) => {
    ctx.fillStyle = g.colour; ctx.fillRect(left + i * 44, y - 30, 34, 34);
    ctx.strokeStyle = photoCover ? "rgb(255 255 255 / .6)" : "rgb(42 20 27 / .25)"; ctx.strokeRect(left + i * 44, y - 30, 34, 34);
  });
  y -= 66;
  ctx.fillStyle = colour;
  ctx.font = `500 25px ${SANS}`;
  for (const line of items.map((g) => g.name).reverse().flatMap((n) => wrap(ctx, n, column).reverse())) { ctx.fillText(line, left, y); y -= 36; }
  y -= 22;
  const name = fitted(ctx, look.name, column, picture ? 92 : 96, 4);
  ctx.font = `400 ${name.size}px ${SERIF}`;
  ctx.letterSpacing = "-2px";
  for (const line of [...name.lines].reverse()) { ctx.fillText(line, left - 4, y); y -= name.size * 1.04; }
  ctx.letterSpacing = "0px";

  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("The cover couldn't be made."))), "image/png"));
}
