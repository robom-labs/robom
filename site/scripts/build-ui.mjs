// 새 화면(robom.kr/m/)을 만든다.
//   node scripts/build-ui.mjs                 site/ui/ + site/ui-src/ → site/public/m/ (배포 빌드가 prebuild 에서 부른다)
//     --link 그림과 소리를 베끼지 않고 이어 두기(이 기계에서 볼 때만. 올릴 것은 이것 없이)
//     --out <폴더> 다른 곳에 만들기(시험), --without-b b.ts · real-b.js 없이
//   node scripts/build-ui.mjs --from <폴더>    화면 원본 폴더에서 필요한 파일만 site/ui/ 로 옮긴 다음 위와 같이 만든다
// site/ui/ 는 이 도구가 만든 결과다. 손으로 고치지 않는다 — 진짜용 고침은 ui-src/real-*.js 나 scripts/ui-swaps.mjs 에.
// public/m/ 은 저장소에 넣지 않는다(.gitignore). 파일 이름에 내용 해시가 붙는다.
import { createHash } from "node:crypto";
import { constants, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";
import sharp from "sharp";
import ts from "typescript";
import { writeUiData } from "./lib/ui-data.mjs";
import { DIRS, differs, listAssets, missingAssets } from "./ui-assets.mjs";
import { firstCss } from "./ui-css-first.mjs";
import postcss from "postcss";
import { ASSETS, COACH_HOLD, DEAD_REF, EVERY, FIRST_FIX, FIRST_JS, FIRST_MAY, FIRST_NAMES, LATE, LEFTOVER, MOVE_JS, SKIP_JS, STAGE_JS, SWAPS, WIDE_CSS, WIDE_JS } from "./ui-swaps.mjs";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UI = join(SITE, "ui");
const SRC = join(SITE, "ui-src");
const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1] ?? ""; };
const OUT = option("--out") ? resolve(option("--out")) : join(SITE, "public", "m");
/** --without-b: b.ts · real-b.js 를 빼고 만든다(한쪽만 볼 때). */
const WITHOUT_B = args.includes("--without-b");
/** --link: 큰 폴더를 베끼지 않고 이어 둔다. */
const LINK = args.includes("--link");
/** PC 와 태블릿의 새 화면(site/ui-pc/). 스위치가 꺼져 있으면 묶지도 받지도 않는다. ROBOM_UI_PC=1 은 이 기계에서 미리 볼 때만. */
const PC = process.env.ROBOM_UI_PC === "1" || /export const NEW_UI_PC_ON: boolean = true;/.test(readFileSync(join(SITE, "lib", "site.ts"), "utf8"));
const lay = (from, to) => { if (!LINK) return cpSync(from, to, CLONE); mkdirSync(dirname(to), { recursive: true }); symlinkSync(from, to); };
const read = (path) => readFileSync(path, "utf8");
/** 동네를 안 정한 사람이 보는 서울의 날씨 파일(이름이 맞는지는 tests/new-ui.test.mjs 가 본다). */
const EARLY_WEATHER = ["/weather-data/kma/60-127.json", "/weather-data/kma-mid/11B00000.json", "/weather-data/kma-mid/ta.json", "/weather-data/air.json"];
const put = (path, data) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, data); };
const sha = (data) => createHash("sha256").update(data).digest("hex").slice(0, 10);
const kb = (n) => `${(n / 1024).toFixed(1)}KB`;

// ── 1. 옮기기(--from) ──────────────────────────────────────────────

/** 맨 위 문장에서 이름으로 찾아 바꾼다. 못 찾은 것은 MISS 에 모아 importUi 가 멈춘다(시안이 바뀌어 표가 안 맞는 것). */
const MISS = [];
function swap(file, source) {
  const jobs = SWAPS.filter((s) => s.file === file);
  if (!jobs.length) return source;
  const tree = ts.createSourceFile(`${file}.js`, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const edits = [];
  const leftName = (st) => (ts.isExpressionStatement(st) && ts.isBinaryExpression(st.expression) && st.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken ? st.expression.left.getText(tree).replace(/^window\./, "") : null);
  for (const job of jobs) {
    let hit = 0;
    if (job.op === "text") {
      const at = source.indexOf(job.from);
      if (at >= 0) { hit = 1; edits.push([at, at + job.from.length, job.to]); }
    }
    for (const st of tree.statements) {
      if ((job.op === "init" || job.op === "let") && !job.deep && ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations) {
          if (d.name.getText(tree) !== job.name) continue;
          hit += 1;
          if (job.op === "init") edits.push([d.initializer.getStart(tree), d.initializer.end, job.to]);
          else { const at = st.declarationList.getStart(tree); if (source.slice(at, at + 5) === "const" && !edits.some(([x]) => x === at)) edits.push([at, at + 5, "let"]); }
        }
      }
      if (job.op === "fn" && !job.deep && ts.isFunctionDeclaration(st) && st.name.text === job.name) { hit += 1; edits.push([st.body.getStart(tree), st.body.end, job.to]); }
      if (job.op === "assign" && leftName(st) === job.name) { hit += 1; edits.push([st.expression.right.getStart(tree), st.expression.right.end, job.to]); }
      if (job.op === "drop" && leftName(st) === job.name) { hit += 1; edits.push([st.getStart(tree), st.end, ""]); }
      if (job.op === "cut" && !job.deep && st.getText(tree).startsWith(job.starts)) { hit += 1; edits.push([st.getStart(tree), st.end, ""]); }
    }
    if (job.op === "init" && job.deep) {
      const visit = (node) => {
        if (ts.isVariableDeclaration(node) && node.initializer && node.name.getText(tree) === job.name) { hit += 1; edits.push([node.initializer.getStart(tree), node.initializer.end, job.to]); return; }
        ts.forEachChild(node, visit);
      };
      visit(tree);
    }
    if (job.op === "fn" && job.deep) {
      const visit = (node) => {
        if (ts.isFunctionDeclaration(node) && node.name?.text === job.name) { hit += 1; edits.push([node.body.getStart(tree), node.body.end, job.to]); return; }
        ts.forEachChild(node, visit);
      };
      visit(tree);
    }
    if (job.op === "cut" && job.deep) {
      const visit = (node) => {
        if (ts.isStatement(node) && node.getText(tree).slice(0, 400).replace(/\s+/g, " ").startsWith(job.starts)) { hit += 1; edits.push([node.getStart(tree), node.end, ""]); return; }
        ts.forEachChild(node, visit);
      };
      visit(tree);
    }
    if (!hit) MISS.push(`${file}.js ${job.op} ${job.name ?? job.starts ?? job.from}`);
  }
  // 겹치는 것(let 과 init)은 자리가 달라 뒤에서부터 바꾸면 된다.
  return edits.sort((a, b) => b[0] - a[0]).reduce((text, [from, to, next]) => text.slice(0, from) + next + text.slice(to), source);
}

