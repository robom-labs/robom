// 기기 저장 키 한눈에(사생활 빈틈 막기): 코드(app · components · lib · data — 시험 · scripts 빼고)에 나오는 robom 저장 키를 모두 모아
//  1) 개인정보 처리방침 8번 "쿠키와 브라우저 저장소"(data/legal.ts)에 적혀 있는가,
//  2) 사람에 딸린 키는 로그아웃 때(lib/auth/session forgetThisBrowser · PERSON_KEYS) 실제로 지워지는가를 본다.
// 키는 따옴표 · 백틱 글자(템플릿은 ${ 앞 머리 = 접두어)로 모은다 — 상수(const X = "robom:…")도 그 글자에서 잡힌다.
// 저장 키가 아닌 robom 글자(신호 이름 · 앱 메시지 · 주소 등)는 NOT_STORAGE 에, 사람과 상관없는 저장은 NOT_PERSON 에, 방침에 아직 안 적는 저장은
// NOT_IN_POLICY 에 까닭과 함께 적는다. 새 robom 글자가 생기면 방침 · 로그아웃 목록에 넣거나 이 목록 중 하나에 까닭을 적어야 통과해요. 느슨하게 고치지 않아요.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { register } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";

register("./support/ts-resolve.mjs", import.meta.url);

const SITE = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(SITE, path), "utf8");

// ── 코드에서 글자 모으기 ──
/** 주석을 빼고 따옴표 · 백틱 글자를 꺼낸다. 템플릿은 ${ 앞까지(prefix: true). 정규식 글자는 건너뛴다. */
function literalsOf(source) {
  const out = [];
  let i = 0;
  let prev = ""; // 바로 앞의 빈칸 아닌 글자(정규식 / 와 나누기 / 가르기)
  const n = source.length;
  while (i < n) {
    const c = source[i];
    const d = source[i + 1];
    if (c === "/" && d === "/") { while (i < n && source[i] !== "\n") i += 1; continue; }
    if (c === "/" && d === "*") { const end = source.indexOf("*/", i + 2); i = end < 0 ? n : end + 2; continue; }
    if (c === "/" && (prev === "" || "(,=:[!&|?{};+-*%~^".includes(prev))) {
      // 정규식 글자: [ ] 안의 / 와 \/ 는 끝이 아니다. < > 뒤는 JSX 닫는 꼬리(</em>)라 정규식으로 보지 않는다.
      let j = i + 1;
      let cls = false;
      while (j < n && source[j] !== "\n") {
        if (source[j] === "\\") { j += 2; continue; }
        if (source[j] === "[") cls = true;
        else if (source[j] === "]") cls = false;
        else if (source[j] === "/" && !cls) break;
        j += 1;
      }
      i = j + 1;
      while (i < n && /[a-z]/i.test(source[i])) i += 1;
      prev = "/";
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let text = "";
      while (j < n && source[j] !== c && source[j] !== "\n") {
        if (source[j] === "\\") { text += source[j + 1]; j += 2; continue; }
        text += source[j];
        j += 1;
      }
      out.push({ text, prefix: false });
      i = j + 1;
      prev = c;
      continue;
    }
    if (c === "`") {
      // 템플릿: 머리(첫 ${ 앞)만 키 후보. ${ } 안은 괄호를 세며 건너뛰고, 그 안의 글자도 모은다.
      let j = i + 1;
      let head = "";
      let sawExpr = false;
      while (j < n && source[j] !== "`") {
        if (source[j] === "\\") { if (!sawExpr) head += source[j + 1]; j += 2; continue; }
        if (source[j] === "$" && source[j + 1] === "{") {
          let depth = 1;
          const start = j + 2;
          j += 2;
          while (j < n && depth > 0) {
            if (source[j] === "{") depth += 1;
            else if (source[j] === "}") depth -= 1;
            else if (source[j] === '"' || source[j] === "'" || source[j] === "`") {
              const q = source[j];
              j += 1;
              while (j < n && source[j] !== q) j += source[j] === "\\" ? 2 : 1;
            }
            j += 1;
          }
          out.push(...literalsOf(source.slice(start, j - 1)));
          sawExpr = true;
          continue;
        }
        if (!sawExpr) head += source[j];
        j += 1;
      }
      out.push({ text: head, prefix: sawExpr });
      i = j + 1;
      prev = "`";
      continue;
    }
    if (/[\w$]/.test(c)) {
      if (!/[\w$]/.test(source[i + 1] ?? "")) {
        let k = i;
        while (k > 0 && /[\w$]/.test(source[k - 1])) k -= 1;
        const word = source.slice(k, i + 1);
        prev = word === "return" || word === "typeof" || word === "case" ? "(" : "w";
      }
    } else if (!/\s/.test(c)) prev = c;
    i += 1;
  }
  return out;
}

