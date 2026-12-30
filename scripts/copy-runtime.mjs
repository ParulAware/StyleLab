// Puts the runtime for the background-removal model where the browser can load it.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/ort", { recursive: true });
copyFileSync("node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm", "public/ort/ort-wasm-simd-threaded.wasm");
