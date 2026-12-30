import { mainColour, removeBackground, visibleBox, type Pixels } from "./cutout";
import { cutOut } from "./segment";
import { rgbToHex } from "./colour";

export async function loadImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new Error("That file couldn't be opened as a picture. Try a JPG or PNG.");
  } finally {
    // The decoded image stays usable after its address is released.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

function canvasOf(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return { c, ctx: c.getContext("2d", { willReadFrequently: true })! };
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("The picture couldn't be saved."))), type, q));

/** Shrinks a photo and removes hidden data such as its GPS location. */
export async function preparePhoto(file: Blob, max = 1600, quality = 0.9) {
  const img = await loadImage(file);
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const { c, ctx } = canvasOf(img.naturalWidth * k, img.naturalHeight * k);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return { image: await toBlob(c, "image/jpeg", quality), aspect: c.height / c.width };
}

export async function prepareGarment(file: Blob, removeBg: boolean) {
  const img = await loadImage(file);
  const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  const { c, ctx } = canvasOf(img.naturalWidth * k, img.naturalHeight * k);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  let px: Pixels = ctx.getImageData(0, 0, c.width, c.height);
  if (removeBg) {
    const original = px;
    px = await cutOut(c).catch(() => removeBackground(original)); // simple method if the model can't load
  }
  const box = visibleBox(px);
  if (!box || box.w * box.h < c.width * c.height * 0.01) return null;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(px.data), px.width, px.height), 0, 0);
  const out = canvasOf(box.w, box.h);
  out.ctx.drawImage(c, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  return { image: await toBlob(out.c, "image/webp", 0.9), aspect: box.h / box.w, colour: rgbToHex(...mainColour(px)) };
}

/** The AI model expects a normal product photo, so see-through areas become white. */
export async function onWhite(blob: Blob) {
  const img = await loadImage(blob);
  const { c, ctx } = canvasOf(img.naturalWidth + 80, img.naturalHeight + 80);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 40, 40);
  return toBlob(c, "image/jpeg", 0.92);
}
