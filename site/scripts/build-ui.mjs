// 새 화면(robom.kr/m/)을 만든다.
//   node scripts/build-ui.mjs                 site/ui/ + site/ui-src/ → site/public/m/ (배포 빌드가 prebuild 에서 부른다)
//     --out <폴더> 다른 곳에 만들기(시험), --without-b b.ts · real-b.js 없이
//   node scripts/build-ui.mjs --from <폴더>    화면 원본 폴더에서 필요한 파일만 site/ui/ 로 옮긴 다음 위와 같이 만든다
// site/ui/ 는 이 도구가 만든 결과다. 손으로 고치지 않는다 — 진짜용 고침은 ui-src/real-*.js 나 scripts/ui-swaps.mjs 에.
// public/m/ 은 저장소에 넣지 않는다(.gitignore). 파일 이름에 내용 해시가 붙는다.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";
import ts from "typescript";
import { writeUiData } from "./lib/ui-data.mjs";
import { EVERY, LATE, LEFTOVER, MOVE_JS, SKIP_JS, STAGE_JS, SWAPS, WIDE_CSS, WIDE_JS } from "./ui-swaps.mjs";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const UI = join(SITE, "ui");
const SRC = join(SITE, "ui-src");
const args = process.argv.slice(2);
const option = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1] ?? ""; };
const OUT = option("--out") ? resolve(option("--out")) : join(SITE, "public", "m");
/** --without-b: b.ts · real-b.js 를 빼고 만든다(한쪽만 볼 때). */
const WITHOUT_B = args.includes("--without-b");
const read = (path) => readFileSync(path, "utf8");
const put = (path, data) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, data); };
const sha = (data) => createHash("sha256").update(data).digest("hex").slice(0, 10);
const kb = (n) => `${(n / 1024).toFixed(1)}KB`;

// ── 1. 옮기기(--from) ──────────────────────────────────────────────

/** 맨 위 문장에서 이름으로 찾아 바꾼다. 못 찾으면 멈춘다(시안이 바뀌어 표가 안 맞는 것). */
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
      if (job.op === "fn" && ts.isFunctionDeclaration(st) && st.name.text === job.name) { hit += 1; edits.push([st.body.getStart(tree), st.body.end, job.to]); }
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
    if (job.op === "cut" && job.deep) {
      const visit = (node) => {
        if ((ts.isExpressionStatement(node) || ts.isBlock(node)) && node.getText(tree).slice(0, 400).replace(/\s+/g, " ").startsWith(job.starts)) { hit += 1; edits.push([node.getStart(tree), node.end, ""]); return; }
        ts.forEachChild(node, visit);
      };
      visit(tree);
    }
    if (!hit) throw new Error(`ui-swaps: ${file}.js 에서 ${job.op} ${job.name ?? job.starts ?? job.from} 를 못 찾음(화면 원본이 바뀜 — 표를 맞춰 주세요)`);
  }
  // 겹치는 것(let 과 init)은 자리가 달라 뒤에서부터 바꾸면 된다.
  return edits.sort((a, b) => b[0] - a[0]).reduce((text, [from, to, next]) => text.slice(0, from) + next + text.slice(to), source);
}

/** 3D 동작표에서 화면이 쓰는 것(이름 · 부위 · 시간 · 횟수 · 한쪽씩)만 뽑는다. 자세 숫자는 사진 동작에 필요 없다. */
function movesOnly(from) {
  const window = {};
  const box = vm.createContext({ window, Math, Object, Array, console });
  vm.runInContext("globalThis.window=window;", box);
  for (const name of MOVE_JS) vm.runInContext(`${read(join(from, "js", `${name}.js`))}\n;for(const k in window)globalThis[k]=window[k];`, box, { filename: name });
  const keep = ["n", "g", "tint", "T", "hold", "reps", "side", "of"];
  const out = {};
  for (const [k, m] of Object.entries(window.MOVES)) out[k] = Object.fromEntries(keep.filter((x) => m[x] !== undefined).map((x) => [x, m[x]]));
  const stage = read(join(from, "js", `${STAGE_JS}.js`));
  const shoe = stage.match(/const SHOE=(\([^)]*\)=>\[[\s\S]*?\]);S\.SHOE=SHOE;/);
  const rep = stage.match(/S\.rep=(\(k\)=>MOVES\[k\]\.T\.reduce\(\(a,b\)=>a\+b,0\));/);
  if (!shoe || !rep) throw new Error("stage.js 의 SHOE · rep 모양이 바뀜");
  return `const MOVES=${JSON.stringify(out)};\nconst Stage={mounts:new Set(),me:'m',FIT:{},palette:{},scan(){},kick(){},SHOE:${shoe[1]},rep:${rep[1]}};\n`;
}

