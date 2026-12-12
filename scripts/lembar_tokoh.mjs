// Lembar tokoh Tahap 2: tinggi + tampak, 15 ekspresi, pose per segmen, siklus mulut.
// Label hanya untuk lembar periksa (bukan video; layar video tetap 100% bersih).
import fs from "node:fs";
import { load, renderCard, createCanvas } from "./shim.mjs";
const T = await load("src/persimpangan/toon.ts", "out/toon_new.mjs");
const BG = "#c9d1de", FG = "#241726";
const NAMA = { aco: "Aco'", ayah: "Ayah", penjual: "Penjual" };
const FACES = Object.keys(T.FACES);
const save = (cv, f) => fs.writeFileSync("out/" + f, cv.toBuffer("image/png"));
const text = (c, s, x, y, px = 18, col = FG, al = "left") => { c.fillStyle = col; c.font = `bold ${px}px sans-serif`; c.textAlign = al; c.fillText(s, x, y); };
function bbox(cv) { const d = cv.getContext("2d").getImageData(0,0,600,1000).data; let y0=1e9,y1=-1;
  for (let y=0;y<1000;y++) for (let x=0;x<600;x++) if (d[(y*600+x)*4+3]>40){ if(y<y0)y0=y; if(y>y1)y1=y; } return {y0,y1,h:y1-y0}; }
const P = (who, o) => ({ who, view: "depan", action: "berdiri", face: "tenang", ...o });

// ── 1. tinggi relatif + empat tampak ──
{
  const W = 1500, H = 1560, cv = createCanvas(W, H), c = cv.getContext("2d");
  c.fillStyle = BG; c.fillRect(0,0,W,H);
  text(c, "1. Tinggi relatif (Ayah = 1,70 m = 800 px) dan empat tampak", 30, 38, 26);
  const base = 560, pxm = 800/1.7*0.62; // skala tampil 0.62
  [0.5,1,1.5].forEach(m => { const y = base - m*pxm; c.fillStyle="#241726"; c.globalAlpha=.25; c.fillRect(30,y,W-60,2); c.globalAlpha=1; text(c, m.toFixed(1)+" m", 36, y-6, 16); });
  c.fillRect(30, base+3, W-60, 3);
  const ids = ["aco","ayah","penjual"];
  const hts = {};
  ids.forEach((w,i) => {
    const card = renderCard(T, P(w, {}));
    hts[w] = bbox(card).h;
    c.drawImage(card, 0, 0, 600, 1000, 330+i*330-186, base-(975*0.62), 372, 620);
    text(c, `${NAMA[w]}  ${(1.7*hts[w]/782).toFixed(2)} m`, 330+i*330, base+34, 20, FG, "center");
  });
  // tampak
  const views = ["depan","serong","samping","belakang"];
  ids.forEach((w,r) => views.forEach((v,i) => {
    const card = renderCard(T, P(w, { view: v }));
    const x = 40 + i*360, y = 650 + r*285;
    c.drawImage(card, 100, 180, 400, 820, x, y, 196, 280);
    text(c, `${NAMA[w]} - ${v}`, x+98, y+296, 14, FG, "center");
  }));
  save(cv, "lembar_01_tinggi_dan_tampak.png");
  console.log("tinggi px", JSON.stringify(hts));
}

// ── 2. ekspresi ──
{
  const cw = 190, ch = 200, cols = 8, rows = 2, bh = 30;
  const W = cols*cw+20, H = 3*(rows*ch+bh)+50, cv = createCanvas(W, H), c = cv.getContext("2d");
  c.fillStyle = BG; c.fillRect(0,0,W,H);
  text(c, "2. Lima belas ekspresi (mata + alis + mulut) per tokoh. Baru: kesal (mulut mengerucut)", 10, 24, 20);
  ["aco","ayah","penjual"].forEach((w,r) => {
    const y0 = 44 + r*(rows*ch+bh);
    text(c, NAMA[w], 10, y0+20, 20);
    FACES.forEach((f,i) => {
      const card = renderCard(T, P(w, { face: f, view: "depan" }));
      const bb = bbox(card);
      const col = i%cols, row = Math.floor(i/cols);
      const x = 10+col*cw, y = y0+bh+row*ch;
      c.drawImage(card, 150, bb.y0-14, 300, 270, x, y, cw-8, (cw-8)*0.9);
      text(c, f, x+(cw-8)/2, y+ch-12, 15, f==="kesal"?"#a8452f":FG, "center");
    });
  });
  save(cv, "lembar_02_ekspresi.png");
}