/** 3D 동작표에서 화면이 쓰는 것(이름 · 부위 · 시간 · 횟수 · 한쪽씩)만 뽑는다. K 와 yaw 는 3D 마네킹(m90)이 쓰는 자세와 보는 쪽. */
function movesOnly(from) {
  const window = {};
  const box = vm.createContext({ window, Math, Object, Array, console });
  vm.runInContext("globalThis.window=window;", box);
  for (const name of MOVE_JS) vm.runInContext(`${read(join(from, "js", `${name}.js`))}\n;for(const k in window)globalThis[k]=window[k];`, box, { filename: name });
  const keep = ["n", "g", "tint", "T", "hold", "reps", "side", "of", "loop", "K", "yaw"];
  const out = {};
  for (const [k, m] of Object.entries(window.MOVES)) out[k] = Object.fromEntries(keep.filter((x) => m[x] !== undefined).map((x) => [x, m[x]]));
  const stage = read(join(from, "js", `${STAGE_JS}.js`));
  const shoe = stage.match(/const SHOE=(\([^)]*\)=>\[[\s\S]*?\]);S\.SHOE=SHOE;/);
  const rep = stage.match(/S\.rep=(\(k\)=>MOVES\[k\]\.T\.reduce\(\(a,b\)=>a\+b,0\));/);
  if (!shoe || !rep) throw new Error("stage.js 의 SHOE · rep 모양이 바뀜");
  return `const MOVES=${JSON.stringify(out)};\nconst Stage={mounts:new Set(),me:'m',FIT:{},palette:{},scan(){},kick(){},SHOE:${shoe[1]},rep:${rep[1]}};\n`;
}

/** 3D 몸 덩어리(bodymesh, 1MB)에서 자세 셈에 드는 것만: 바닥에 닿기를 보는 점(다섯에 하나, B.low 와 같은 점)과 허리 너비. */
function bodyLow(from) {
  const window = {}, box = vm.createContext({ window, Math, atob });
  for (const n of ["bodymesh", "body"]) vm.runInContext(read(join(from, "js", `${n}.js`)), box, { filename: n });
  const B = window.RBody.build(), D = window.BODYBIN;
  const pick = (k, size) => { const all = Buffer.from(D[k], "base64"); return Buffer.concat([...B.low].map((i) => all.subarray(i * size, (i + 1) * size))).toString("base64"); };
  if (!(B.waist > 0.05) || B.low.length < 1000) throw new Error("bodymesh 의 모양이 바뀜(허리 너비나 점 수)");
  return `window.BODYLOW=${JSON.stringify({ n: B.low.length, waist: B.waist, pos: pick("pos", 6), si: pick("si", 4), sw: pick("sw", 4) })};\n`;
}

const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s*\n+/g, "\n").trim() + "\n";

/** 같은 디스크면 내용을 다시 안 쓰고 나눠 쓴다(그림과 소리 60MB). */
const CLONE = { recursive: true, mode: constants.COPYFILE_FICLONE };
const WRITE = /^document\.write\('<link rel="stylesheet" href="(css\/[^"]+)"><script src="js\/([^"]+)\.js"><\\\/script>'\);?$/gm;
/** 폴더 안의 파일 모두(하위 폴더까지), 폴더에서 본 이름으로. */
const walk = (dir, at = "") => (existsSync(join(dir, at)) ? readdirSync(join(dir, at), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(dir, `${at}${e.name}/`) : [`${at}${e.name}`])) : []);

/** 멈춘 작은 그림에 쓸 한 장면(몸 크기로 자름). 움직이는 그림 한 벌은 0.2~0.5MB라 목록에서 다 받지 않게. 장면 고르기는 mvp.js 의 draw 와 같다. */
async function still(sheet, [w, h, n, cols, loop]) {
  const f = n < 2 ? 0 : Math.round((loop ? 0.35 : 1) * (n - 1)), left = (f % cols) * w, top = Math.floor(f / cols) * h;
  const { data } = await sharp(sheet).extract({ left, top, width: w, height: h }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) throw new Error(`빈 그림: ${sheet}`);
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4);
  const width = Math.min(w - x0, x1 + 5 - x0), height = Math.min(h - y0, y1 + 5 - y0);
  return sharp(sheet).extract({ left: left + x0, top: top + y0, width, height }).resize(320, 320, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
}