const SCAN_DIRS = ["app", "components", "lib", "data"];
// 방침 글 자체(data/legal.ts)는 키를 "적는" 곳이라 뺀다. 로그아웃 목록(PERSON_KEYS)의 접두어 글자도 키가 아니라 뺀다(아래).
const SKIP_FILES = new Set(["data/legal.ts"]);

function codeFiles() {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(join(SITE, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) { if (entry.name !== "node_modules") walk(rel); } else if (/\.(ts|tsx|mts)$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) files.push(rel);
    }
  };
  for (const dir of SCAN_DIRS) walk(dir);
  return files.filter((file) => !SKIP_FILES.has(file)).sort();
}

/** 코드의 robom 글자 → { 이름: { prefix, files } }. robom: · robom. · robom- 로 시작하는 것. */
function robomLiterals() {
  const found = new Map();
  for (const file of codeFiles()) {
    let source = read(file);
    if (file === "lib/auth/session.ts") source = source.replace(/const PERSON_KEYS = \[[\s\S]*?\];/, "");
    for (const { text, prefix } of literalsOf(source)) {
      if (!/^robom[:.-]/.test(text)) continue;
      // 템플릿 머리 · ":" 로 끝나는 글자(CACHE_PREFIX + key 꼴)는 접두어.
      const name = prefix || text.endsWith(":") ? `${text}…` : text;
      const item = found.get(name) ?? { prefix, files: new Set() };
      item.files.add(file);
      found.set(name, item);
    }
  }
  return found;
}

// ── 저장 키가 아닌 robom 글자(까닭) ──
const NOT_STORAGE = {
  // 같은 탭 안의 신호(window 이벤트 이름) — 저장소에 안 씀.
  "robom:app-handoff-ready": "앱 → 웹 로그인 넘기기 준비 신호",
  "robom:app-records-ready": "앱 → 웹 기록 넘기기 준비 신호",
  "robom:chat-stealth": "몰래 모드 바뀜 신호",
  "robom:days": "블록 줄 바뀜 신호",
  "robom:display": "화면 표시 설정 바뀜 신호",
  "robom:dict-kind": "사전 종류 고름 신호",
  "robom:easy": "초보 길 바뀜 신호",
  "robom:kit": "근력 자리 · 최근 목록 바뀜 신호",
  "robom:passport": "러닝 여권 도장 바뀜 신호",
  "robom:dong-data": "동 자료 받음 신호",
  "robom:forget": "로그아웃 뒤 메모리 비우기 신호",
  "robom:health": "앱 헬스 커넥트 메시지 종류 · 답 신호",
  "robom:here": "현재 위치 바뀜 신호",
  "robom:insights-lines": "분석 줄 보기 바뀜 신호",
  "robom:insights-source": "분석 자료 바뀜 신호",
  "robom:insights-taste": "미리 연 분석 칸 바뀜 신호",
  "robom:loc": "위치 상태 바뀜 신호",
  "robom:log": "기기 기록 바뀜 신호",
  "robom:me": "내 몸 값 바뀜 신호",
  "robom:me-goals": "목표 초안 바뀜 신호",
  "robom:meet-preview-rooms": "모임 미리 보기 방 바뀜 신호",
  "robom:motion": "움직임 설정 바뀜 신호",
  "robom:overlay": "화면 위 창 열기 신호",
  "robom:plan": "기기 플랜 바뀜 신호",
  "robom:plan-day": "내 플랜 판 설정 바뀜 신호",
  "robom:premium-notify": "오픈 알림 표시 바뀜 신호",
  "robom:region": "내 동네 바뀜 신호",
  "robom:relevel": "수준 묻기 기억 바뀜 신호",
  "robom:rest": "쉬는 날 바뀜 신호",
  "robom:seq": "멈춘 자리 바뀜 신호",
  "robom:settings-hash": "설정 화면 칸 바뀜 신호",
  "robom:today-done": "오늘 끝낸 블록 바뀜 신호",
  "robom:train-fit": "훈련 보기 바뀜 신호",
  "robom:train-week": "훈련 화면 설정 바뀜 신호",
  "robom:train-pick": "훈련 고름 신호",
  "robom:pop": "뒤로 가기 막음 신호(app/layout)",
  "robom:query-nav": "? 주소 바뀜 신호(lib/query-nav)",
  // 웹 → 앱 메시지 종류(postMessage) — 저장소에 안 씀.
  "robom:day": "앱으로 하루 보내기 메시지 종류",
  // 저장 키가 아닌 이름.
  "robom.kr": "사이트 주소",
  "robom-labs/runningbom": "GitHub 저장소 이름",
  "robom-mapo": "미리 보기 모임 방 id",
  "robom-seoul": "미리 보기 모임 방 id",
  "robom-…": "공유 그림 파일 이름 · 미리 보기 방 id 머리",
  "robom.png": "인증 카드 그림 파일 이름(날짜 없을 때 · 저장 키 아님)",
  "robom-site-v": "서비스 워커 캐시 이름 머리(브라우저 저장소 아님 · 지울 때만 씀)",
  "robom-app-handoff": "앱 넘기기 세션의 refresh 자리 표시 글(저장 키 아님)",
  "robom-app-run:…": "앱 기록 올리기 중복 막기 열쇠(서버 요청 머리)",
  "robom-room-…": "모임 방 창 이름(window.open)",
};