// ── 3. pose per segmen ──
const POSES = [
  ["S02 Aco' jalan mendekat", P("aco",{view:"serong",action:"jalan",phase:.25,face:"netral"})],
  ["S02 Aco' rem mendadak", P("aco",{view:"serong",lean:9,face:"kaget"})],
  ["S02 Aco' tempel kaca (rim emas)", P("aco",{view:"serong",gesture:"tempel_kaca",face:"kaget",rim:"#ffd59a"})],
  ["S04 Aco' tarik baju + tunjuk, merengek", P("aco",{view:"serong",gesture:["tarik_baju","tunjuk"],face:"fokus",mouth:T.talkMouth("acoRengek",7)})],
  ["S05 Aco' bahu merosot (menyesal)", P("aco",{view:"depan",slump:.7,face:"menyesal"})],
  ["S06 Aco' jalan, saku, kesal", P("aco",{view:"samping",action:"jalan",phase:.2,gesture:"saku",slump:.8,face:"kesal"})],
  ["S06 Aco' menendang kerikil", P("aco",{view:"samping",gesture:["saku","tendang"],slump:.6,face:"kesal"})],
  ["S08 Aco' duduk kaget", P("aco",{view:"serong",action:"duduk_kursi",face:"sadar"})],
  ["S09 Aco' tanya + tunjuk kotak", P("aco",{view:"serong",action:"duduk_kursi",gesture:"tunjuk",face:"fokus",mouth:T.talkMouth("acoTanya",5)})],
  ["S10 Aco' mendengar, pangku", P("aco",{view:"serong",action:"duduk_kursi",gesture:"pangku",face:"tenang",slump:.3})],
  ["S11 Aco' peluk kotak, angguk", P("aco",{view:"serong",action:"duduk_kursi",gesture:"peluk_kotak",face:"tenang",nod:.6})],
  ["S12 Aco' peluk kotak, lega", P("aco",{view:"serong",action:"duduk_kursi",gesture:"peluk_kotak",face:"lega"})],
  ["S03 Ayah dari belakang", P("ayah",{view:"belakang"})],
  ["S05 Ayah usap kepala", P("ayah",{view:"serong",gesture:"usap_kepala",face:"tenang"})],
  ["S05 Ayah geleng pelan (tilt)", P("ayah",{view:"depan",face:"tenang",tilt:5,look:-.6})],
  ["S05-06 Ayah jalan pergi (belakang)", P("ayah",{view:"belakang",action:"jalan",phase:.2})],
  ["S08 Ayah masuk bawa kotak", P("ayah",{view:"serong",action:"jalan",phase:.15,gesture:"bawa_kotak",face:"tenang"})],
  ["S10 Ayah tepuk bahu, bicara", P("ayah",{view:"serong",action:"duduk_kursi",gesture:"tepuk_bahu",tilt:4,face:"tenang",mouth:T.talkMouth("ayah",12)})],
  ["S12 Ayah pangku, rileks", P("ayah",{view:"serong",action:"duduk_kursi",gesture:"pangku",face:"tenang"})],
  ["S03 Penjual jalan keluar", P("penjual",{view:"serong",action:"jalan",phase:.2,face:"senyum"})],
  ["S03 Penjual bujuk, condong", P("penjual",{view:"serong",lean:10,gesture:"tangan_terbuka",face:"yakin",mouth:T.talkMouth("penjual",4)})],
  ["S03 Penjual tangan terbuka (depan)", P("penjual",{view:"depan",lean:6,gesture:"tangan_terbuka",face:"senyum",mouth:T.talkMouth("penjual",12)})],
  ["S03 Penjual (belakang, celemek)", P("penjual",{view:"belakang"})],
  ["S12 Aco' duduk, tampak depan", P("aco",{action:"duduk_kursi",view:"depan",face:"lega"})],
  ["S12 Ayah duduk, tampak depan", P("ayah",{action:"duduk_kursi",view:"depan",face:"tenang"})],
  ["S08 Aco' duduk, dari belakang", P("aco",{action:"duduk_kursi",view:"belakang"})],
  ["S08 Ayah duduk, dari belakang", P("ayah",{action:"duduk_kursi",view:"belakang"})],
  ["S08 Ayah bawa kotak (tampak depan)", P("ayah",{view:"depan",gesture:"bawa_kotak",face:"tenang"})],
  ["S01 siluet pantulan (alpha, SOFT)", P("aco",{view:"serong",action:"jalan",phase:.35,face:"netral"})],
];
{
  const cols = 6, cw = 262, ch = 392, rows = Math.ceil(POSES.length/cols);
  const W = cols*cw+20, H = rows*ch+50, cv = createCanvas(W, H), c = cv.getContext("2d");
  c.fillStyle = BG; c.fillRect(0,0,W,H);
  text(c, "3. Pose per segmen (gestur baru, duduk_kursi, wajah kesal, siklus bicara)", 10, 26, 22);
  POSES.forEach(([lab, pose], i) => {
    let card = renderCard(T, pose);
    if (lab.startsWith("S01 siluet")) {
      // pantulan kaca: siluet kartu berwarna tinta, alpha rendah (di video dipakai lewat SOFT_FS: uColor = INK, a = 0,35)
      const k = card.getContext("2d");
      k.globalCompositeOperation = "source-in"; k.fillStyle = "rgba(36,23,38,0.35)"; k.fillRect(0,0,600,1000);
    }
    const x = 10+(i%cols)*cw, y = 40+Math.floor(i/cols)*ch;
    c.drawImage(card, 0, 150, 600, 850, x, y+20, cw-8, (cw-8)*850/600);
    text(c, lab, x+(cw-8)/2, y+14, 13, FG, "center");
  });
  save(cv, "lembar_03_pose.png");
}

