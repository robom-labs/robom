// 로봄 러너(세 사람이 겹친 마스코트 전체)로 만든 아이콘을 사이트 public 으로 옮긴다.
// 원본 그림과 만드는 방법은 저장소의 brand/mascot (cut.py → make_icons.py). 얼굴만 잘라 쓰지 않는다.
import { copyFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";

const site = resolve(new URL("..", import.meta.url).pathname);
const made = resolve(site, "../brand/mascot/out");
const pairs = [
  ["favicon.ico", "favicon.ico"],
  ["favicon-48.png", "favicon-48.png"],
  ["favicon-96.png", "favicon-96.png"],
  ["favicon-32.png", "icons/robom-32.png"],
  ["robom-icon-180.png", "icons/robom-180.png"],
  ["robom-icon-192.png", "icons/robom-192.png"],
  ["robom-icon-512.png", "icons/robom-512.png"],
  ["robom-icon-maskable-192.png", "icons/robom-maskable-192.png"],
  ["robom-icon-maskable-512.png", "icons/robom-maskable-512.png"],
];

await mkdir(join(site, "public/icons"), { recursive: true });
for (const [from, to] of pairs) await copyFile(join(made, from), join(site, "public", to));
