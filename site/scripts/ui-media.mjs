// 새 화면의 그림, 소리, 자료(150MB)를 따로 둔 저장소와 주고받는다. 사이트 저장소에는 js, css, 차례표, 파일 목록(ui/files.json)과 「어느 커밋을 쓸지」(ui/media.json)만 둔다.
//   node scripts/ui-media.mjs where        배포 작업이 읽는 두 줄(repo=, ref=). 안 정했으면 ref 가 빈다
//   node scripts/ui-media.mjs put <폴더>   받아 온 것을 site/ui 에 놓고 목록과 견준다(하나라도 다르면 멈춤)
//   node scripts/ui-media.mjs pack <폴더>  site/ui 의 것을 그 저장소의 폴더로(커밋은 사람이)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DIRS, differs, listAssets } from "./ui-assets.mjs";

const UI = join(dirname(fileURLToPath(import.meta.url)), "..", "ui");

/** media.json 의 글 → { repo, ref }. ref 는 커밋 번호 전체여야 한다(가지 이름이면 어느 날 다른 것이 온다). */
export function mediaAt(text) {
  const { repo = "", ref = "" } = text ? JSON.parse(text) : {};
  if (ref === "") return { repo: "", ref: "" };
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !/^[0-9a-f]{40}$/.test(ref)) throw new Error("ui/media.json: repo 는 주인/이름, ref 는 커밋 번호 40자");
  return { repo, ref };
}

/** 한쪽의 큰 폴더들을 다른 쪽으로. want(이름 → 크기)가 있으면 견주고, 다르면 멈춘다. */
export function moveMedia(from, to, want) {
  if (want) { const bad = differs(want, listAssets(from)); if (bad.length) throw new Error(`그림과 소리가 목록과 다름 ${bad.length}개: ${bad.slice(0, 8).join(", ")}`); }
  let n = 0;
  for (const dir of DIRS) if (existsSync(join(from, dir))) { rmSync(join(to, dir), { recursive: true, force: true }); mkdirSync(to, { recursive: true }); cpSync(join(from, dir), join(to, dir), { recursive: true }); n += 1; }
  return n;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, dir] = process.argv.slice(2), read = (name) => (existsSync(join(UI, name)) ? readFileSync(join(UI, name), "utf8") : ""), list = () => JSON.parse(read("files.json") || "null");
  if (what === "where") { const { repo, ref } = mediaAt(read("media.json")); console.log(`repo=${repo}\nref=${ref}`); }
  else if (what === "put" && dir) console.log(`놓음: 폴더 ${moveMedia(resolve(dir), UI, list())}개, 목록과 같음`);
  else if (what === "pack" && dir) console.log(`담음: 폴더 ${moveMedia(UI, resolve(dir), list())}개`);
  else throw new Error("쓰는 법: where | put <폴더> | pack <폴더>");
}