const DIRS = ["mv", "mv2", "look", "face", "img", "snd"];
const stripCss = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s*\n+/g, "\n").trim() + "\n";

async function importUi(from) {
  const html = read(join(from, "index.html"));
  const css = [...html.matchAll(/<link rel="stylesheet" href="(css\/[^"]+)"/g)].map((m) => m[1]);
  const all = [...html.matchAll(/<script src="js\/([^"]+)\.js"/g)].map((m) => m[1]);
  if (css.length < 4 || all.length < 20) throw new Error("index.html 에서 css · js 줄을 못 읽음");
  const names = all.filter((n) => !SKIP_JS.has(n) && !MOVE_JS.includes(n) && n !== STAGE_JS);
  // 다 바꾼 뒤에 한꺼번에 쓴다: 표가 안 맞아 멈춰도 site/ui/ 는 그대로 남는다.
  const next = {};
  const tidy = async (code, name) => {
    let text = code;
    for (const [a, b] of EVERY) text = text.replaceAll(a, b);
    // 주석만 빼고 이름은 그대로(파일끼리 전역 이름을 나눠 쓴다).
    const same = { loader: "js", charset: "utf8", legalComments: "none", target: "es2022", sourcefile: name, logLevel: "error" };
    // 빈칸을 한 번 없애야 속성 사이의 주석까지 다 빠진다.
    return (await transform((await transform(text, { ...same, minifyWhitespace: true })).code, same)).code;
  };
  next["js/moves.js"] = await tidy(movesOnly(from), "moves.js");
  // 화면 파일은 "주석 빼기 → 바꾸기 표" 차례: 표의 자리는 빈칸이 고른 모양에서 찾는다.
  for (const n of names) next[`js/${n}.js`] = await tidy(LATE.reduce((text, [a, b]) => text.replaceAll(a, b), swap(n, await tidy(read(join(from, "js", `${n}.js`)), n))), n);
  for (const c of css) next[c] = stripCss(read(join(from, c))).replace(/(animation-delay:[^;}!]+)!important/g, "$1"); // 줄임 동작의 0s 를 이기지 않게(tests/reduced-motion-root)
  const left = LEFTOVER.filter((word) => Object.values(next).some((text) => text.includes(word)));
  if (left.length) throw new Error(`보기 글자가 남음: ${left.join(", ")} — scripts/ui-swaps.mjs 에 더해 주세요`);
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
    ...mv.filter((f) => !clips[f.slice(0, -5)] && /^([fm]_body_|mk_|bd_)/.test(f)).map((f) => `mv/${f}`),
    ...looks.map((k) => `look/${k}.webp`),
    ...readdirSync(join(from, "look")).filter((f) => /^me_.*\.webp$/.test(f)).map((f) => `look/${f}`),
    ...readdirSync(join(from, "face")).filter((f) => /^me_[fm]\.webp$/.test(f)).map((f) => `face/${f}`),
    ...readdirSync(join(from, "img")).filter((f) => f === "runner.webp").map((f) => `img/${f}`),
    ...readdirSync(join(from, "snd")).filter((f) => f.endsWith(".mp3")).map((f) => `snd/${f}`),
  ];
  for (const dir of DIRS) {
    const want = new Set(files.filter((f) => f.startsWith(`${dir}/`)));
    if (existsSync(join(UI, dir))) for (const f of readdirSync(join(UI, dir))) if (!want.has(`${dir}/${f}`)) rmSync(join(UI, dir, f));
  }
  let copied = 0;
  for (const f of files) {
    const bytes = readFileSync(join(from, f));
    const to = join(UI, f);
    if (existsSync(to) && readFileSync(to).equals(bytes)) continue;
    put(to, bytes);
    copied += 1;
  }
  console.log(`옮김: js ${names.length + 1} · css ${css.length} · 그림과 소리 ${files.length}(새로 ${copied})`);
}

