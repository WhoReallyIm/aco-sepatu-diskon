// Dua segmen audio berurutan agar bacaan tag yang bocor pada 00:52–00:53 terlewati.
// Titik potong dan startFrom segmen B adalah konstanta di bagian atas shots.ts (AUDIO_*).
// Catatan: `startFrom` dipakai karena jalan di semua Remotion 4.x; di versi terbaru sudah deprecated
// dan namanya `trimBefore` (maknanya sama), ganti bila ingin menghilangkan peringatan.
import React from "react";
import { Audio, Sequence, staticFile, useRemotionEnvironment } from "remotion";
import { AUDIO_A, AUDIO_B, AUDIO_SRC } from "./shots";

export const AcokAudio: React.FC = () => {
  const { isRendering } = useRemotionEnvironment();
  // Saat render akhir video keluar bisu; pratinjau di Remotion Studio tetap memutar vo_acok.mp3.
  if (isRendering) return null;

  return (
    <>
      <Sequence from={AUDIO_A.from} durationInFrames={AUDIO_A.durationInFrames}>
        <Audio src={staticFile(AUDIO_SRC)} startFrom={AUDIO_A.startFrom} />
      </Sequence>
      <Sequence from={AUDIO_B.from} durationInFrames={AUDIO_B.durationInFrames}>
        <Audio src={staticFile(AUDIO_SRC)} startFrom={AUDIO_B.startFrom} />
      </Sequence>
    </>
  );
};
