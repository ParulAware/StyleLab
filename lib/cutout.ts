/**
 * Removes a plain background without any AI model.
 *
 * Starts from the edge of the picture and spreads inwards for as long as pixels
 * look like the background, so colours inside the garment are left alone.
 */
export interface Pixels { data: Uint8ClampedArray; width: number; height: number }

type RGB = [number, number, number];

const distance = (d: Uint8ClampedArray, i: number, c: RGB) => {
  const r = d[i] - c[0], g = d[i + 1] - c[1], b = d[i + 2] - c[2];
  return Math.sqrt(0.3 * r * r + 0.59 * g * g + 0.11 * b * b);
};

/** The median colour of the border, which ignores a sleeve touching one edge. */
export function borderColour({ data, width, height }: Pixels): RGB {
  const ch: number[][] = [[], [], []];
  const add = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    for (let k = 0; k < 3; k++) ch[k].push(data[i + k]);
  };
  for (let x = 0; x < width; x++) { add(x, 0); add(x, height - 1); }
  for (let y = 0; y < height; y++) { add(0, y); add(width - 1, y); }
  return ch.map((c) => c.sort((a, b) => a - b)[c.length >> 1]) as RGB;
}

export function removeBackground(src: Pixels, tolerance = 28): Pixels {
  const { width, height } = src;
  const data = new Uint8ClampedArray(src.data);
  const bg = borderColour(src);
  const isBg = new Uint8Array(width * height);
  const stack: number[] = [];

  const visit = (p: number) => {
    if (!isBg[p] && (data[p * 4 + 3] < 10 || distance(data, p * 4, bg) <= tolerance)) {
      isBg[p] = 1;
      stack.push(p);
    }
  };
  for (let x = 0; x < width; x++) { visit(x); visit((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { visit(y * width); visit(y * width + width - 1); }
  while (stack.length) {
    const p = stack.pop()!, x = p % width;
    if (x > 0) visit(p - 1);
    if (x < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p < width * (height - 1)) visit(p + width);
  }

  for (let p = 0; p < isBg.length; p++) {
    if (isBg[p]) { data[p * 4 + 3] = 0; continue; }
    // Soften the outline: the more background neighbours, the more see-through.
    const x = p % width;
    const n =
      (x > 0 ? isBg[p - 1] : 0) + (x < width - 1 ? isBg[p + 1] : 0) +
      (p >= width ? isBg[p - width] : 0) + (p < width * (height - 1) ? isBg[p + width] : 0);
    if (n) data[p * 4 + 3] = Math.round(data[p * 4 + 3] * (1 - n * 0.22));
  }
  return { data, width, height };
}

/** Smallest box that holds every visible pixel, or null if nothing is left. */
export function visibleBox({ data, width, height }: Pixels) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** The most common colour among visible pixels, in 16-step buckets. */
export function mainColour({ data }: Pixels): RGB {
  const buckets = new Map<number, [number, number, number, number]>();
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 200) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const b = buckets.get(key) ?? [0, 0, 0, 0];
    b[0] += data[i]; b[1] += data[i + 1]; b[2] += data[i + 2]; b[3]++;
    buckets.set(key, b);
  }
  let best: [number, number, number, number] = [128, 128, 128, 1], count = 0;
  for (const b of buckets.values()) if (b[3] > count) { best = b; count = b[3]; }
  return [best[0] / best[3], best[1] / best[3], best[2] / best[3]];
}