// ── 방침에 아직 안 적는 저장(까닭 · 아래 시험이 까닭이 맞는지 본다) ──
const NOT_IN_POLICY = {
  "robom-auth-mock:v1": "시험 · 화면 캡처 전용 가짜 로그인(운영 빌드에서는 묶음에서 빠짐)",
  "robom:probe": "저장이 되는지 보려고 쓰고 바로 지움",
  // 옛 위치 키: 읽고 옮긴 뒤 지우기만 · "robom:loc:" 라 로그아웃 때도 지움(아래 시험). 방침 글에는 꺼짐 키 말고 동네 · 위치 키 이름을
  // 적지 않는 규칙(legal-pages ⑲-S3 · region-keys-policy)이라 표에 "옛 이름" 으로도 적지 않는다.
  "robom:loc:v2": "옛 위치 키(LOC_OLD_KEYS) — 로그아웃 때 지움 · 방침에 이름 안 적음(⑲-S3)",
  "robom:loc:v1": "옛 위치 키(LOC_OLD_KEYS) — 로그아웃 때 지움 · 방침에 이름 안 적음(⑲-S3)",
  "robom:loc:v1:asked": "옛 위치 키(LOC_OLD_KEYS) — 로그아웃 때 지움 · 방침에 이름 안 적음(⑲-S3)",
  "robom:region:dong:v1": "스위치 loc.auto 켜짐 전용(KEYS_WHEN_ON_ONLY) — 켜는 날 방침에 더함(region-keys-policy)",
  "robom:loc:terms:v1": "스위치 loc.auto 켜짐 전용(KEYS_WHEN_ON_ONLY) — 켜는 날 방침에 더함(region-keys-policy)",
  "robom:loc:auto": "스위치 loc.auto 켜짐 전용(KEYS_WHEN_ON_ONLY) — 켜는 날 방침에 더함(region-keys-policy)",
  "robom:guest-move:v1": "손님 것 옮기기 물음 기억 — 아직 부르는 화면 없음(부르기 시작하면 방침 · 로그아웃 목록을 정할 것)",
  // 게시판(스위치 board.enabled 꺼짐 · 운영 DB 전): 방침에 "게시판" 을 켜는 날까지 안 적는다(legal-pages ⑲-S3). 로그아웃 때는 지금도 지움(PERSON_KEYS).
  "robom:board-draft": "스위치 board.enabled 켜짐 전용(게시판 글 쓰던 것) — 켜는 날 방침에 더함(legal-pages ⑲-S3)",
  "robom:board-list": "스위치 board.enabled 켜짐 전용(게시판 목록 보던 자리) — 켜는 날 방침에 더함(legal-pages ⑲-S3)",
};

// ── 사람과 상관없는 저장(로그아웃 때 남김 · 까닭) ──
const NOT_PERSON = {
  "robom:kept:…": "다른 계정으로 로그인했을 때 앞 계정 것을 따로 둔 칸: 그 계정이 로그아웃할 때만 지움(아래 auth-owner 시험이 봄). 여기서 지우면 남의 기록이 없어진다",
  "robom:last-provider": "지난번 로그인 방법(\"최근 사용\" 표시 · R5 §4-4)",
  "robom:weather:v3:…": "날씨 임시 저장",
  "robom:race-prefs": "대회 목록 보기 설정",
  "robom:seen:v1": "방문 통계 자리(꺼짐) · 이 탭에서 본 적 있는지(탭을 닫으면 사라짐)",
  "robom:analytics-consent:v1": "방문 통계 동의(꺼짐)",
  "robom:anonymous-id:v1": "방문 통계 익명 id(꺼짐)",
  "robom:plan-day:v1": "내 플랜 판 설정(방침 표 · legal-account-save 가 정함)",
  "robom:train-fit:v1": "훈련 화면 보기 설정(방침 표 · legal-account-save 가 정함)",
  "robom:relevel:v1": "수준 묻기 날과 답(방침 표 · legal-account-save 가 정함)",
  "robom:motion:v1": "움직임 줄이기 설정",
  "robom:seq-sound": "차례대로 진행 소리 켬/끔",
  "robom:theme:v1": "새 화면에서 고른 테마 이름(화면 취향 · 로그아웃해도 남김)",
  "robom:run-theme": "달리기 화면 테마",
  "robom:celebrate:v1": "큰 축하를 보인 날(하루 한 번)",
  "robom:garmin:pkce:v1": "가민 연결 확인용 임시 값(이 탭 · 돌아오면 지움)",
  "robom-auth-mock:v1": "시험 전용 가짜 로그인 자료",
  "robom:probe": "쓰고 바로 지움",
  "robom:guest-move:v1": "손님 것 옮기기 물음 기억 — 아직 부르는 화면 없음(NOT_IN_POLICY 시험이 부르기 시작하면 잡음 · 그때 정함)",
};