async function importUi(from) {
  const html = read(join(from, "index.html"));
  // 화면 파일이 document.write 로 덧부르는 css 와 js 는 부른 자리 바로 뒤에(진짜 묶음에서 document.write 는 화면을 지운다).
  const css = [], all = [];
  for (const [, c, n] of html.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)"|<script src="js\/([^"]+)\.js"/g)) {
    if (c) { css.push(c); continue; }
    all.push(n);
    if (!SKIP_JS.has(n)) for (const [, moreCss, moreJs] of read(join(from, "js", `${n}.js`)).matchAll(WRITE)) { css.push(moreCss); all.push(moreJs); }
  }
  if (css.length < 4 || all.length < 20) throw new Error("index.html 에서 css · js 줄을 못 읽음");
  const names = all.filter((n) => !SKIP_JS.has(n) && (n === "body" || !MOVE_JS.includes(n)) && n !== STAGE_JS);
  // 다 바꾼 뒤에 한꺼번에 쓴다: 표가 안 맞아 멈춰도 site/ui/ 는 그대로 남는다.
  const next = {};
  const tidy = async (code, name) => {
    let text = code.replace(WRITE, "");
    for (const [a, b] of EVERY) text = text.replaceAll(a, b);
    // 주석만 빼고 이름은 그대로(파일끼리 전역 이름을 나눠 쓴다).
    const same = { loader: "js", charset: "utf8", legalComments: "none", target: "es2022", sourcefile: name, logLevel: "error" };
    // 빈칸을 한 번 없애야 속성 사이의 주석까지 다 빠진다.
    return (await transform((await transform(text, { ...same, minifyWhitespace: true })).code, same)).code;
  };
  next["js/moves.js"] = await tidy(movesOnly(from), "moves.js");
  // 화면 파일은 "주석 빼기 → 바꾸기 표" 차례: 표의 자리는 빈칸이 고른 모양에서 찾는다.
  for (const n of names) next[`js/${n}.js`] = await tidy(LATE.reduce((text, [a, b]) => text.replaceAll(a, b), swap(n, await tidy(read(join(from, "js", `${n}.js`)), n))), n);
  for (const c of css) next[c] = stripCss(read(join(from, c))).replace(/(animation-delay:[^;}!]+)!important/g, "$1").replace(/animation-duration:\s*\.0\d*s\s*!important/g, "animation-duration:0s!important"); // 줄임 동작의 0s 를 이기지 않게(tests/reduced-motion-root)
  // 하나씩 멈추면 고칠 것이 몇인지 모른다: 다 돌려 본 뒤 한꺼번에 알린다.
  if (MISS.length) throw new Error(`ui-swaps: 화면 원본이 바뀌어 못 찾은 것 ${MISS.length}개 — 표를 맞춰 주세요\n  ${MISS.join("\n  ")}`);
  const left = Object.entries(next).flatMap(([file, text]) => LEFTOVER.flatMap((word) => text.split(word).slice(0, -1).map((before, i, all) => `${file} ${word}: ${before.slice(-70).replace(/\s+/g, " ")}▶${text.slice(all.slice(0, i + 1).join(word).length).slice(0, 60).replace(/\s+/g, " ")}`)));
  if (left.length) throw new Error(`보기 글자가 남음 ${left.length}곳 — scripts/ui-swaps.mjs 에 더해 주세요\n  ${left.join("\n  ")}`);
  rmSync(join(UI, "js"), { recursive: true, force: true });
  rmSync(join(UI, "css"), { recursive: true, force: true });
  for (const [path, text] of Object.entries(next)) put(join(UI, path), text);
  put(join(UI, "order.json"), `${JSON.stringify({ css, js: ["moves", ...names] }, null, 1)}\n`);

  // 그림 · 소리: 화면이 부르는 것만.
  const mv = readdirSync(join(from, "mv")).filter((f) => f.endsWith(".webp"));
  const clips = vm.runInNewContext(`${read(join(from, "js", "mvs.js"))};MVS`); // [너비, 높이, 장수, 칸, 되풀이, mv2 이면 1]
  const lost = Object.keys(clips).filter((k) => !existsSync(join(from, clips[k][5] ? "mv2" : "mv", `${k}.webp`)));
  if (lost.length) console.warn(`동작 그림이 없음: ${lost.join(", ")}`);
  const looks = Object.keys(vm.runInNewContext(`${read(join(from, "js", "looks.js"))};LOOKS`));
  const files = [
    ...Object.keys(clips).filter((k) => !lost.includes(k)).map((k) => `${clips[k][5] ? "mv2" : "mv"}/${k}.webp`),
    ...mv.filter((f) => !Object.hasOwn(clips, f.slice(0, -5)) && /^([fm]_body_|mk_|bd_)/.test(f)).map((f) => `mv/${f}`),
    ...looks.map((k) => `look/${k}.webp`),
    ...readdirSync(join(from, "look")).filter((f) => /^me_.*\.webp$/.test(f)).map((f) => `look/${f}`),
    ...readdirSync(join(from, "face")).filter((f) => /^me_[fm]\.webp$/.test(f)).map((f) => `face/${f}`),
    ...ASSETS.flatMap(([dir, want]) => walk(join(from, dir)).filter((f) => want.test(f)).map((f) => `${dir}/${f}`)),
    ...readdirSync(join(from, "snd")).filter((f) => f.endsWith(".mp3")).map((f) => `snd/${f}`),
  ];
  // 3D 몸(자리 값과 뼈대)은 js 묶음에 안 넣고 동작 화면이 부를 때 받는다.
  const bodies = readdirSync(join(from, "js")).filter((f) => /^m9body_[fm]\.js$/.test(f));
  for (const f of bodies) put(join(UI, "m9", f), read(join(from, "js", f)));
  put(join(UI, "m9", "bodylow.js"), bodyLow(from));
  for (const dir of DIRS) {
    const want = new Set(dir === "still" ? Object.keys(clips).map((k) => `still/${k}.webp`) : [...files, ...bodies.map((f) => `m9/${f}`), "m9/bodylow.js", "m9/three.min.js", "m9/three.LICENSE.txt"].filter((f) => f.startsWith(`${dir}/`)));
    if (existsSync(join(UI, dir))) for (const f of walk(join(UI, dir))) if (!want.has(`${dir}/${f}`)) rmSync(join(UI, dir, f));
  }
  const redo = new Set(), held = holdCoach(files.filter((f) => /^data\/ct_/.test(f)).map((f) => [f, read(join(from, f))]));
  let copied = 0;
  for (const [f, text] of held) if (!existsSync(join(UI, f)) || read(join(UI, f)) !== text) put(join(UI, f), text);
  for (const f of files) {
    if (held.has(f)) continue;
    const to = join(UI, f), a = statSync(join(from, f)), b = existsSync(to) && statSync(to);
    if (b && b.size === a.size && b.mtimeMs >= a.mtimeMs) continue; // 이천 개를 다 읽어 견주면 몇 분 걸린다
    const bytes = readFileSync(join(from, f));
    if (existsSync(to) && readFileSync(to).equals(bytes)) continue;
    put(to, bytes);
    redo.add(f);
    copied += 1;
  }
  for (const [k, clip] of Object.entries(clips)) {
    const f = `${clip[5] ? "mv2" : "mv"}/${k}.webp`;
    if (!lost.includes(k) && (redo.has(f) || !existsSync(join(UI, "still", `${k}.webp`)))) put(join(UI, "still", `${k}.webp`), await still(join(UI, f), clip));
  }
  checkAssets(true);
  console.log(`옮김: js ${names.length + 1} · css ${css.length} · 그림과 소리 ${files.length}(새로 ${copied})`);
}

