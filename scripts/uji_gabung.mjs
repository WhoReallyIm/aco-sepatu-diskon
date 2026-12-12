// Uji gabung.mjs tanpa Remotion: potongan video sintetis kecil (encode sama) + audio penanda. Hasil gabungan harus
// berisi 3.030 frame / 101,000 dtk, tanpa nada 1000 Hz (bagian bocor), dengan nada 2000 Hz tepat di titik potong.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { load } from "./shim.mjs";
import { SR, dB, markerSamples, readWav, writeWav } from "./audio_lib.mjs";

const E = await load("scripts/entry.ts", "out/entry.mjs");
const run = (bin, args) => execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
fs.rmSync("out/uji_gabung", { recursive: true, force: true });
fs.mkdirSync("out/uji_gabung/chunks", { recursive: true });
const ranges = JSON.parse(run("node", ["scripts/bagi.mjs", "6"]));
for (const r of ranges) {
  const n = r.to - r.from + 1;
  const name = `out/uji_gabung/chunks/chunk-${String(r.from).padStart(4, "0")}-${String(r.to).padStart(4, "0")}.mp4`;
  run("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `testsrc2=size=90x160:rate=30`, "-frames:v", String(n), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-video_track_timescale", "90000", "-an", name]);
}
writeWav("out/uji_gabung/marker.wav", markerSamples(105, E.AUDIO_CUT_FROM_SEC, E.AUDIO_CUT_TO_SEC));
run("ffmpeg", ["-y", "-loglevel", "error", "-i", "out/uji_gabung/marker.wav", "-q:a", "2", "out/uji_gabung/marker.mp3"]);
console.log(run("node", ["scripts/gabung.mjs", "out/uji_gabung/chunks", "out/uji_gabung/marker.mp3", "out/uji_gabung/final.mp4"]).trim());
run("ffmpeg", ["-y", "-loglevel", "error", "-i", "out/uji_gabung/final.mp4", "-vn", "-ac", "1", "-ar", String(SR), "-f", "wav", "out/uji_gabung/final.wav"]);
const o = readWav("out/uji_gabung/final.wav");
const cut = E.AUDIO_CUT_FROM_FRAME / E.FPS; // detik pada keluaran
const rows = [
  ["440 Hz sebelum potong", dB(o, 440, cut - 3, cut - 0.1), (v) => v > -20],
  ["440 Hz sesudah potong", dB(o, 440, cut + 0.6, cut + 3), (v) => v > -20],
  ["1000 Hz di seluruh keluaran", Math.max(dB(o, 1000, 0.5, cut - 0.1), dB(o, 1000, cut + 0.05, 100)), (v) => v < -45],
  ["2000 Hz sebelum potong", dB(o, 2000, cut - 1, cut - 0.1), (v) => v < -45],
  [`2000 Hz tepat sesudah potong (${(cut + 0.05).toFixed(2)}–${(cut + 0.45).toFixed(2)} dtk)`, dB(o, 2000, cut + 0.05, cut + 0.45), (v) => v > -20],
  ["2000 Hz sesudahnya", dB(o, 2000, cut + 0.6, 100), (v) => v < -45],
];
let bad = 0;
for (const [n, v, ok] of rows) { const p = ok(v); if (!p) bad++; console.log(`${p ? "OK   " : "GAGAL"} ${v.toFixed(1).padStart(7)} dB  ${n}`); }
process.exit(bad ? 1 : 0);