// ── 옛 이름(코드에서는 안 쓰지만 예전 판이 이 기기에 남겼을 수 있는 사람 값) → 지금 이름 ──
// 로그아웃 때 같이 지우고(PERSON_KEYS), 지금 이름 줄에 "(옛 이름 …도 같이 지움)" 으로 적는다.
const OLD_NAMES = {
  "robom:train:taste:v1": "robom:insights:taste:v1",
  "robom:level:v1": "robom:me:v1",
};

// ── 방침 8번 ──
const { PRIVACY, PRIVACY_FIX_PLAN_ME_POSTED, PRIVACY_UI_KEYS_POSTED, PRIVACY_GYM_KEY_POSTED, LEGAL_VERSION, SAME_ID_NOTICE, TOGETHER_NOTICE, koreanDateOf } = await import("../data/legal.ts");
const NEXT = koreanDateOf(SAME_ID_NOTICE.effective);
const storageSection = PRIVACY.sections.find((section) => section.id === "storage");
const storageTable = storageSection.blocks.find((block) => block.kind === "table" && block.caption.startsWith("브라우저 저장소"));
/** 방침에 적힌 이름: 표 첫 칸(", " 로 여러 개) + 문단에 나온 키. "…" 는 그 자리에 무엇이든. */
const policyNames = [
  ...storageTable.table.rows.flatMap((row) => row[0].split(/,\s*/)),
  ...storageSection.blocks.filter((block) => block.kind === "p").flatMap((block) => block.text.match(/robom[:.-][a-z0-9:.-]+/g) ?? []),
];
const policyRowOf = (name) => storageTable.table.rows.find((row) => row[0].split(/,\s*/).includes(name));
function inPolicy(name) {
  if (name.endsWith("…")) return policyNames.some((policy) => policy.includes("…") && policy.split("…")[0] === name.slice(0, -1));
  return policyNames.some((policy) => {
    if (!policy.includes("…")) return policy === name;
    const [head, tail] = policy.split("…");
    return name.startsWith(head) && name.endsWith(tail) && name.length > head.length + tail.length;
  });
}

const found = robomLiterals();
const storageKeys = [...found.keys()].filter((name) => !(name in NOT_STORAGE)).sort();