/** 화면이 부르는 파일이 하나라도 없으면 멈춘다. write 면 지금 있는 것을 목록(ui/files.json)으로 적는다. */
function checkAssets(write) {
  const now = listAssets(UI), list = join(UI, "files.json"), table = (f, name) => vm.runInNewContext(`${read(join(UI, "js", f))};${name}`);
  const texts = ["js", "css"].flatMap((d) => readdirSync(join(UI, d)).filter((f) => /\.(js|css)$/.test(f)).map((f) => read(join(UI, d, f)))).concat(readdirSync(SRC).filter((f) => /\.(js|css)$/.test(f)).map((f) => read(join(SRC, f))));
  // 소리 폴더마다 표(pn.json)가 있으면 표의 이름은 하나하나 있어야 한다.
  const spoken = DIRS.filter((d) => d.startsWith("snd") && existsSync(join(UI, d, "pn.json"))).flatMap((d) => Object.keys(JSON.parse(read(join(UI, d, "pn.json")))).map((k) => `${d}/${k}.mp3`));
  const lost = missingAssets({ texts, dead: DEAD_REF, files: Object.keys(now), clips: table("mvs.js", "MVS"), looks: Object.keys(table("looks.js", "LOOKS")), spoken });
  if (!write && existsSync(list)) lost.push(...differs(JSON.parse(read(list)), now));
  if (lost.length) throw new Error(`화면이 부르는 파일 ${lost.length}개가 없음: ${lost.slice(0, 40).join(", ")}`);
  if (write) put(list, JSON.stringify(now, null, 0) + "\n");
}

/** 확인이 덜 끝난 코치 줄을 뺀다. 표의 줄을 다 못 찾으면 글이 바뀐 것이니 멈춘다(모르는 새 빠지지 않은 채 나가지 않게). */
export function holdCoach(files, hold = COACH_HOLD) {
  const left = new Set(hold), out = new Map();
  for (const [f, text] of files) {
    const list = JSON.parse(text), keep = list.filter(([, say]) => !hold.includes(coachKey(say)) || void left.delete(coachKey(say)));
    out.set(f, keep.length === list.length ? text : JSON.stringify(keep));
  }
  if (left.size) throw new Error(`확인이 덜 끝난 코치 줄 ${left.size}개를 못 찾음(글이 바뀌었으면 ui-swaps 의 COACH_HOLD 를 다시 만들기): ${[...left].join(", ")}`);
  return out;
}
const coachKey = (say) => createHash("sha256").update(say.map((t) => t.replace(/\s+/g, " ").trim()).join(" ")).digest("hex").slice(0, 10);

// ── 2. 만들기 ─────────────────────────────────────────────────────

/** 처음 정하는 값. 화면 js 보다 먼저 온다(한국 날짜 · 시각, 기록의 날짜, 코스 없음). bestRec: [["5km","24:10"], …] 최고 기록(real-b.js 가 다시 정한다), PAGE: 약관 같은 사이트 쪽 열기(real-a.js). */
/** 지금 없는 테마(white, black)만 가리키는 고름은 뺀다: 아무 데도 안 맞는데 화면을 바꿀 때마다 모든 칸에서 찾아본다(565). */
export function liveThemes(text) {
  const root = postcss.parse(text);
  const bare = (s) => s.replace(/:(?:not|is|where|has)\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\)/g, "");
  root.walkRules((r) => {
    if (r.parent.type === "atrule" && /keyframes/.test(r.parent.name) || !/data-th="?(?:white|black)/.test(r.selector)) return;
    const keep = r.selectors.filter((s) => !/\[data-th="?(?:white|black)"?\]/.test(bare(s)));
    if (!keep.length) r.remove();
    else if (keep.length < r.selectors.length) r.selectors = keep;
  });
  root.walkAtRules((a) => { if (a.nodes && !a.nodes.length) a.remove(); });
  return root.toString();
}

