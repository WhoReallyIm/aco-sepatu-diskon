# Kisah Aco' & Sepatu Diskon

Kartun 2D bermulut (billboard) di dunia 3D yang dirender **WebGL2 langsung** (bukan three.js), dibungkus **Remotion**.
1080×1920, 30 fps, **3.030 frame (101 dtk)**. Layar **100% bersih**: hanya satu `<canvas>` dan trek audio, tanpa teks/angka/label.
Stiker di kaca etalase adalah bentuk bintang merah polos.

## Mulai cepat

1. **Taruh voice-over** di `public/audio/vo_acok.mp3` (nama persis) lalu commit. Durasi sumber minimal **102,67 dtk**
   (segmen B memutar audio sampai frame 3080 karena bagian 00:51,83–00:53,50 dilewati). `npm run check:audio` memeriksanya.
2. `npm ci`
3. `npm run check` (tipe, semua 3.030 frame logika kamera/jarak, layar bersih, audio)
4. `npm start` (Remotion Studio) atau `npm run render` → `out/acok.mp4`

Render lokal tanpa GPU memakai SwiftShader; flag ANGLE sudah diset di `remotion.config.ts`.

## GitHub Actions (ubuntu-latest, tanpa GPU)

`remotion.config.ts` menyalakan `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` (+ `--ignore-gpu-blocklist`).
Pada Remotion 4.x opsi `gl: "swangle"` hanya menambah dua flag pertama, jadi flag ketiga ditambahkan eksplisit lewat
`Config.setChromiumFlags` (butuh Remotion ≥ 4.0.543; versi dikunci 4.0.549).

| Workflow | Kapan dipakai |
|---|---|
| **Render** (`render.yml`) | Satu job. Input: `scale` (1, 1.3333, 0.5), `frames` (mis. `0-299`), `concurrency`. Ada uji asap 1 frame sebelum render penuh. |
| **Render paralel** (`render-paralel.yml`) | Frame dibagi N potongan berbobot biaya (frame ber-DOF ±3× lebih mahal), dirender paralel `--muted`, lalu `scripts/gabung.mjs` menyambung dan memasang audio dengan titik potong. Lebih cepat dan aman dari batas 6 jam. |

Hasil ada di *Artifacts* run (`acok-video`). Mulai dengan `scale=0.5` dan `frames=700-760` untuk pratinjau murah.

### Perkiraan waktu (diukur di sandbox 1 inti CPU, 1080×1920)
~3,2 dtk/frame biasa, ~9,6 dtk/frame ber-DOF (≈32% frame), dissolve 2×. Satu job di 1 inti ≈ 4,4 jam.
Runner GitHub punya 2–4 inti (SwiftShader multi-thread), jadi biasanya lebih cepat, tetapi **belum diukur di runner sungguhan**.
Skala 1.3333 ≈ 1,8× lebih lama. Untuk skala itu pakai workflow paralel.

## Titik potong audio (00:52–00:53)
Konstanta paling atas `src/persimpangan/shots.ts`:

```ts
AUDIO_CUT_FROM_FRAME = 1555   // audio A berhenti (00:51,83)
AUDIO_CUT_TO_FRAME   = 1605   // audio B dilanjutkan dari sini (00:53,50) = startFrom
AUDIO_A = { from: 0,    durationInFrames: 1555, startFrom: 0 }
AUDIO_B = { from: 1555, durationInFrames: 1475, startFrom: 1605 }
```
`audio.tsx` (dua `<Sequence><Audio/>`) dan `scripts/gabung.mjs` (ffmpeg) membaca konstanta yang sama.
`startFrom` dipakai karena jalan di semua Remotion 4.x; di versi terbaru namanya `trimBefore` (deprecated, tetap bekerja).

## Setel ke voice-over asli (BELUM dilakukan)
Audio tidak ada saat dibuat, jadi dua hal masih **perkiraan dari blueprint**:
* `BICARA` di `shots.ts`: kapan mulut Aco', Ayah, dan Penjual bergerak. Geser sesuai kalimat VO.
* Batas segmen (frame) mengikuti tabel blueprint, belum dicocokkan ke kalimat.

## Struktur
```
src/index.ts, Root.tsx, Acok.tsx      komposisi Remotion (canvas + audio)
src/persimpangan/
  toon.ts      karakter: Aco', Ayah, Penjual (+ pintar, bijak lama), 15 wajah, 15 mulut, gestur, siklus bicara
  lights.ts    preset cahaya (konstanta asli) + lightAt untuk S05 dan S11
  shade.ts     semua shader (tidak diubah)
  shots.ts     14 shot, kamera, koreografi, BICARA, konstanta audio, dissolve
  layout.ts    koordinat 3 lokasi + ukuran dunia tokoh      build.ts / paint.ts  geometri dan peta tanah
  world.ts / gl.ts / math.ts   mesin WebGL2 (MSAA RGBA16F, bloom, DOF, dissolve)
scripts/       cek_shots, cek_bersih, preflight, bagi, gabung, uji_*, webgl_test, lembar_tokoh
```
`math.ts`, `gl.ts`, `world.ts` ditulis ulang karena `story.ts`/`gl.ts`/`world.ts`/`math.ts` proyek lama tidak tersedia.
Jika proyek ini digabung ke repo lama, **jangan menimpa** file lama dengan nama sama tanpa memeriksa kontraknya.

## Yang sudah diverifikasi (di sandbox, nyata)
* Tipe lolos (`tsc` strict). Pemeriksa semua frame: tanpa celah frame, jarak lensa ≥ 2 m dari tokoh dalam frame, tidak ada kamera diam ≥ 4 frame,
  miring ≤ 28°, wajah di atas garis 76%, Aco' 1,291 m vs Ayah 1,700 m (rasio 0,759, diukur dari piksel kartu).
* WebGL2 SwiftShader sungguhan: seluruh shader `shade.ts` terkompilasi, ~90 frame tersebar di timeline tanpa galat dan tanpa frame kosong.
* Remotion CLI merender (still, rentang frame, dissolve, `--muted`); flag Chromium terbukti terpasang lewat argumen proses.
* Audio: render Remotion melintasi frame 1555 dengan nada penanda → nada bagian bocor tidak terdengar, nada lanjutan mulai tepat di titik potong.
  `gabung.mjs` memberi hasil yang sama (3.030 frame, 101,000 dtk).
* `actionlint` bersih untuk kedua workflow.

## Belum diverifikasi
* Run di **GitHub Actions sungguhan** (workflow hanya dilint dan jalur perintahnya diuji lokal).
* Waktu render di runner GitHub; render penuh 3.030 frame belum dijalankan utuh.
* Pencocokan ke audio asli (lihat di atas). Tidak ada SFX/musik. Tidak ada shadow map (hanya bayangan kontak + ekor).
* Ruang tamu memakai preset `lembut`/`emas` apa adanya (tanpa preset baru); matahari diputar per shot lewat `sunTurn` di `shots.ts`.

## Penyimpangan dari blueprint (disengaja)
Segmen 10 dipecah: Ayah (f1980–2250), reaksi Aco' mendengar (f2250–2400), kembali ke Ayah (f2400–2610).
Frame "hold" tidak benar-benar diam (creep 0,4 mm/frame) karena `cek_shots` menolak kamera diam ≥ 4 frame.
Close-up dimundurkan ke ≥ 2,0 m dan diganti lensa sempit (aturan jarak aman SKILL.md). Ukuran kartu dunia ~3,5% lebih besar dari
"1000 px = 2,125 m" supaya Ayah tepat 1,70 m.
