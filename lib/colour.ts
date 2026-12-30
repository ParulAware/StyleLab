export interface HSL { h: number; s: number; l: number }

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number) {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

export function hexToHsl(hex: string): HSL {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

/** Black, white, grey, beige and navy go with almost anything. */
export function isNeutral({ h, s, l }: HSL) {
  const beige = h > 15 && h < 60 && s < 0.5 && l > 0.6;
  const navy = h > 200 && h < 250 && l < 0.35;
  return s < 0.15 || l < 0.14 || l > 0.92 || beige || navy;
}

/** 0 (clash) to 1 (works well), from the distance between two hues. */
export function harmony(a: string, b: string) {
  const x = hexToHsl(a), y = hexToHsl(b);
  if (isNeutral(x) || isNeutral(y)) return 0.9;
  const gap = Math.abs(x.h - y.h);
  const d = Math.min(gap, 360 - gap);
  if (d <= 35) return 1; // same colour family
  if (d >= 150) return 0.8; // opposite colours
  return 0.35;
}

/** Rough visual distance between two colours, 0 (same) to about 1. */
export function colourGap(a: string, b: string) {
  const x = hexToRgb(a), y = hexToRgb(b);
  return Math.sqrt(0.3 * (x[0] - y[0]) ** 2 + 0.59 * (x[1] - y[1]) ** 2 + 0.11 * (x[2] - y[2]) ** 2) / 255;
}