const PRELUDE = `const kstNow=()=>new Date(Date.now()+324e5),kstHour=()=>kstNow().getUTCHours(),kstDay=()=>{const d=kstNow();return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())},
recDay=(x)=>x[5]&&x[5].dt?pd(x[5].dt):new Date(T0.getFullYear(),T0.getMonth(),x[0]),NOCRS=()=>({i:"",n:"달리기",k:"",c:"",a:HERE[0],g:HERE[1],d:0,km:0,l:false,p:[HERE.slice(),HERE.slice()],ph:""}),
NOWX={h:0,H:12,day:0,t:null,mm:0,sn:0,pp:0,w:0,pm:null,pf:null},PLC={k:"",on:false,rg:"",pick:0};
// 먼지: W 의 한 칸은 g10 · g25(등급 0~3), bn(나쁜 쪽 이름), fc(잰 값이 아니라 그날 예보면 1)를 가진다. 예보는 하루 단위라 시각이 아니라 날로 말한다.
const dusty=(x)=>x.g10>1||x.g25>1,dsd=(x)=>x.day?"내일":"오늘",dsv=(x)=>x.g10>2||x.g25>2?"매우 ":"",
dwn=(x)=>x.fc?dsd(x)+" 먼지 나쁨":x.bn+" 나쁨",dsy=(x)=>x.fc?dsd(x)+" "+x.bn+" "+dsv(x)+"나쁨":x.bn+" "+dsv(x)+"나쁨";
let bestRec=()=>[],PAGE=()=>{},NONE=()=>"",PLACE="";`;

const NEXT_PUBLIC = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY", "AUTH_NAVER", "GARMIN_CLIENT_ID", "NAVER_MAP_KEY_ID", "LAUNCH_PHASE", "BUILD_DAY", "BUILD_SHA", "WEATHER_DEV_FALLBACK"];

const REACT_HOOKS = ["useCallback", "useEffect", "useId", "useMemo", "useRef", "useState", "useSyncExternalStore"];

/** 사이트 lib 를 묶어 window.RB 로. b.ts 가 없으면 빈 것으로 본다. 무거운 것은 부를 때 받는 조각으로 나뉜다. */
async function buildLib() {
  const define = { "process.env": "{}", "process.env.NODE_ENV": '"production"', global: "globalThis" };
  for (const name of NEXT_PUBLIC) define[`process.env.NEXT_PUBLIC_${name}`] = JSON.stringify(process.env[`NEXT_PUBLIC_${name}`] ?? "");
  const result = await build({
    absWorkingDir: SITE, entryPoints: { rb: "ui-src/index.ts" }, bundle: true, splitting: true, format: "esm", minify: true, charset: "utf8", legalComments: "none",
    target: "es2022", jsx: "automatic", outdir: join(OUT, "js"), entryNames: "[name]-[hash]", chunkNames: "c-[hash]", metafile: true, logLevel: "error", define, tsconfig: "tsconfig.json",
    plugins: [{
      name: "robom-ui-b",
      setup(b) {
        // 이 묶음은 React 로 그리지 않는다. lib 파일에 함께 든 훅(use…)이 이름만 부르므로 빈 것으로 바꿔 몸집을 줄인다.
        b.onResolve({ filter: /^react$/ }, () => ({ path: "react", namespace: "hooks" }));
        b.onResolve({ filter: /^react-dom/ }, () => ({ errors: [{ text: "화면 묶음(ui-src)에서는 React 로 그릴 수 없음" }] }));
        b.onLoad({ filter: /.*/, namespace: "hooks" }, () => ({ contents: REACT_HOOKS.map((name) => `export const ${name}=()=>{throw new Error("no react")};`).join(""), loader: "js" }));
        b.onResolve({ filter: /^virtual:ui-b$/ }, () => (!WITHOUT_B && existsSync(join(SRC, "b.ts")) ? { path: join(SRC, "b.ts") } : { path: "ui-b", namespace: "empty" }));
        b.onLoad({ filter: /[\\/]ui-src[\\/].*\.js$/ }, ({ path }) => ({ contents: sab(read(path)), loader: "js" }));
        b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "export {};", loader: "js" }));
      },
    }],
  });
  const outputs = Object.entries(result.metafile.outputs);
  const [entry] = outputs.find(([, o]) => o.entryPoint === "ui-src/index.ts");
  const rel = (path) => relative(OUT, resolve(SITE, path));
  const first = [entry];
  for (const i of first) for (const imp of result.metafile.outputs[i].imports) if (imp.kind === "import-statement" && !first.includes(imp.path)) first.push(imp.path);
  // 나중 묶음의 lib(b.ts): 처음 것에 이미 든 조각은 뺀다.
  const late = outputs.filter(([, o]) => /ui-b$|ui-src\/b\.ts$/.test(o.entryPoint ?? "")).map(([p]) => p);
  for (const i of late) for (const imp of result.metafile.outputs[i].imports) if (imp.kind === "import-statement" && !late.includes(imp.path) && !first.includes(imp.path)) late.push(imp.path);
  return { entry: rel(entry), first: first.map((p) => rel(p)), late: late.map((p) => rel(p)) };
}

/** 이 문장이 맨 위에 만드는 이름(const · let · function · class · window.이름 =). */
function topNames(st) {
  const names = [], add = (n) => (ts.isIdentifier(n) ? names.push(n.text) : n.elements.forEach((e) => e.name && add(e.name)));
  if (ts.isVariableStatement(st)) st.declarationList.declarations.forEach((d) => add(d.name));
  else if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name) names.push(st.name.text);
  return names;
}
const tree = (name, text) => ts.createSourceFile(`${name}.js`, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);

