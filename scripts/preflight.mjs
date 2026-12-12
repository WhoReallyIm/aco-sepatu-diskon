// Pra-cek audio: public/audio/vo_acok.mp3 harus ada dan cukup panjang untuk dua segmen audio (titik potong 00:52–00:53).
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { load } from "./shim.mjs";

const E = await load("scripts/entry.ts", "out/entry.mjs");
const file = "public/audio/" + E.AUDIO_SRC.split("/").pop();
if (!fs.existsSync(file)) {
  console.log(`GAGAL: ${file} tidak ditemukan. Taruh voice-over di sana (nama persis vo_acok.mp3), lalu commit.`);
  process.exit(1);
}
const bin = process.platform === "win32" ? "node_modules/.bin/remotion.cmd" : "node_modules/.bin/remotion";
let dur;
try {
  dur = parseFloat(execFileSync(bin, ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file], { encoding: "utf8" }).trim());
} catch (e) {
  console.log("GAGAL: ffprobe tidak bisa membaca audio:", e.message);
  process.exit(1);
}
const min = E.AUDIO_SOURCE_MIN_FRAMES / E.FPS;
console.log(`audio: ${file}, durasi ${dur.toFixed(2)} dtk; dibutuhkan >= ${min.toFixed(2)} dtk`);
console.log(`titik potong: audio A berhenti di ${E.AUDIO_CUT_FROM_SEC.toFixed(2)} dtk, audio B dilanjutkan dari ${E.AUDIO_CUT_TO_SEC.toFixed(2)} dtk (startFrom=${E.AUDIO_B.startFrom})`);
if (!Number.isFinite(dur) || dur < min - 0.05) {
  console.log(`GAGAL: audio terlalu pendek (${dur.toFixed(2)} < ${min.toFixed(2)} dtk). Segmen B akan kehabisan suara sebelum video selesai.`);
  process.exit(1);
}
console.log("preflight audio OK");