// ── 4. siklus mulut ──
{
  const W = 1500, cv = createCanvas(W, 900), c = cv.getContext("2d");
  c.fillStyle = BG; c.fillRect(0,0,W,900);
  text(c, "4. Siklus bicara (bentuk mulut lama, berganti tiap N frame) dan mulut baru 'mengerucut'", 10, 26, 22);
  const who = { acoTanya: "aco", acoRengek: "aco", ayah: "ayah", penjual: "penjual" };
  let y = 50;
  for (const [k, t] of Object.entries(T.TALK)) {
    const seq = [...t.shapes.filter((s,i,a)=>a.indexOf(s)===i), t.closed].filter((s,i,a)=>a.indexOf(s)===i);
    text(c, `${k}: ${t.shapes.join(" > ")}  | ${t.per} f/bentuk x ${t.phrase} putaran, jeda ${t.rest} f (${t.closed})`, 10, y+14, 17);
    seq.forEach((m,i) => {
      const card = renderCard(T, P(who[k], { face: k.startsWith("aco") ? "fokus":"tenang", mouth: m, view: "serong" }));
      const bb = bbox(card);
      const x = 10+i*190;
      c.drawImage(card, 170, bb.y0-14, 300, 250, x, y+24, 180, 150);
      text(c, m, x+90, y+186, 15, FG, "center");
    });
    y += 205;
  }
  save(cv, "lembar_04_mulut_bicara.png");
  // kesal / mengerucut tiga tampak
  const cv2 = createCanvas(1000, 270), c2 = cv2.getContext("2d");
  c2.fillStyle = BG; c2.fillRect(0,0,1000,270);
  text(c2, "Wajah kesal + mulut mengerucut: depan, serong, samping", 10, 24, 20);
  ["depan","serong","samping"].forEach((v,i)=>{
    const card = renderCard(T, P("aco",{face:"kesal",view:v}));
    const bb = bbox(card);
    c2.drawImage(card, 170, bb.y0-14, 260, 240, 20+i*320, 34, 300, 216);
  });
  save(cv2, "lembar_05_kesal.png");
  console.log("talkMouth ayah f0..80 tiap 8:", Array.from({length:11},(_,i)=>T.talkMouth("ayah",i*8)).join(","));
}
console.log("lembar selesai");