/**
 * 화면 파일을 먼저 받는 것과 나중 것으로 가른다. 차례는 order.json 그대로.
 * 먼저 것이 나중 이름을 부르면 아직 없는 이름이라 화면이 멈춘다 → 표(FIRST_MAY)에 없는 자리는 여기서 잡는다.
 */
function splitUi(files, first, late) {
  const out = { first: [], hoist: [], late: [] };
  for (const [name, text] of files) {
    if (FIRST_JS.includes(name)) { out.first.push([name, FIRST_FIX.reduce((t, [a, b]) => t.replaceAll(a, b), text)]); continue; }
    const want = new Set(FIRST_NAMES[name] ?? []), t = tree(name, text), rest = [];
    let from = 0;
    if (want.size) for (const st of t.statements) {
      const names = topNames(st);
      if (!names.some((n) => want.has(n))) continue;
      names.forEach((n) => want.delete(n));
      rest.push(text.slice(from, st.getStart(t)));
      if (ts.isVariableStatement(st)) {
        // 한 문장에 여럿이면 그 이름만 떼어 낸다.
        const kind = st.declarationList.getText(t).match(/^\w+/)[0], [go, stay] = [true, false].map((y) => st.declarationList.declarations.filter((d) => ts.isIdentifier(d.name) && FIRST_NAMES[name].includes(d.name.text) === y).map((d) => d.getText(t)));
        if (go.length + stay.length !== st.declarationList.declarations.length) throw new Error(`ui-swaps FIRST_NAMES: ${name}.js 의 ${names.join(", ")} 를 못 떼어 냄`);
        out.hoist.push([name, `${kind} ${go.join(", ")};`]);
        if (stay.length) rest.push(`${kind} ${stay.join(", ")};`);
      } else out.hoist.push([name, st.getText(t)]);
      from = st.end;
    }
    if (want.size) throw new Error(`ui-swaps FIRST_NAMES: ${name}.js 에서 ${[...want].join(", ")} 를 못 찾음`);
    out.late.push([name, rest.join("") + text.slice(from)]);
  }
  for (const [a] of FIRST_FIX) if (!files.some(([n, t]) => FIRST_JS.includes(n) && t.includes(a))) throw new Error(`ui-swaps FIRST_FIX: ${a} 를 못 찾음`);

  // ── 부르는 자리 보기 ──
  const heads = (list) => new Set(list.flatMap(([n, t]) => { const f = tree(n, t); return [...f.statements.flatMap(topNames), ...[...t.matchAll(/\bwindow\.(\w+) = /g)].map((m) => m[1])]; }));
  const early = [...out.hoist, ...out.first, ...first], mine = heads(early), theirs = new Set([...heads([...out.late, ...late])].filter((n) => !mine.has(n)));
  const bad = [];
  for (const [name, text] of early) {
    const f = tree(name, text);
    const walk = (node, top, seen) => {
      if (ts.isFunctionLike(node) || ts.isBlock(node) || ts.isForStatement(node) || ts.isForOfStatement(node) || ts.isForInStatement(node) || ts.isCatchClause(node)) seen = new Set([...seen, ...locals(node)]);
      if (ts.isIdentifier(node) && theirs.has(node.text) && !seen.has(node.text) && isUse(node)) {
        const may = FIRST_MAY[name] ?? {};
        if (![...top, ""].some((n) => may[n]?.includes(node.text))) bad.push(`${name}.js ${top[0] ?? ""}: ${node.text}`);
      }
      ts.forEachChild(node, (c) => walk(c, top, seen));
    };
    for (const st of f.statements) {
      if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) walk(d, ts.isIdentifier(d.name) ? [d.name.text] : [], new Set());
      else walk(st, topNames(st), new Set());
    }
  }
  if (bad.length) throw new Error(`먼저 받는 파일이 나중 이름을 부름(ui-swaps 의 FIRST_* 표를 봐 주세요):\n  ${[...new Set(bad)].join("\n  ")}`);
  return out;
}
/** 값으로 쓴 이름인가(칸 이름 · 속성 이름이 아니라). */
function isUse(id) {
  const p = id.parent;
  if (ts.isPropertyAccessExpression(p)) return p.name !== id;
  if (ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p) || ts.isGetAccessor(p) || ts.isSetAccessor(p)) return p.name !== id;
  return !(ts.isBindingElement(p) && p.propertyName === id);
}
/** 이 칸 안에서 만든 이름(안쪽 함수의 것은 빼고). */
function locals(scope) {
  const names = [], add = (n) => (ts.isIdentifier(n) ? names.push(n.text) : n.elements.forEach((e) => e.name && add(e.name)));
  const look = (node) => {
    if ((ts.isVariableDeclaration(node) || ts.isParameter(node)) && node.name) add(node.name);
    if (ts.isFunctionDeclaration(node) && node.name) names.push(node.name.text);
    if (node !== scope && ts.isFunctionLike(node)) return;
    ts.forEachChild(node, look);
  };
  look(scope);
  return names;
}

