// Konfigurasi render Remotion. Proyek ini TIDAK memakai GPU: WebGL2 dijalankan oleh SwiftShader lewat ANGLE
// (GitHub Actions ubuntu-latest tidak punya GPU). Tiga flag di bawah WAJIB ada:
//   --use-gl=angle   --use-angle=swiftshader   --enable-unsafe-swiftshader
// Catatan: pada Remotion 4.x, gl "swangle" hanya menambah dua flag pertama; --enable-unsafe-swiftshader
// tidak ikut, sehingga ditambahkan eksplisit lewat setChromiumFlags (tersedia sejak Remotion 4.0.543).
import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer("swangle");
Config.setChromiumFlags({
  "use-gl": "angle",
  "use-angle": "swiftshader",
  "enable-unsafe-swiftshader": true,
  "ignore-gpu-blocklist": true,
});

Config.setVideoImageFormat("png"); // tanpa artefak JPEG pada gradasi langit
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(16);
Config.setMuted(true);
Config.setOverwriteOutput(true);
// WebGL perangkat lunak lambat pada frame ber-DOF; beri waktu longgar per frame.
Config.setDelayRenderTimeoutInMilliseconds(300000);
