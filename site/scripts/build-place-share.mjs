// 코스 쪽 대표 그림을 jpg 로 만든다: public/places/photos/*.webp → public/places/share/<코스>.jpg (저장소에 넣지 않음, 빌드 앞에서 돈다).
import { mkdir, readFile, stat } from "node:fs/promises";
import sharp from "sharp";
import { placeSharePhoto } from "../lib/place-share-pick.mjs";

const root = new URL("../", import.meta.url);
const { photos } = JSON.parse(await readFile(new URL("data/place-photos.json", root), "utf8"));
await mkdir(new URL("public/places/share/", root), { recursive: true });
const jobs = Object.entries(photos).map(([id, list]) => [id, placeSharePhoto(list)]).filter(([, photo]) => photo);
let made = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let job = jobs.pop(); job; job = jobs.pop()) {
    const [id, photo] = job;
    const from = new URL(`public${photo.src}`, root), to = new URL(`public/places/share/${id}.jpg`, root);
    const [a, b] = await Promise.all([stat(from), stat(to).catch(() => null)]);
    if (b && b.mtimeMs >= a.mtimeMs) continue;
    await sharp(from.pathname).jpeg({ quality: 74, mozjpeg: true }).toFile(to.pathname);
    made += 1;
  }
}));
console.log(`코스 대표 그림 ${made}장 새로 만듦`);