/** 화면이 부르는 자료(site/ui/data)는 오래 담아 두는 주소라, 내용이 바뀌면 이름도 바뀌게 폴더 하나로 묶어 이름을 붙인다. */
function nameData() {
  const list = walk(join(UI, "data")).sort();
  if (!list.length) return (text) => text;
  const dir = `data/u-${sha(list.map((f) => f + sha(readFileSync(join(UI, "data", f)))).join())}`;
  lay(join(UI, "data"), join(OUT, dir));
  return (text) => text.replace(/(["'`])data\//g, `$1${dir}/`);
}

/** 아래 여백은 --sab 를 먼저 본다. 앱은 시스템 단추 자리를 스스로 비우므로 0(index.html 첫머리), 브라우저는 이 이름이 없어 env 값 그대로. css 와 js 안의 글 둘 다. */
const sab = (text) => text.replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, "var(--sab,$&)");

async function buildUi() {
  const order = JSON.parse(read(join(UI, "order.json")));
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const source = (list) => list.filter((n) => existsSync(join(SRC, `${n}.js`))).map((n) => [n, read(join(SRC, `${n}.js`))]);
  const realFirst = source(["real-a"]), realLate = source(["real-a-late", ...(WITHOUT_B ? [] : ["real-b"])]);
  // 화면 js 는 네 파일: 먼저 받는 것(app: 틀과 오늘 화면) · 나중 묶음(late: 훈련 · 헬스 · 달리기 · 대회 · 코스 · 모임 · 나) · 넓은 틀(wide) · 진짜 자료(real).
  // 전역 이름을 나눠 쓰는 보통 스크립트라 늘 이 차례로 돈다. 받는 때는 ui-src/real-a.js 의 LATE 가 정한다.
  const all = [];
  const pack = async (name, list) => {
    const parts = list.map(sab);
    all.push(...parts);
    const text = (await transform(parts.join("\n;\n"), { loader: "js", minify: true, charset: "utf8", legalComments: "none", target: "es2022", logLevel: "error" })).code;
    const file = `js/${name}-${sha(text)}.js`;
    put(join(OUT, file), text);
    return file;
  };
  const named = nameData();
  const files = order.js.map((n) => [n, named(read(join(UI, "js", `${n}.js`)))]), only = (list) => list.map(([, text]) => text);
  const { first, hoist, late } = splitUi(files.filter(([n]) => !WIDE_JS.includes(n)), realFirst, realLate);
  const appParts = [PRELUDE, ...only(hoist), ...only(first), ...only(realFirst), "REAL.start();"], appName = await pack("app", appParts);
  const lateName = await pack("late", ["LATE.open();", ...only(late)]);
  const wideName = await pack("wide", only(files.filter(([n]) => WIDE_JS.includes(n))));
  const realName = await pack("real", ["if (window.WIDE) for (const f of REAL.wides.splice(0)) f();", ...only(realLate), "REAL.late();"]);
  const pcOrder = PC ? JSON.parse(read(join(SITE, "ui-pc", "order.json"))) : null;
  const pcName = PC ? await pack("pc", [...pcOrder.js.map((n) => read(join(SITE, "ui-pc", "js", `${n}.js`))), read(join(SRC, "real-pc.js"))]) : "";
  // 네 파일은 전역을 나눠 쓴다: 같은 이름을 두 번 만들면(const · let) 브라우저가 뒤 파일을 통째로 버린다. 이어 붙여 읽어 미리 잡는다.
  await transform(all.join("\n;\n"), { loader: "js", target: "es2022", logLevel: "error" });

  // css 도 둘로: 모두가 받는 것과 넓은 틀 것. 진짜용 고침(real.css)은 늘 맨 뒤에 와야 해서 두 파일 끝에 다 붙인다.
  const fix = existsSync(join(SRC, "real.css")) ? read(join(SRC, "real.css")) : "";
  const paint = async (name, files, pick = (t) => t) => {
    const text = liveThemes((await transform(sab(pick([...files.map((c) => read(join(UI, c))), fix].join("\n")).replaceAll("env(safe-area-inset-top)", "var(--sat,env(safe-area-inset-top))")), { loader: "css", minify: true, charset: "utf8", target: "es2022", logLevel: "error" })).code);
    const file = `css/${name}-${sha(text)}.css`;
    put(join(OUT, file), text);
    return file;
  };
  const cssName = await paint("app", order.css.filter((c) => !WIDE_CSS.includes(c)));
  // 휴대폰에서 오늘 화면으로 여는 사람은 오늘에 드는 것만 먼저. 온전한 css 는 나중 묶음과 함께 받는다.
  const cssFirst = await paint("first", order.css.filter((c) => !WIDE_CSS.includes(c)), (t) => firstCss(t, [...appParts, read(join(SRC, "index.html"))]));
  const wideCss = await paint("wide", order.css.filter((c) => WIDE_CSS.includes(c)));

  // 따로 뜨는 톡방 창과 업무 모양의 문서 목록
  if (PC) {
    const st = ["pc278_st", "pc278_doc"], css = await paint("pcw", ["../ui-pc/css/pc278.css"]);
    for (const n of ["pc278", "pc278_ls"]) {
      const js = await pack(n === "pc278" ? "pcw" : "pcl", [...st, n].map((f) => read(join(SITE, "ui-pc", "js", `${f}.js`))));
      put(join(OUT, `${n}.html`), read(join(SITE, "ui-pc", `${n}.html`)).replace("{css}", css).replace("{js}", js));
    }
  }
  const pcCss = PC ? await paint("pc", pcOrder.css.map((n) => join("..", "ui-pc", "css", `${n}.css`))) : "";

  const lib = await buildLib();
  const data = await writeUiData(SITE, OUT);
  for (const dir of DIRS) if (dir !== "data" && existsSync(join(UI, dir))) lay(join(UI, dir), join(OUT, dir));

  if (PC) for (const f of readdirSync(join(SITE, "ui-pc", "img"))) { rmSync(join(OUT, "img", f), { force: true }); cpSync(join(SITE, "ui-pc", "img", f), join(OUT, "img", f)); }
  checkAssets(false);
  const three = join(UI, "m9", "three.min.js");
  // 화면은 r128 에 맞춰 만들었다. 다른 판이 들어오면 몸이 다르게 그려지므로 멈춘다.
  if (existsSync(three) && !readFileSync(three, "utf8").includes('"128"')) throw new Error("site/ui/m9/three.min.js 가 r128 이 아님");
  if (!existsSync(join(UI, "m9", "three.min.js"))) console.warn("site/ui/m9/three.min.js 가 없음 — 3D 마네킹 대신 멈춘 그림이 나옴(three.js r128)");

  // 사이트 알림 띠(components/notice/TermsNoticeBand)와 같은 글. 로그인 문을 켜면 그쪽과 함께 내려간다.
  const { LOGIN_NOTICE, koreanDateOf } = await import("../data/legal.ts"), { LOGIN_GATE_ON } = await import("../lib/site.ts");
  const note = LOGIN_GATE_ON || !LOGIN_NOTICE ? "" : `${koreanDateOf(LOGIN_NOTICE.effective).replace(/^\d+년 /, "")}부터 로봄은 ${LOGIN_NOTICE.title}`;

  const html = read(join(SRC, "index.html"))
    // 처음 온 사람(동네를 안 정함)은 서울 날씨를 본다. 코드가 다 오기 전에 날씨 파일을 먼저 부르기 시작해, 틀만 뜬 채 비는 시간을 줄인다.
    // 스타일 줄보다 앞에 둔다: 그 뒤의 스크립트는 스타일이 다 올 때까지 안 돈다.
    .replace("<!--css-->", (mark) => `<script>try{localStorage.getItem("robom:region:v1")||${JSON.stringify(EARLY_WEATHER)}.forEach(u=>fetch(u,{credentials:"omit",referrerPolicy:"no-referrer"}).catch(()=>0))}catch{}</script>\n${mark}`)
    .replace("<!--css-->", `<script>window.__CSS=KIND==="phone"&&Math.min(screen.width,screen.height)<600&&!/^#(train|race|course|meet|me|room=|meetup=)/.test(location.hash)?${JSON.stringify(cssName)}:"";document.write('<link rel="stylesheet" id="css1" href="'+(__CSS?${JSON.stringify(cssFirst)}:${JSON.stringify(cssName)})+'">')</script>`)
    .replace("<!--js-->", [
      ...lib.first.slice(1).map((p) => `<link rel="modulepreload" href="${p}">`),
      `<script>window.__UI=${JSON.stringify({ data, note, wide: [wideName, wideCss], late: [lateName, realName], lib: lib.late })}</script>`,
      `<script type="module" src="${lib.entry}"></script>`,
      `<script defer src="${appName}"></script>`,
      // 넓은 틀은 휴대폰이 아니거나 이미 넓은 창일 때만. 그때는 나중 묶음도 처음에 다 쓰므로 미리 받기를 같이 건다.
      // 스위치가 켜지면 PC 와 태블릿의 브라우저는 새 PC 화면(ui-pc/)을 받는다. 로봄 앱 안의 태블릿은 달리기가 있어야 하므로 넓은 틀 그대로.
      `<script>if(KIND!=="phone"||Math.min(screen.width,screen.height)>=600){${PC ? `if(!window.ReactNativeWebView){__UI.big=__UI.pc=1;try{const q=JSON.parse(localStorage["robom:chat-stealth:v1"]);if(top===window&&innerWidth>=600&&matchMedia("(pointer:fine)").matches&&[q.all||q,...Object.values(q.rooms||{})].some(r=>r&&r.theme&&r.theme!=="off")){document.title="문서 목록.xlsx";document.write("<style id=lsp>html{background:#fff}body{visibility:hidden}</style>")}}catch(e){}__UI.late.push(${JSON.stringify(pcName)});document.write('<link rel="stylesheet" href="${pcCss}">'+__UI.late.map(u=>'<link rel="preload" as="script" href="'+u+'">').join(""))}else{` : ""}__UI.big=1;__UI.late.splice(1,0,__UI.wide[0]);document.write('<link rel="stylesheet" href="${wideCss}">${lib.late.map((p) => `<link rel="modulepreload" href="${p}">`).join("")}'+__UI.late.map(u=>'<link rel="preload" as="script" href="'+u+'">').join(""))${PC ? "}" : ""}}</script>`,
    ].join("\n"));
  put(join(OUT, "index.html"), html);

  const gz = (p) => gzipSync(readFileSync(join(OUT, p)), { level: 9 }).length;
  const rows = [["화면 js", gz(appName)], ["화면 css", gz(cssFirst)], ["사이트 lib(처음)", lib.first.reduce((n, p) => n + gz(p), 0)], ["index.html", gz("index.html")]];
  const total = rows.reduce((n, [, v]) => n + v, 0);
  console.log(`만듦: public/m/ — 처음 받는 js+css ${kb(total)}(gzip) = ${rows.map(([n, v]) => `${n} ${kb(v)}`).join(" · ")}`);
  const sum = (list) => list.reduce((n, p) => n + gz(p), 0);
  console.log(`오늘 화면이 뜬 뒤 미리 받는 묶음 ${kb(sum([lateName, realName, cssName, ...lib.late]))} = 화면 js ${kb(gz(lateName))} · 온전한 css ${kb(gz(cssName))} · 진짜 자료 js ${kb(gz(realName))} · 사이트 lib ${kb(sum(lib.late))}`);
  console.log(`넓은 틀(PC · 태블릿만 더 받음) ${kb(gz(wideName) + gz(wideCss))}`);
  const LIMIT = 200 * 1024;
  if (total > LIMIT) throw new Error(`처음 받는 양 ${kb(total)} > 200KB`);
}

if (option("--from") !== undefined) {
  const from = resolve(option("--from"));
  if (!option("--from") || !existsSync(join(from, "index.html")) || !statSync(from).isDirectory()) throw new Error("--from 뒤에 화면 원본 폴더를 적어 주세요");
  await importUi(from);
}
if (!existsSync(join(UI, "order.json"))) throw new Error("site/ui/ 가 비어 있음 — --from 으로 먼저 옮겨 주세요");
await buildUi();
