import { load, renderCard, createCanvas } from "./shim.mjs";
const T = await load("src/persimpangan/toon.ts", "out/toon_new.mjs");
function bbox(cv) { const d = cv.getContext("2d").getImageData(0,0,600,1000).data; let y0=1e9,y1=-1,x0=1e9,x1=-1;
  for (let y=0;y<1000;y++) for (let x=0;x<600;x++) if (d[(y*600+x)*4+3]>40){ if(y<y0)y0=y; if(y>y1)y1=y; if(x<x0)x0=x; if(x>x1)x1=x; } return {y0,y1,x0,x1,h:y1-y0}; }
const res = {};
for (const who of ["pintar","bijak","aco","ayah","penjual"]) {
  const cv = renderCard(T, { who, view: "depan", action: "berdiri", face: "netral" });
  res[who] = bbox(cv);
}
console.log(JSON.stringify(res));
const ayah = res.ayah.h;
for (const w of ["aco","penjual"]) console.log(w, "rasio thd ayah", (res[w].h/ayah).toFixed(3), "=> meter", (1.7*res[w].h/ayah).toFixed(3));
// lineup cepat
const W = 5*340, cv = createCanvas(W, 1000), c = cv.getContext("2d");
c.fillStyle = "#c9d1de"; c.fillRect(0,0,W,1000);
["pintar","bijak","aco","ayah","penjual"].forEach((who,i)=>{
  const card = renderCard(T,{who,view:"depan",action:"berdiri",face:"tenang"});
  c.drawImage(card, i*340-130, 0);
});
(await import("node:fs")).writeFileSync("out/uji_lineup.png", cv.toBuffer("image/png"));
