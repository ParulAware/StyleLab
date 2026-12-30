import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "@gradio/client";
import { SHAREABLE_KEY, tryOnPrompt, type Item } from "@/lib/outfit";
import { CATEGORIES } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4_000_000, LONG_SIDE = 1024;
const LOCAL = process.env.NODE_ENV === "development";
const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Tells the page whether AI try-on is set up. Never returns the token. */
export async function GET() {
  return Response.json({ enabled: Boolean(process.env.HF_TOKEN), local: LOCAL });
}

/**
 * While running on your own computer, results for the built-in models and sample clothes are added
 * to the project. They're published with it, so visitors see real try-ons without needing a token.
 */
async function keepInProject(key: string, picture: Buffer) {
  const dir = path.join(process.cwd(), "public", "tryons"), index = path.join(dir, "index.json");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${key}.webp`), picture);
  const list: string[] = JSON.parse(await readFile(index, "utf8").catch(() => "[]"));
  if (!list.includes(key)) await writeFile(index, JSON.stringify([...list, key].sort(), null, 1));
}

function readItems(text: unknown): Item[] | null {
  try {
    const list = JSON.parse(String(text));
    const ok = Array.isArray(list) && list.length > 0 && list.length <= 6 && list.every((i) => typeof i?.name === "string" && CATEGORIES.includes(i.category) && Number.isFinite(i.aspect));
    return ok ? list : null;
  } catch { return null; }
}

/** Dresses one person in a whole outfit with the FLUX.2 [klein] 4B image model. */
export async function POST(req: Request) {
  const token = process.env.HF_TOKEN?.trim();
  if (!token) return fail("AI try-on isn't set up yet.", 503);

  const form = await req.formData().catch(() => null);
  const pictures = [form?.get("person"), ...(form?.getAll("garment") ?? [])].filter((p): p is File => p instanceof Blob);
  const items = readItems(form?.get("items")), key = String(form?.get("key") ?? "");
  if (!items || pictures.length !== items.length + 1) return fail("A photo and at least one item are needed.", 400);
  if (pictures.some((p) => p.size > MAX_BYTES)) return fail("One of the pictures is too large.", 413);

  // The model wants sides that are multiples of 16.
  const aspect = Math.min(3, Math.max(0.5, Number(form?.get("aspect")) || 1.5));
  const side = (n: number) => Math.max(256, Math.round(n / 16) * 16);
  const height = aspect >= 1 ? LONG_SIDE : side(LONG_SIDE * aspect), width = aspect >= 1 ? side(LONG_SIDE / aspect) : LONG_SIDE;

  try {
    const space = await Client.connect(process.env.AI_SPACE || "black-forest-labs/FLUX.2-klein-4B", { token: token as `hf_${string}` });
    const result = await space.predict("/infer", {
      prompt: tryOnPrompt(items, form?.get("model") === "true"),
      input_images: pictures.map((image) => ({ image, caption: null })),
      mode_choice: "Distilled (4 steps)",
      seed: Math.abs(Math.trunc(Number(form?.get("seed")))) % 1_000_000 || 42,
      randomize_seed: false,
      width,
      height,
      num_inference_steps: 4,
      guidance_scale: 1,
      prompt_upsampling: false,
    });
    const url = (result.data as { url?: string }[])[0]?.url;
    if (!url) return fail("The AI didn't return a picture. Try again.", 502);
    // Only the Space itself may see the token (a private Space needs it to hand over the file).
    const sameSpace = space.config?.root && new URL(url).origin === new URL(space.config.root).origin;
    const picture = await fetch(url, { headers: sameSpace ? { Authorization: `Bearer ${token}` } : {} });
    if (!picture.ok) return fail("The AI picture couldn't be downloaded. Try again.", 502);
    const bytes = Buffer.from(await picture.arrayBuffer());
    if (LOCAL && SHAREABLE_KEY.test(key)) await keepInProject(key, bytes).catch((e) => console.error("Couldn't add the result to the project:", e));
    return new Response(bytes, { headers: { "Content-Type": picture.headers.get("content-type") ?? "image/webp", "Cache-Control": "no-store" } });
  } catch (e) {
    const message = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e);
    console.error("AI try-on failed:", message);
    if (/quota|exceeded|limit/i.test(message)) return fail("Today's free AI tries are used up. They come back within 24 hours. Outfits you've already made still open.", 429);
    if (/401|403|unauthor|invalid.*token|credential/i.test(message)) return fail("Hugging Face didn't accept the token. Run “Set up AI” again with a new one.", 502);
    return fail("The AI couldn't be reached. It may be busy, so try again in a minute.", 502);
  }
}
