import { defineConfig } from "vitest/config";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
export default defineConfig({ root, resolve: { alias: { "@": root } }, test: { include: ["evaluation/*.eval.ts"] } });
