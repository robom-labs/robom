// 새 화면이 부르는 그림, 소리, 자료가 다 있는지 본다. 하나라도 없으면 build-ui 가 멈춘다.
// 큰 파일을 다른 곳에 두더라도(받아 오다 빠지거나 옛것이 섞이면) 여기서 걸린다.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export const DIRS = ["mv", "mv2", "still", "look", "face", "img", "snd", "snd90", "snd236", "m9", "data"];
const NAME = String.raw`(?:mv2?|still|look|face|img|snd236|snd90|snd|m9|data)\/(?:[\w./-]|\$\{(?:[^{}]|\{[^{}]*\})*\})*`;
const REF = new RegExp(String.raw`(?<=["'\x60(])(?:\.\.\/)?(${NAME})`, "g");
const LIST_SKIP = /(^|\/)\./;

/** 글(js, css)에서 부르는 이름. exact 는 그대로 있어야 하고, some 은 그 꼴의 파일이 하나는 있어야 한다. */
export function refsOf(text) {
  const exact = new Set(), some = new Set();
  for (const [, name] of text.matchAll(REF)) {
    if (/^[^$]+\.(webp|png|jpe?g|svg|mp3|json|js|woff2)$/.test(name)) exact.add(name);
    else if (name.includes("${") || /\/.+/.test(name)) some.add(name);
  }
  return { exact, some };
}
const shape = (name) => new RegExp(`^${name.split(/\$\{(?:[^{}]|\{[^{}]*\})*\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".+")}${/\.\w+$/.test(name) ? "$" : ""}`);

/** 없는 것들. files 는 있는 파일 이름, clips 는 움직임 표(MVS), looks 는 차림 이름, spoken 은 소리 표(pn.json)에 적힌 파일, dead 는 글에만 남고 화면이 안 부르는 이름(ui-swaps 의 DEAD_REF). */
export function missingAssets({ texts, files, clips = {}, looks = [], spoken = [], dead = [] }) {
  const have = new Set(files), lost = new Set(), skip = new Set(dead), need = (f) => { if (!have.has(f)) lost.add(f); };
  for (const text of texts) {
    const { exact, some } = refsOf(text);
    for (const name of exact) if (!skip.has(name)) need(name);
    for (const name of some) if (!skip.has(name)) { const like = shape(name); if (!files.some((f) => like.test(f))) lost.add(name); }
  }
  for (const [k, clip] of Object.entries(clips)) { need(`${clip[5] ? "mv2" : "mv"}/${k}.webp`); need(`still/${k}.webp`); }
  for (const k of looks) need(`look/${k}.webp`);
  for (const f of spoken) need(f);
  // 몸은 남녀가 짝이다. 한쪽만 빠지면 그 사람의 화면만 빈다.
  for (const f of files) if (/^m9\/[fm]\//.test(f)) need(f.replace(/^m9\/([fm])\//, (_, b) => `m9/${b === "f" ? "m" : "f"}/`));
  return [...lost].sort();
}

/** 있는 파일의 이름과 크기. 넣을 때 적어 두고(ui/files.json), 만들 때마다 견준다. */
export function listAssets(ui) {
  const out = {};
  const walk = (at) => { for (const e of readdirSync(join(ui, at), { withFileTypes: true })) { const f = `${at}/${e.name}`; if (LIST_SKIP.test(f)) continue; if (e.isDirectory()) walk(f); else out[f] = statSync(join(ui, f)).size; } };
  for (const dir of DIRS) try { walk(dir); } catch (error) { if (error.code !== "ENOENT") throw error; }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}
export const differs = (want, now) => Object.entries(want).filter(([f, size]) => now[f] !== size).map(([f]) => (f in now ? `${f}(다른 것)` : f));
