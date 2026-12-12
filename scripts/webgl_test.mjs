// Uji mesin render di WebGL2 SwiftShader sungguhan (Chromium berpaket). Argumen: skala tinggi, daftar frame.
import fs from "node:fs";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import * as esbuild from "esbuild";
const H = Number(process.argv[2] || 960), W = Math.round(H * 9 / 16);
const frames = (process.argv[3] || "1,60,119,160,250,299,435,569,721,840,959,963,1000,1095,1200,1349,1395,1439,1445,1529,1531,1700,1860,2115,2325,2505,2715,2925,3029").split(",").map(Number);
await esbuild.build({ entryPoints: ["scripts/browser_entry.ts"], outfile: "out/browser.js", bundle: true, format: "iife", platform: "browser", logLevel: "error" });
const args = ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"];
const b = await puppeteer.launch({ executablePath: await chromium.executablePath(), headless: "shell", args });
const p = await b.newPage();
const logs = [];
p.on("console", (m) => logs.push(m.type() + ": " + m.text()));
p.on("pageerror", (e) => logs.push("PAGEERROR: " + e.message));
await p.setViewport({ width: W, height: H });
await p.setContent(`<body style="margin:0"><canvas id=c></canvas></body>`);
await p.addScriptTag({ path: "out/browser.js" });
const t0 = Date.now();
const init = await p.evaluate((W, H) => { try { window.world = new window.Acok.World(document.getElementById("c"), W, H); return "ok"; } catch (e) { return "ERR " + e.message; } }, W, H);
console.log("init:", init, `(${Date.now() - t0} ms)`);
if (init !== "ok") { console.log(logs.join("\n")); await b.close(); process.exit(1); }
fs.mkdirSync("out/gl", { recursive: true });
let slow = 0;
for (const f of frames) {
  const t = Date.now();
  const r = await p.evaluate((f) => { try { window.world.draw(f); const c = document.getElementById("c"); return c.toDataURL("image/png"); } catch (e) { return "ERR " + e.message + " " + (e.stack || "").split("\n").slice(0, 3).join(" | "); } }, f);
  const dt = Date.now() - t; slow += dt;
  if (r.startsWith("ERR")) { console.log("frame", f, r); continue; }
  fs.writeFileSync(`out/gl/f${String(f).padStart(4, "0")}.png`, Buffer.from(r.split(",")[1], "base64"));
  console.log(`frame ${f}: ${dt} ms`);
}
console.log(`rata-rata ${(slow / frames.length).toFixed(0)} ms/frame pada ${W}x${H}`);
const errs = logs.filter((l) => !l.startsWith("log") && !/GPU stall|ReadPixels/.test(l));
console.log("log browser:", errs.length ? "\n" + errs.slice(0, 12).join("\n") : "(bersih)");
await b.close();
