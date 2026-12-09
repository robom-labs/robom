// 공용 부품 견본 쪽(개발용). 사이트 빌드(vinext)와 따로 도는 작은 Vite 쪽이라 배포에 나가지 않는다.
//   cd site && npx vite --config components/ui/gallery/vite.config.mjs      → http://localhost:5199/
//   ?theme=dark 다크 · ?zoom=200 글자 200%
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const site = resolve(here, "../../..");

export default defineConfig({
  root: here,
  publicDir: resolve(site, "public"),
  plugins: [react()],
  resolve: { alias: { "@": site } },
  server: { port: 5199, strictPort: true, host: "127.0.0.1", fs: { allow: [site] } },
  css: { postcss: { plugins: [] } },
  logLevel: "warn",
});
