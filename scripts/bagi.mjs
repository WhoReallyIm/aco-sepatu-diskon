// Membagi 3.030 frame menjadi N potongan berbobot biaya render (frame ber-DOF ~3x lebih mahal, dissolve 2 lapisan).
// Keluaran: JSON larik {from,to} (inklusif, sesuai --frames=a-b Remotion). Pakai: node scripts/bagi.mjs [N=6]
import { load } from "./shim.mjs";

const N = Math.max(1, parseInt(process.argv[2] ?? "6", 10) || 6);
const E = await load("scripts/entry.ts", "out/entry.mjs");
const cost = (f) => {
  const shot = E.shotAt(f);
  const dissolve = E.DISSOLVES.some((d) => f >= d.from && f < d.to);
  return (shot.dof(f) > 0.5 ? 3 : 1) * (dissolve ? 2 : 1);
};
const total = Array.from({ length: E.TOTAL_FRAMES }, (_, f) => cost(f)).reduce((a, b) => a + b, 0);
const out = [];
let from = 0;
let acc = 0;
for (let f = 0; f < E.TOTAL_FRAMES; f++) {
  acc += cost(f);
  if (acc >= (total * (out.length + 1)) / N || f === E.TOTAL_FRAMES - 1) {
    out.push({ from, to: f });
    from = f + 1;
    if (out.length === N) break;
  }
}
out[out.length - 1].to = E.TOTAL_FRAMES - 1;
process.stdout.write(JSON.stringify(out));