test("코드의 robom 글자는 모두 분류됨: 저장 키가 아닌 것(NOT_STORAGE)은 지금도 코드에 있음 · 신호 이름은 저장소에 안 씀", () => {
  assert.ok(found.size > 60, `robom 글자를 충분히 찾음(${found.size})`);
  for (const name of Object.keys(NOT_STORAGE)) assert.ok(found.has(name), `NOT_STORAGE 의 ${name}: 코드에 없음 — 목록에서 빼요`);
  const STORE_CALL = /(?:getItem|setItem|removeItem)\(\s*["'`]([^"'`]+)["'`]/g;
  for (const file of codeFiles()) {
    for (const [, key] of read(file).matchAll(STORE_CALL)) assert.ok(!(key in NOT_STORAGE), `${file}: ${key} 를 저장소에 씀 — NOT_STORAGE 가 아님`);
  }
  // 신호 이름을 담은 상수가 저장소 부름에 쓰이지 않음.
  for (const file of codeFiles()) {
    const source = read(file);
    for (const [, constName, value] of source.matchAll(/const (\w+) = "(robom[:.-][^"]*)"/g)) {
      if (!(value in NOT_STORAGE)) continue;
      assert.ok(!new RegExp(`(?:getItem|setItem|removeItem)\\(\\s*${constName}\\b`).test(source), `${file}: ${constName}(${value}) 를 저장소에 씀`);
    }
  }
});

test("저장 키는 모두 방침 8번에 있음(없으면 NOT_IN_POLICY 에 까닭)", () => {
  assert.ok(storageKeys.length >= 40, `저장 키를 충분히 찾음(${storageKeys.length})`);
  const missing = storageKeys.filter((name) => !inPolicy(name) && !(name in NOT_IN_POLICY));
  assert.deepEqual(missing, [], `방침 8번 표에 없는 저장 키: ${missing.join(", ")}`);
  for (const name of Object.keys(NOT_IN_POLICY)) {
    assert.ok(storageKeys.includes(name), `NOT_IN_POLICY 의 ${name}: 코드에 없음 — 목록에서 빼요`);
    assert.ok(!inPolicy(name), `NOT_IN_POLICY 의 ${name}: 이미 방침에 있음 — 목록에서 빼요`);
  }
  // 이번 정정의 두 키 · 같이 빠졌던 키.
  for (const name of ["robom:plan:v2", "robom:me:v1", "robom:easy:v1", "robom:passport:v1", "robom:today-done:v1", "robom.carry.v1", "robom.outfit.who", "robom:my-race-distance:v1", "robom:chat-stealth:v1", "robom:meet-preview-rooms:v1", "robom:meet-find:v1", "robom:insights:taste:v1", "robom:motion:v1", "robom:seq-sound", "robom:celebrate:v1", "robom:garmin:pkce:v1"]) {
    assert.ok(storageKeys.includes(name), `코드의 저장 키: ${name}`);
    assert.ok(inPolicy(name), `방침 8번: ${name}`);
  }
  // 표 첫 칸은 지금 이름만: 저장 키가 아닌 신호 이름(robom:overlay) · 코드에 없는 옛 이름(robom:train:taste:v1)은 표 이름 칸에 없음.
  const listed = storageTable.table.rows.flatMap((row) => row[0].split(/,\s*/));
  for (const name of listed.filter((item) => !item.includes("…"))) assert.ok(storageKeys.includes(name), `방침 표 이름 칸 ${name}: 코드의 저장 키가 아님`);
  assert.ok(!listed.includes("robom:overlay") && !listed.includes("robom:train:taste:v1"));
  // 옛 이름은 지금 이름 줄에 "(옛 이름 …도 같이 지움)".
  for (const [old, now] of Object.entries(OLD_NAMES)) {
    assert.ok(!found.has(old), `${old}: 코드에서 다시 쓰면 OLD_NAMES 에서 빼요`);
    const row = policyRowOf(now);
    assert.ok(row && row[1].includes(`(옛 이름 ${old}도 같이 지움)`), `${now} 줄: 옛 이름 ${old}`);
    assert.ok(row[2].startsWith("로그아웃하거나"), `${now} 줄: 로그아웃 때 지움`);
  }
});

test("NOT_IN_POLICY 까닭이 코드와 맞음", async () => {
  const region = await import("../lib/region-keys.ts");
  for (const key of region.LOC_OLD_KEYS) assert.ok(key in NOT_IN_POLICY, `옛 키 ${key}`);
  const store = read("lib/region-store.ts");
  assert.ok(!/setItem\(\s*(?:LOC_OLD_KEYS|old|key)\b/.test(store), "옛 키는 쓰지 않음(읽고 지우기만)");
  const onOnly = region.KEYS_WHEN_ON_ONLY.map((item) => item.key);
  for (const key of ["robom:region:dong:v1", "robom:loc:terms:v1", "robom:loc:auto"]) assert.ok(onOnly.includes(key), `${key}: 켜짐 전용 목록에 있음`);
  assert.match(read("lib/auth/backend.ts"), /if \(!process\.env\.NEXT_PUBLIC_SUPABASE_URL && window\.__robomAuthMock\) return \(await import\("\.\/mock-backend"\)\)/, "가짜 로그인은 시험에서만");
  assert.match(read("lib/auth/session.ts"), /window\.localStorage\.setItem\(probe, "1"\);\n\s*window\.localStorage\.removeItem\(probe\);/, "probe 는 쓰고 바로 지움");
  // 손님 것 옮기기(answerMove)를 부르는 화면이 아직 없음 — 부르기 시작하면 이 키를 방침 · 로그아웃 목록에 정해요.
  for (const file of codeFiles().filter((item) => !item.startsWith("lib/plan-store/"))) assert.ok(!/\banswerMove\b|\bGUEST_MOVE_KEY\b/.test(read(file)), `${file}: 손님 것 옮기기를 부름 — robom:guest-move:v1 을 방침에 적어요`);
  // 게시판 키는 게시판 화면 · 창구에서만 쓴다(꺼짐 스위치 뒤). 다른 곳에서 쓰기 시작하면 그날 방침에 적어요.
  const boardOnly = (file) => file.startsWith("components/board/") || file.startsWith("app/board/") || /^lib\/live\/board[\w-]*\.ts$/.test(file) || file === "lib/auth/session.ts";
  for (const file of codeFiles().filter((item) => !boardOnly(item))) assert.ok(!/robom:board-(?:draft|list)\b|\bBOARD_DRAFT_KEY\b/.test(read(file)), `${file}: 게시판 밖에서 게시판 저장 키를 씀 — 방침에 적어요`);
  assert.match(read("lib/live/board.ts"), /export const BOARD_DRAFT_KEY = "robom:board-draft";/, "글 쓰던 것 키");
  assert.match(read("components/board/BoardList.tsx"), /const BACK_KEY = "robom:board-list";/, "목록 자리 키");
  assert.match(read("lib/live/board-v2.ts"), /value: "board\.enabled"/, "게시판은 스위치 board.enabled 뒤");
});

class MemoryStorage {
  #map = new Map();
  get length() { return this.#map.size; }
  key(index) { return [...this.#map.keys()][index] ?? null; }
  getItem(key) { return this.#map.has(key) ? this.#map.get(key) : null; }
  setItem(key, value) { this.#map.set(key, String(value)); }
  removeItem(key) { this.#map.delete(key); }
  clear() { this.#map.clear(); }
}

test("로그아웃: 사람에 딸린 저장 키는 모두 지우고(PERSON_KEYS) · 사람과 상관없는 것(NOT_PERSON)만 남김", async () => {
  const target = new EventTarget();
  globalThis.window = Object.assign(target, {
    localStorage: new MemoryStorage(),
    sessionStorage: new MemoryStorage(),
    location: { origin: "http://localhost", href: "http://localhost/" },
    navigator: { userAgent: "node" },
    dispatchEvent: target.dispatchEvent.bind(target),
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
  });
  const { forgetThisBrowser } = await import("../lib/auth/session.ts");
  for (const name of Object.keys(NOT_PERSON)) assert.ok(storageKeys.includes(name), `NOT_PERSON 의 ${name}: 코드에 없음 — 목록에서 빼요`);
  // 접두어 키는 실제 꼴 하나로(…자리에 글자).
  const sample = (name) => (name.endsWith("…") ? `${name.slice(0, -1)}x` : name);
  const local = window.localStorage;
  const session = window.sessionStorage;
  for (const name of [...storageKeys, ...Object.keys(OLD_NAMES)]) { local.setItem(sample(name), "1"); session.setItem(sample(name), "1"); }
  let forgot = 0;
  window.addEventListener("robom:forget", () => { forgot += 1; });

  forgetThisBrowser(false);

  const left = [];
  const gone = [];
  for (const name of [...storageKeys, ...Object.keys(OLD_NAMES)]) {
    const key = sample(name);
    for (const store of [local, session]) {
      if (store.getItem(key) === null) gone.push(name);
      else left.push(name);
    }
  }
  const keptPerson = [...new Set(left)].filter((name) => !(name in NOT_PERSON));
  assert.deepEqual(keptPerson, [], `로그아웃 뒤 남은 사람 저장(PERSON_KEYS 에 넣거나 NOT_PERSON 에 까닭): ${keptPerson.join(", ")}`);
  const goneKept = [...new Set(gone)].filter((name) => name in NOT_PERSON);
  assert.deepEqual(goneKept, [], `사람과 상관없다고 한 키가 지워짐 — NOT_PERSON 에서 빼요: ${goneKept.join(", ")}`);
  assert.equal(forgot, 1, "같은 탭 화면에 robom:forget 신호");
  // 옛 이름 · 옛 위치 키도 실제로 지워짐.
  const region = await import("../lib/region-keys.ts");
  for (const key of [...Object.keys(OLD_NAMES), ...region.LOC_OLD_KEYS]) assert.ok(gone.filter((name) => name === key).length === 2, `로그아웃 때 지움(두 저장소): ${key}`);

  // 이번에 더한 것: 플랜 · 몸 값 · 오늘 끝낸 블록. 비슷한 이름의 화면 설정(plan-day · me-goals 는 따로)은 그대로 다룸.
  const { PLAN_STORAGE_KEY } = await import("../lib/plan-store/store.ts");
  const { ME_STORAGE_KEY } = await import("../lib/me-values/index.ts");
  const { DONE_STORAGE_KEY } = await import("../app/today/day-model.ts");
  const { TRAIN_WEEK_KEY } = await import("../lib/train-week/settings.ts");
  assert.deepEqual([PLAN_STORAGE_KEY, ME_STORAGE_KEY, DONE_STORAGE_KEY, TRAIN_WEEK_KEY], ["robom:plan:v2", "robom:me:v1", "robom:today-done:v1", "robom:train-week:v1"]);
  local.clear();
  for (const key of [PLAN_STORAGE_KEY, ME_STORAGE_KEY, DONE_STORAGE_KEY, TRAIN_WEEK_KEY, "robom:plan-day:v1"]) local.setItem(key, "1");
  forgetThisBrowser(false);
  for (const key of [PLAN_STORAGE_KEY, ME_STORAGE_KEY, DONE_STORAGE_KEY, TRAIN_WEEK_KEY]) assert.equal(local.getItem(key), null, `로그아웃 뒤 남음: ${key}`);
  assert.equal(local.getItem("robom:plan-day:v1"), "1", "내 플랜 판 설정은 남김(방침 표: 사이트 데이터를 지울 때)");
});

test("방침 표 지우는 때 = 로그아웃 동작: 로그아웃 때 지우지 않는 키는 \"로그아웃\"이라고 쓰지 않고, 새 줄은 로그아웃이라고 씀", () => {
  for (const name of Object.keys(NOT_PERSON)) {
    const row = policyRowOf(name);
    if (row) assert.ok(!row[2].includes("로그아웃"), `${name}: 로그아웃 때 안 지우는데 표에 "로그아웃"`);
  }
  // 거꾸로: 로그아웃 때 지우는 키만 든 줄은 지워지는 때에 "로그아웃"(12/14 정정: 찜·알림 · 표시 설정 · 목표 초안 · 오픈 알림).
  // 예외 하나: 로그인 흐름 중 이 탭에만 두는 auth-next · auth-pending 줄("로그인이 끝나거나 탭을 닫을 때") — 로그아웃보다 먼저 사라짐.
  for (const row of storageTable.table.rows) {
    const names = row[0].split(/,\s*/);
    if (names.some((name) => name in NOT_PERSON) || row[0] === "robom:auth-next, robom:auth-pending") continue;
    assert.ok(row[2].includes("로그아웃"), `${row[0]}: 로그아웃 때 지우는데 표에 "로그아웃" 없음`);
  }
  const row = (name) => [...policyRowOf(name)];
  assert.deepEqual(row("robom:plan:v2"), ["robom:plan:v2", `내 플랜(목표, 기간, 주차별 훈련, 했어요·못 했어요, 바뀐 것) · 이 기기에 저장 · ${NEXT}부터 로그인하면 계정에도 저장`, "로그아웃하거나 사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:me:v1"), ["robom:me:v1", `내 몸 값(몸무게·나이·최대 심박·안정 심박·최근 대회 기록·수준·거리별 최고 기록) · 이 기기에 저장 · 최근 대회 기록만 ${NEXT}부터 로그인하면 계정에도 저장(옛 이름 robom:level:v1도 같이 지움)`, "로그아웃하거나 사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:train-week:v1"), ["robom:train-week:v1", `훈련 화면 설정(기록 방식·거리마다 목표·한 번에 달리는 분·주 몇 번·오늘 시간·준비 운동과 마무리·오늘 고른 훈련표·내가 만든 훈련) · 이 기기에 저장 · ${NEXT}부터 로그인하면 계정에도 저장`, "로그아웃하거나 사이트 데이터를 지울 때"]);
  // 12/14 정정 줄(전 → 후): 옛 이름 고침 · 신호 이름 뺌 · 지우는 때 바로잡음.
  assert.deepEqual(row("robom:insights:taste:v1"), ["robom:insights:taste:v1", "사전 체험으로 연 분석 칸(옛 이름 robom:train:taste:v1도 같이 지움)", "로그아웃하거나 사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:premium-notify:v1"), ["robom:premium-notify:v1", "오픈 알림 받기 표시", "로그아웃하거나 사이트 데이터를 지울 때"]);
  // 폰 360 글자 맞춤(fitcheck lines): 이번에 더한 줄은 키 이름 칸에 키 하나씩(긴 키 여러 개가 한 칸에서 줄을 버리지 않게).
  for (const name of ["robom:plan:v2", "robom:me:v1", "robom:easy:v1", "robom:passport:v1", "robom:today-done:v1", "robom.carry.v1", "robom.outfit.who", "robom:my-race-distance:v1", "robom:chat-stealth:v1", "robom:meet-preview-rooms:v1", "robom:meet-find:v1", "robom:insights:taste:v1", "robom:premium-notify:v1", "robom:motion:v1", "robom:seq-sound", "robom:celebrate:v1", "robom:garmin:pkce:v1"]) {
    assert.equal(policyRowOf(name)[0], name, `${name}: 키 이름 칸에 키 하나`);
  }
  assert.deepEqual(row("robom:display:v1"), ["robom:display:v1, robom:me-goals:v1", "화면 표시 설정, 로그인 전 목표 초안", "로그아웃하거나 사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:my-race:v1"), ["robom:my-race:v1, robom:race-alerts:v1", "로그인 전 찜·알림", "로그아웃하거나 사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:race-prefs"), ["robom:race-prefs", "대회 목록 보기 설정", "사이트 데이터를 지울 때"]);
  assert.deepEqual(row("robom:seen:v1"), ["robom:seen:v1", "방문 통계 자리(꺼짐): 이 탭에서 이미 본 적 있는지 · 이 탭에만", "탭을 닫을 때"]);
  // 몸 값 줄은 실제 저장 칸(lib/me-values MeValues)과 같은 것만.
  const me = read("lib/me-values/index.ts").match(/export type MeValues = \{([\s\S]*?)\n\};/)[1];
  assert.deepEqual([...me.matchAll(/^\s*(\w+)\?:/gm)].map((m) => m[1]), ["race", "bests", "hrMax", "hrRest", "weightKg", "age", "fitLevel"], "내 몸 값 칸 7개(기록 · 거리별 최고 · 최대 · 안정 심박 · 몸무게 · 나이 · 수준)");
});

test("방침 15번 바뀐 기록: 빠진 줄 정정 한 줄(바로 시행 · 날짜 상수 하나) · 동의 판은 그대로", () => {
  assert.equal(PRIVACY_FIX_PLAN_ME_POSTED, "2026-12-15");
  assert.equal(LEGAL_VERSION, "2026-12-v1");
  assert.match(read("lib/auth/consents.ts"), /CONSENT_VERSION = "2026-12-v1"/);
  const changes = PRIVACY.sections.find((section) => section.id === "changes").blocks.find((block) => block.kind === "table" && block.caption === "바뀐 기록").table.rows;
  const fix = changes.find((row) => row[2].startsWith("빠진 줄 정정"));
  assert.ok(fix, "정정 줄");
  assert.equal(fix[0], "2판 고침");
  assert.equal(fix[1], "2026년 12월 15일");
  assert.ok(fix[2].startsWith("빠진 줄 정정(바로 시행): 이 기기에 두는 것 표에 두 줄 더함(내 플랜 · 내 몸 값 — 이 기기에만, 서버로 안 보냄) · 로그아웃 때 같이 지움(이용자에게 유리) · 받는 항목 · 서버로 보내는 것 · 맡기는 곳은 그대로"), "정한 글 그대로");
  // 훈련 화면 설정 줄은 같은 배포라 같은 날짜 상수를 써요(정정 줄 바로 뒤).
  const week = changes[changes.indexOf(fix) + 1];
  assert.deepEqual([...week], ["2판 고침", fix[1], "훈련 화면 설정을 이 기기에 둠: 이 기기에 두는 것 표에 한 줄 더함 · 서버로 안 보냄 · 로그아웃 때 같이 지움 · 받는 항목·맡기는 곳은 그대로"]);
  // 시행일 차례: 2판 → 이 정정(12/15) · 훈련 화면 설정(같은 날) → 계정 저장(2027-01-13) → 같은 아이디로 이어 보기(그 공지 + 30일).
  // 로그인 알림(2027-01-05)과 웹 러닝의 위치(2027-01-27)는 한 알림에서 함께 적어 계정 저장 앞에 나란히 둔다.
  assert.deepEqual(changes.map((row) => row[0]), ["1판", `2판(${LEGAL_VERSION})`, "2판 고침", "2판 고침", "2판 고침", "2판 고침", "2판 고침", "2판 고침", "2판 고침", "2판 고침", "2판 고침", "2판 고침", ...(TOGETHER_NOTICE ? ["2판 고침"] : []), "2판 고침"]); // 맨 끝은 가민 연결(tests/legal-garmin.test.mjs)
  assert.deepEqual(changes.filter((row) => /^(로그인한 뒤에|웹 러닝의 거리)/.test(row[2])).map((row) => row[1]), [koreanDateOf("2027-01-05"), koreanDateOf("2027-01-27")]);
  // 정모 장소 알림 둘(지도에서 고르기, 네이버로 이름 찾기)도 그 뒤에 나란히.
  assert.deepEqual(changes.filter((row) => /^정모 장소/.test(row[2])).map((row) => row[1]), [koreanDateOf("2027-01-05"), koreanDateOf("2027-01-27")]);
  // 새 화면이 이 기기에 두는 것(하던 달리기 · 이모티콘 · 쓰다 만 글): 바로 시행, 앞의 두 정정 바로 뒤.
  const ui = changes[changes.indexOf(fix) + 2];
  assert.ok(ui[2].startsWith("새 화면이 이 기기에 두는 것: 이 기기에 두는 것 표에 다섯 줄 더함") && ui[2].includes("고른 테마만 남음") && ui[2].includes("서버로 안 보냄") && ui[2].includes("로그아웃 때 같이 지움"), ui[2]);
  assert.equal(ui[1], PRIVACY_UI_KEYS_POSTED.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1년 $2월 $3일"));
  // 하던 헬스(robom:ui:gym:v1): 같은 규칙(바로 시행), 그 바로 뒤.
  assert.deepEqual([...changes[changes.indexOf(fix) + 3]], ["2판 고침", koreanDateOf(PRIVACY_GYM_KEY_POSTED), "하던 헬스를 이 기기에 둠: 이 기기에 두는 것 표에 한 줄 더함 · 서버로 안 보냄 · 로그아웃 때 같이 지움 · 받는 항목·맡기는 곳은 그대로"]);
  assert.equal(changes.indexOf(fix), 2);
  assert.match(read("data/legal.ts"), /\n export const PRIVACY_FIX_PLAN_ME_POSTED = "2026-12-15";|\nexport const PRIVACY_FIX_PLAN_ME_POSTED = "2026-12-15";/, "날짜는 한 곳에서만");
});