// ── 2. 만들기 ─────────────────────────────────────────────────────

/** 처음 정하는 값. 화면 js 보다 먼저 온다(한국 날짜 · 시각, 기록의 날짜, 코스 없음). bestRec: [["5km","24:10"], …] 최고 기록(real-b.js 가 다시 정한다), PAGE: 약관 같은 사이트 쪽 열기(real-a.js). */
const PRELUDE = `const kstNow=()=>new Date(Date.now()+324e5),kstHour=()=>kstNow().getUTCHours(),kstDay=()=>{const d=kstNow();return new Date(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())},
recDay=(x)=>x[5]&&x[5].dt?pd(x[5].dt):new Date(T0.getFullYear(),T0.getMonth(),x[0]),NOCRS=()=>({i:"",n:"달리기",k:"",c:"",a:HERE[0],g:HERE[1],d:0,km:0,l:false,p:[HERE.slice(),HERE.slice()],ph:""}),
NOWX={h:0,H:12,day:0,t:null,mm:0,sn:0,pp:0,w:0,pm:null,pf:null},PLC={k:"",on:false,rg:"",pick:0};
// 먼지: W 의 한 칸은 g10 · g25(등급 0~3), bn(나쁜 쪽 이름), fc(잰 값이 아니라 그날 예보면 1)를 가진다. 예보는 하루 단위라 시각이 아니라 날로 말한다.
const dusty=(x)=>x.g10>1||x.g25>1,dsd=(x)=>x.day?"내일":"오늘",dsv=(x)=>x.g10>2||x.g25>2?"매우 ":"",
dwn=(x)=>x.fc?dsd(x)+" 먼지 나쁨":x.bn+" 나쁨",dsy=(x)=>x.fc?dsd(x)+" "+x.bn+" "+dsv(x)+"나쁨":x.bn+"가 "+dsv(x)+"나빠요";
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
        b.onLoad({ filter: /.*/, namespace: "empty" }, () => ({ contents: "export {};", loader: "js" }));
      },
    }],
  });
  const outputs = Object.entries(result.metafile.outputs);
  const [entry] = outputs.find(([, o]) => o.entryPoint === "ui-src/index.ts");
  const rel = (path) => relative(OUT, resolve(SITE, path));
  const first = [entry];
  for (const i of first) for (const imp of result.metafile.outputs[i].imports) if (imp.kind === "import-statement" && !first.includes(imp.path)) first.push(imp.path);
  return { entry: rel(entry), first: first.map((p) => rel(p)) };
}

async function buildUi() {
  const order = JSON.parse(read(join(UI, "order.json")));
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const real = ["real-a.js", ...(WITHOUT_B ? [] : ["real-b.js"])].filter((f) => existsSync(join(SRC, f)));
  // 화면 js 는 세 파일: 모두가 받는 것(app) · 넓은 틀(wide, 휴대폰은 처음에 안 받음) · 진짜 자료(real). 전역 이름을 나눠 쓰는 보통 스크립트라 차례만 지키면 된다.
  const all = [];
  const pack = async (name, parts) => {
    all.push(...parts);
    const text = (await transform(parts.join("\n;\n"), { loader: "js", minify: true, charset: "utf8", legalComments: "none", target: "es2022", logLevel: "error" })).code;
    const file = `js/${name}-${sha(text)}.js`;
    put(join(OUT, file), text);
    return file;
  };
  const screens = (names) => names.map((n) => read(join(UI, "js", `${n}.js`)));
  const appName = await pack("app", [PRELUDE, ...screens(order.js.filter((n) => !WIDE_JS.includes(n)))]);
  const wideName = await pack("wide", screens(order.js.filter((n) => WIDE_JS.includes(n))));
  const realName = await pack("real", [...real.map((f) => read(join(SRC, f))), "REAL.start();"]);
  // 세 파일은 전역을 나눠 쓴다: 같은 이름을 두 번 만들면(const · let) 브라우저가 뒤 파일을 통째로 버린다. 이어 붙여 읽어 미리 잡는다.
  await transform(all.join("\n;\n"), { loader: "js", target: "es2022", logLevel: "error" });

  // css 도 둘로: 모두가 받는 것과 넓은 틀 것. 진짜용 고침(real.css)은 늘 맨 뒤에 와야 해서 두 파일 끝에 다 붙인다.
  const fix = existsSync(join(SRC, "real.css")) ? read(join(SRC, "real.css")) : "";
  const paint = async (name, files) => {
    const text = (await transform([...files.map((c) => read(join(UI, c))), fix].join("\n"), { loader: "css", minify: true, charset: "utf8", target: "es2022", logLevel: "error" })).code;
    const file = `css/${name}-${sha(text)}.css`;
    put(join(OUT, file), text);
    return file;
  };
  const cssName = await paint("app", order.css.filter((c) => c !== WIDE_CSS));
  const wideCss = await paint("wide", order.css.filter((c) => c === WIDE_CSS));

  const lib = await buildLib();
  const data = await writeUiData(SITE, OUT);
  for (const dir of DIRS) if (existsSync(join(UI, dir))) cpSync(join(UI, dir), join(OUT, dir), { recursive: true });

  const html = read(join(SRC, "index.html"))
    .replace("<!--css-->", `<link rel="stylesheet" href="${cssName}">`)
    .replace("<!--js-->", [
      ...lib.first.slice(1).map((p) => `<link rel="modulepreload" href="${p}">`),
      `<script>window.__UI=${JSON.stringify({ data, wide: [wideName, wideCss] })}</script>`,
      `<script type="module" src="${lib.entry}"></script>`,
      `<script defer src="${appName}"></script>`,
      // 넓은 틀은 휴대폰이 아니거나 이미 넓은 창일 때만. 글로 써 넣어야 아래 줄과 차례가 지켜진다.
      `<script>if(KIND!=="phone"||Math.min(screen.width,screen.height)>=600)document.write('<link rel="stylesheet" href="${wideCss}"><script defer src="${wideName}"><\\/script>')</script>`,
      `<script defer src="${realName}"></script>`,
    ].join("\n"));
  put(join(OUT, "index.html"), html);

  const gz = (p) => gzipSync(readFileSync(join(OUT, p)), { level: 9 }).length;
  const rows = [["화면 js", gz(appName) + gz(realName)], ["화면 css", gz(cssName)], ["사이트 lib(처음)", lib.first.reduce((n, p) => n + gz(p), 0)], ["index.html", gz("index.html")]];
  const total = rows.reduce((n, [, v]) => n + v, 0);
  console.log(`만듦: public/m/ — 처음 받는 js+css ${kb(total)}(gzip) = ${rows.map(([n, v]) => `${n} ${kb(v)}`).join(" · ")}`);
  console.log(`넓은 틀(PC · 태블릿만 더 받음) ${kb(gz(wideName) + gz(wideCss))}`);
  const LIMIT = 250 * 1024;
  if (total > LIMIT) throw new Error(`처음 받는 양 ${kb(total)} > 250KB`);
}

if (option("--from") !== undefined) {
  const from = resolve(option("--from"));
  if (!option("--from") || !existsSync(join(from, "index.html")) || !statSync(from).isDirectory()) throw new Error("--from 뒤에 화면 원본 폴더를 적어 주세요");
  await importUi(from);
}
if (!existsSync(join(UI, "order.json"))) throw new Error("site/ui/ 가 비어 있음 — --from 으로 먼저 옮겨 주세요");
await buildUi();
