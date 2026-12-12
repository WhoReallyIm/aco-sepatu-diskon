// Penjaga "layar 100% bersih": gagal bila kode di src/ memakai API penggambar/penyaji teks, atau komposisi
// memuat elemen DOM selain <canvas> dan trek audio. Komentar diabaikan.
import fs from "node:fs";
import path from "node:path";

const FORBIDDEN_API = [
  /\bfillText\b/, /\bstrokeText\b/, /\bmeasureText\b/, /\.font\s*=/, /\bcreateTextNode\b/, /\binnerText\b/, /\btextContent\b/, /\binnerHTML\b/,
  /\bFontFace\b/, /\bloadFont\b/, /@remotion\/captions/, /@remotion\/google-fonts/, /\bSubtitle/, /\bCaption/,
];
const FORBIDDEN_JSX = /<\s*(div|span|p|h[1-6]|text|label|button|img|svg|pre|code|a|li|ul)\b/;
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
  }
})("src");

const fails = [];
for (const f of files) {
  const code = stripComments(fs.readFileSync(f, "utf8"));
  for (const re of FORBIDDEN_API) if (re.test(code)) fails.push(`${f}: API teks terlarang ${re}`);
  if (f.endsWith(".tsx") && FORBIDDEN_JSX.test(code)) fails.push(`${f}: elemen DOM selain canvas (${FORBIDDEN_JSX.exec(code)[0]})`);
  if (f.endsWith(".tsx")) {
    // teks mentah di antara tag JSX, mis. >Halo<
    for (const m of code.matchAll(/>\s*([^<>{}\n]*[A-Za-z0-9][^<>{}\n]*)\s*</g)) fails.push(`${f}: teks mentah di JSX: "${m[1].trim()}"`);
  }
}
const acok = fs.readFileSync("src/Acok.tsx", "utf8");
if (!/<canvas\b/.test(acok)) fails.push("src/Acok.tsx: tidak ada <canvas>");
console.log(`layar bersih: ${files.length} berkas src/ diperiksa`);
console.log(`GAGAL (${fails.length}):`);
fails.forEach((x) => console.log(" -", x));
process.exit(fails.length ? 1 : 0);
