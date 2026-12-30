import type { Pixels } from "./cutout";

/**
 * Finds the main subject of a picture with U²-Net-p, a 4.6 MB neural network.
 * It runs in the browser through WebAssembly, so the picture is never uploaded.
 */
const SIZE = 320;
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

type Ort = typeof import("onnxruntime-web/wasm");
let loading: Promise<{ ort: Ort; session: import("onnxruntime-web/wasm").InferenceSession }> | undefined;

function load() {
  loading ??= (async () => {
    const ort = await import("onnxruntime-web/wasm");
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = { wasm: "/ort/ort-wasm-simd-threaded.wasm" };
    return { ort, session: await ort.InferenceSession.create("/models/u2netp.onnx") };
  })().catch((e) => { loading = undefined; throw e; });
  return loading;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return { c, ctx: c.getContext("2d", { willReadFrequently: true })! };
}

/** 0–255 for every pixel of a 320 × 320 version of the picture. */
async function subjectMask(source: HTMLCanvasElement): Promise<Uint8ClampedArray> {
  const { ort, session } = await load();
  const { ctx } = canvas(SIZE, SIZE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, SIZE, SIZE);
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  const n = SIZE * SIZE, input = new Float32Array(n * 3);
  let max = 1;
  for (let i = 0; i < data.length; i++) if (i % 4 !== 3 && data[i] > max) max = data[i];
  for (let p = 0; p < n; p++) for (let k = 0; k < 3; k++) input[k * n + p] = (data[p * 4 + k] / max - MEAN[k]) / STD[k];
  const out = await session.run({ [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]) });
  const raw = out[session.outputNames[0]].data as Float32Array;
  let lo = Infinity, hi = -Infinity;
  for (const v of raw) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const mask = new Uint8ClampedArray(n);
  for (let p = 0; p < n; p++) mask[p] = ((raw[p] - lo) / (hi - lo || 1)) * 255;
  return mask;
}

/** Keeps the biggest shape and anything at least 12% of its size, such as the second shoe of a pair. */
export function keepMainShapes(mask: Uint8ClampedArray, width: number): Uint8ClampedArray {
  const label = new Int32Array(mask.length), sizes = [0];
  for (let s = 0; s < mask.length; s++) {
    if (label[s] || mask[s] < 128) continue;
    const id = sizes.length, stack = [s];
    let size = 0;
    label[s] = id;
    while (stack.length) {
      const p = stack.pop()!, x = p % width;
      size++;
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width])
        if (q >= 0 && q < mask.length && !label[q] && mask[q] >= 128) { label[q] = id; stack.push(q); }
    }
    sizes.push(size);
  }
  const biggest = Math.max(...sizes);
  const good = (p: number) => label[p] > 0 && sizes[label[p]] >= biggest * 0.12;
  // Soft edge pixels stay when they touch a kept shape.
  return mask.map((v, p) => (good(p) || good(p - 1) || good(p + 1) || good(p - width) || good(p + width) ? v : 0));
}

/** Removes the background of a clothing photo. */
export async function cutOut(source: HTMLCanvasElement): Promise<Pixels> {
  const { width, height } = source;
  const mask = keepMainShapes(await subjectMask(source), SIZE);
  const small = canvas(SIZE, SIZE), big = canvas(width, height);
  const m = small.ctx.createImageData(SIZE, SIZE);
  for (let p = 0; p < mask.length; p++) m.data[p * 4 + 3] = mask[p];
  small.ctx.putImageData(m, 0, 0);
  big.ctx.imageSmoothingQuality = "high";
  big.ctx.drawImage(small.c, 0, 0, width, height);
  const alpha = big.ctx.getImageData(0, 0, width, height).data;
  const px = source.getContext("2d")!.getImageData(0, 0, width, height);
  // Tighten the outline a little so none of the old background shows as a rim.
  for (let i = 3; i < px.data.length; i += 4) px.data[i] = Math.max(0, Math.min(255, (alpha[i] - 115) * 2.4));
  return { data: px.data, width, height };
}

