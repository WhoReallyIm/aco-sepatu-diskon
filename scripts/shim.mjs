// Shim Canvas2D headless untuk menjalankan toon.ts di Node (tanpa browser).
import fs from "node:fs";
import * as nc from "@napi-rs/canvas";
globalThis.Path2D = nc.Path2D;
globalThis.document = { createElement: () => nc.createCanvas(600, 1000) };
export const { createCanvas } = nc;
export async function load(ts, out) {
  fs.mkdirSync("out", { recursive: true });
  const esbuild = await import("esbuild");
  await esbuild.build({ entryPoints: [ts], outfile: out, bundle: true, format: "esm", platform: "node", logLevel: "error" });
  return import("file://" + process.cwd() + "/" + out + "?t=" + Date.now());
}
export function renderCard(mod, pose) {
  const cv = createCanvas(600, 1000);
  const ctx = cv.getContext("2d");
  mod.drawCharacter(ctx, pose);
  return cv;
}
