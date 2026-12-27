// watch.mjs — 대회 공식 페이지 지킴이(AI 없음, 규칙만). GitHub Actions(.github/workflows/race-watch.yml)가 매일 돌린다.
//
// 하는 일
//  1) races-2027.json 의 대회마다 official_url·registration_url 을 천천히 연다(정직한 UA, 20초 제한, robots.txt 지킴,
//     같은 사이트는 2초 간격, 403·429·로그인 벽은 다시 두드리지 않음, mara1080.com 은 보류라 열지 않음).
//  2) 글만 남겨(태그·스크립트 지움) 해시를 지난 상태(watch-state.json)와 견준다.
//  3) 대회 이름·"대회일/일시" 근처의 날짜를 정규식으로 뽑는다.
//  4) 표시: 미정 대회에 새 날짜 후보 · 페이지 글 바뀜 · 우리 날짜가 페이지에 안 보임 · 페이지가 죽음 · 대회 날이 지남.
//  5) 짧은 보고서(watch.json)와 이슈 본문(쉬운 한국어 Markdown)을 쓴다.
//
// 절대 하지 않는 일: races-2027.json·batches·사이트 자료를 고치지 않는다. 정규식 짐작은 "확인할 곳"일 뿐 사실이 아니다.
// 고치는 일은 공식 페이지를 직접 읽는 정리(race-factory/ROUTINE.md)가 research-rules.md 대로 한다.
//
// 표시가 사라지는 때: 그 대회의 sources[].checked 가 표시된 날(since) 이후가 되면(= 누군가 공식 페이지를 다시 봄) 지우고,
// 같은 신호(signature)는 다시 올리지 않는다. 신호가 또 바뀌면 다시 올린다.
//
// 쓰는 법:
//   node race-factory/factory/watch.mjs --state <watch-state.json> --out <watch.json> --issue <issue.md> [--today YYYY-MM-DD] [--limit N]
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const UA = "Mozilla/5.0 (compatible; robom-race-watch/1.0; +https://robom.kr/help/)";
export const UA_TOKEN = "robom-race-watch";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const HOLD_HOSTS = ["mara1080.com", "tjrace.net"]; // mara1080: 정할 때까지 보류(사이트 시험이 지킨다) · tjrace: 해킹된 것으로 보여 열지 않는다
export const BLOCK_WHY = /403|429|로그인|login|captcha|캡차|로봇|robot|SSO/i;
const MAX_BYTES = 2_000_000;
const DAY = 86_400_000;

// ───────────── 날짜 도구 ─────────────
export const addDays = (iso, days) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
export const todayKorea = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
function validDate(y, m, d) {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso ? iso : null;
}

// ───────────── 글 다듬기 ─────────────
const ENTITIES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", middot: "·" };
/** HTML → 비교용 글: 스크립트·스타일·주석·태그를 지우고 공백을 하나로. 날마다 바뀌는 시계·방문자 수 같은 것도 뺀다. */
/** keepTimes: 뽑아 적는 글(lines.mjs)은 시각을 남긴다. 바뀜을 견주는 글은 화면 시계 때문에 시각을 지운다. */
export function normalizeHtml(html, { keepTimes = false } = {}) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, code) => {
      if (code[0] === "#") { const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1)); return Number.isFinite(n) ? String.fromCodePoint(n) : " "; }
      return ENTITIES[code.toLowerCase()] ?? " ";
    })
    .replace(/(오늘|today|total|전체|어제|yesterday|방문자?|visitors?|조회수?)\s*[:：]?\s*[\d,]+/gi, "$1")
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, keepTimes ? "$&" : "")
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

export const textHash = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

/** 대회 이름에서 페이지에서 찾을 만한 낱말(흔한 말·회차·연도는 뺀다). */
export function nameTokens(name) {
  const common = new Set(["대회", "마라톤", "마라톤대회", "하프", "하프마라톤", "국제", "트레일", "트레일런", "트레일런대회", "축제", "the", "run", "race", "marathon", "trail", "및", "겸", "기념", "전국"]);
  return [...new Set(String(name)
    .replace(/\([^)]*\)/g, " ")
    .replace(/제\s*\d+\s*회|20\d{2}년?|\d+(K|km)/gi, " ")
    .split(/[\s·,/()\-[\]「」『』"']+/)
    .map((word) => word.replace(/(마라톤대회|마라톤|대회|트레일런|하프마라톤)$/u, ""))
    .filter((word) => word.length >= 2 && !common.has(word.toLowerCase())))];
}

const KEYWORDS = /대회\s*일|대회\s*일시|대회\s*일자|일\s*시|개최\s*일|개최|대회\s*날|행사\s*일|race\s*day|date/i;

/**
 * 글에서 날짜 후보를 뽑는다. years 안의 해만 받는다(지난 대회 날짜를 새 날짜로 착각하지 않게).
 * 돌려주는 것: [{ date, at, snippet, strong }] — strong 은 "대회일·일시·개최" 같은 말이 가까이 있을 때.
 */
export function extractDates(text, { years }) {
  const out = [];
  const seen = new Set();
  const push = (iso, at, len) => {
    if (!iso || !years.includes(Number(iso.slice(0, 4)))) return;
    const key = `${iso}@${at}`;
    if (seen.has(key)) return;
    seen.add(key);
    const before = text.slice(Math.max(0, at - 40), at);
    const snippet = text.slice(Math.max(0, at - 25), at + len + 15).replace(/\s+/g, " ").trim();
    out.push({ date: iso, at, snippet, strong: KEYWORDS.test(before) });
  };
  let match;
  // 2027년 3월 21일 · 2027. 3. 21 · 2027-03-21 · 2027/3/21 · 2027.03.21(일)
  const full = /(20\d{2})\s*(?:년|[.\-/])\s*(\d{1,2})\s*(?:월|[.\-/])\s*(\d{1,2})(?!\d)/g;
  while ((match = full.exec(text))) push(validDate(Number(match[1]), Number(match[2]), Number(match[3])), match.index, match[0].length);
  // 20270418 (붙여 쓴 날짜, 일정표에 흔함)
  const compact = /(?<!\d)(20\d{2})(\d{2})(\d{2})(?!\d)/g;
  while ((match = compact.exec(text))) push(validDate(Number(match[1]), Number(match[2]), Number(match[3])), match.index, match[0].length);
  // 27.03.28 · 27. 4. 18. (두 자리 해)
  const short = /(?<![\d.])(\d{2})\.\s?(\d{1,2})\.\s?(\d{1,2})(?![\d])/g;
  while ((match = short.exec(text))) push(validDate(2000 + Number(match[1]), Number(match[2]), Number(match[3])), match.index, match[0].length);
  // 3월 21일 — 바로 앞(40자 안)에 "2027년"/"2027" 이 있을 때만 그 해로 본다.
  const monthDay = /(?<!\d)(\d{1,2})\s*월\s*(\d{1,2})\s*일/g;
  while ((match = monthDay.exec(text))) {
    const year = text.slice(Math.max(0, match.index - 40), match.index).match(/(20\d{2})\s*년?(?!.*20\d{2})/s)?.[1];
    if (year) push(validDate(Number(year), Number(match[1]), Number(match[2])), match.index, match[0].length);
  }
  return out.sort((a, b) => a.at - b.at);
}

/** 대회 이름 낱말이 가까이(앞뒤 150자) 있는 후보만 남긴다(여러 대회가 함께 있는 일정표용). */
export function nearName(text, candidates, tokens) {
  if (!tokens.length) return [];
  return candidates.filter((item) => {
    const around = text.slice(Math.max(0, item.at - 150), item.at + 150);
    return tokens.some((token) => around.includes(token));
  });
}

// ───────────── 대회마다 판단 ─────────────
const lastChecked = (race) => (race.sources ?? []).map((source) => source.checked).filter(Boolean).sort().at(-1) ?? null;
const pageUrls = (race) => [...new Set([race.official_url, race.registration_url].filter((url) => /^https?:\/\//.test(url ?? "")))];

/**
 * 한 대회의 신호를 모은다(순수 함수). pages: url → { ok, status, text?, changed?, dead?, firstSeen? }, shared: 여러 대회가 같이 쓰는 주소 모음.
 * 돌려주는 것: [{ kind, signature, detail }]
 */
export function raceSignals(race, pages, { today, shared }) {
  const signals = [];
  const tokens = nameTokens(race.name);
  const year = Number(race.year) || Number(today.slice(0, 4));
  if (race.date && race.date < today) {
    signals.push({ kind: "ended", signature: `ended:${race.date}`, detail: { date: race.date } });
  }
  const futureCandidates = [];
  const pageDates = new Set();
  for (const url of pageUrls(race)) {
    const page = pages.get(url);
    if (!page) continue;
    if (page.dead) signals.push({ kind: "dead", signature: `dead:${url}:${page.status}`, detail: { url, status: page.status } });
    if (!page.ok || !page.text) continue;
    const years = [year, year + 1];
    let found = extractDates(page.text, { years });
    if (shared.has(url)) found = nearName(page.text, found, tokens);
    for (const item of found) pageDates.add(item.date);
    // 앞으로 450일 안의 날짜만 후보로 본다(인증서 유효기간 같은 먼 날짜는 대회일이 아니다).
    const horizon = addDays(today, 450);
    for (const item of found) if (item.date >= today && item.date <= horizon) futureCandidates.push({ ...item, url });
    if (page.changed) signals.push({ kind: "changed", signature: `changed:${url}:${page.hash}`, detail: { url } });
  }
  const strongFirst = (list) => [...list].sort((a, b) => Number(b.strong) - Number(a.strong) || a.at - b.at);
  if (race.status === "미정" || !race.date) {
    // 미정 대회: 이번 해(또는 다음 해)의 앞으로 올 날짜가 페이지에 보인다.
    const picks = strongFirst(futureCandidates).filter((item, index, list) => list.findIndex((other) => other.date === item.date) === index).slice(0, 3);
    if (picks.length) {
      signals.push({ kind: "new_date", signature: `new_date:${picks.map((item) => item.date).sort().join(",")}`, detail: { candidates: picks.map(({ date, snippet, url, strong }) => ({ date, snippet, url, strong })) } });
    }
  } else if (race.date >= today) {
    // 날짜가 있는 대회: "대회일·일시" 가까이 다른 날짜만 보이고 우리 날짜는 안 보인다.
    const strong = futureCandidates.filter((item) => item.strong && Number(item.date.slice(0, 4)) === Number(race.date.slice(0, 4)));
    if (strong.length && !pageDates.has(race.date)) {
      const picks = strong.filter((item, index, list) => list.findIndex((other) => other.date === item.date) === index).slice(0, 3);
      signals.push({ kind: "date_mismatch", signature: `date_mismatch:${race.date}:${picks.map((item) => item.date).sort().join(",")}`, detail: { ours: race.date, candidates: picks.map(({ date, snippet, url }) => ({ date, snippet, url })) } });
    }
  }
  return signals;
}

/**
 * 표시 목록을 이어 간다(순수 함수). 새 신호는 since=오늘로 올리고, 대회를 다시 확인했으면(checked ≥ since) 내리고 그 신호를 기억한다(acked).
 */
export function updatePending(state, race, signals, today) {
  state.pending ??= {};
  state.acked ??= {};
  const checked = lastChecked(race);
  const pending = state.pending[race.id] ?? {};
  const acked = state.acked[race.id] ?? {};
  // 1) 다시 확인한 대회의 표시는 내리고 신호를 기억한다.
  for (const [kind, item] of Object.entries(pending)) {
    if (checked && checked >= item.since) { acked[kind] = item.signature; delete pending[kind]; }
  }
  // 2) 이번에 본 신호: 기억한 신호와 같으면 넘어가고, 새 신호면 올린다(이미 올라 있으면 내용만 새로).
  const now = new Set();
  for (const signal of signals) {
    now.add(signal.kind);
    if (acked[signal.kind] === signal.signature) continue;
    const old = pending[signal.kind];
    pending[signal.kind] = { since: old?.since ?? today, signature: signal.signature, detail: signal.detail };
  }
  // 3) 사라진 신호: 날짜 후보·죽은 페이지·날짜 다름은 지금 안 보이면 내린다. "글 바뀜"·"끝남"은 확인할 때까지 남긴다.
  for (const kind of Object.keys(pending)) {
    if (!now.has(kind) && ["new_date", "dead", "date_mismatch"].includes(kind)) delete pending[kind];
  }
  if (Object.keys(pending).length) state.pending[race.id] = pending; else delete state.pending[race.id];
  if (Object.keys(acked).length) state.acked[race.id] = acked; else delete state.acked[race.id];
  return pending;
}

// ───────────── 한 페이지 상태 ─────────────
/** 받은 결과로 주소 상태를 고친다(순수 함수). result: { ok, status, text?, error? } */
export function updateUrlState(previous, result, today) {
  const entry = { ...(previous ?? { okRuns: 0, failStreak: 0, history: "" }) };
  const out = { ok: result.ok, status: result.status, changed: false, dead: false };
  if (result.ok) {
    const hash = textHash(result.text);
    out.hash = hash;
    out.text = result.text;
    const changed = Boolean(entry.hash) && entry.hash !== hash;
    entry.history = `${entry.history ?? ""}${changed ? "1" : "0"}`.slice(-6);
    // 거의 매번 바뀌는 페이지(최근 6번 중 4번 이상)는 "바뀜"으로 올리지 않는다(날짜 후보는 그대로 본다).
    const volatile = (entry.history.match(/1/g) ?? []).length >= 4;
    out.changed = changed && !volatile;
    out.volatile = volatile;
    entry.hash = hash;
    entry.okRuns = (entry.okRuns ?? 0) + 1;
    entry.failStreak = 0;
    entry.lastOk = today;
  } else if (result.status === 403 || result.status === 429 || result.status === "login") {
    entry.blockedUntil = addDays(today, 30);
    out.blocked = true;
  } else {
    entry.failStreak = (entry.failStreak ?? 0) + 1;
    // 열렸던 적이 있는 페이지가 404·410 이거나, 3번 이어서 안 열리면 "죽음". 처음부터 못 연 곳은 죽음이 아니라 "못 염".
    out.dead = (entry.okRuns ?? 0) > 0 && (result.status === 404 || result.status === 410 || entry.failStreak >= 3);
  }
  entry.lastStatus = result.status;
  entry.lastRun = today;
  return { entry, page: out };
}

// ───────────── 이슈 본문(쉬운 한국어) ─────────────
const KIND_TITLE = {
  new_date: "새 날짜가 보이는 대회 (날짜 미정 → 공식 페이지에 날짜 후보)",
  date_mismatch: "우리 날짜가 공식 페이지에 안 보이는 대회",
  ended: "대회 날이 지난 대회 (다음 대회로 넘기기)",
  changed: "공식 페이지 글이 바뀐 대회",
  dead: "열리지 않는 공식 페이지",
};
const ORDER = ["new_date", "date_mismatch", "ended", "changed", "dead"];

export function renderIssue(report) {
  const lines = [
    `> 자동 점검 ${report.today} · AI 없이 규칙(정규식)으로만 본 결과예요. **여기 날짜는 후보일 뿐 사실이 아니에요.**`,
    "> 정리 담당(`race-factory/ROUTINE.md`)이 공식 페이지를 직접 열어 확인한 것만 대회 자료에 넣어요. 확인한 대회는 다음 점검 때 이 목록에서 빠져요.",
    "",
    `페이지 ${report.counts.urls}곳 확인 · 열림 ${report.counts.ok} · 못 염 ${report.counts.failed} · 막힘/보류 ${report.counts.skipped}`,
    "",
  ];
  let any = false;
  for (const kind of ORDER) {
    const rows = report.flagged.filter((row) => row.kinds[kind]);
    if (!rows.length) continue;
    any = true;
    lines.push(`## ${KIND_TITLE[kind]} · ${rows.length}개`, "");
    for (const row of rows.slice(0, 40)) {
      const item = row.kinds[kind];
      const site = `https://robom.kr/races/${row.id}/`;
      const head = `- **${row.name}** (\`${row.id}\`, ${row.status}${row.date ? ` ${row.date}` : ""}) · [사이트](${site}) · ${item.since}부터`;
      if (kind === "new_date" || kind === "date_mismatch") {
        const cands = item.detail.candidates.map((c) => `${c.date}${c.strong ? "(대회일 근처)" : ""} — "${c.snippet.slice(0, 60)}" [공식 페이지](${c.url})`);
        lines.push(head, ...cands.map((c) => `  - ${c}`));
      } else if (kind === "ended") {
        lines.push(`${head} — ${item.detail.date}에 끝남`);
      } else {
        lines.push(`${head} — [페이지](${item.detail.url})${item.detail.status ? ` (HTTP ${item.detail.status})` : ""}`);
      }
    }
    if (rows.length > 40) lines.push(`- …그 밖에 ${rows.length - 40}개 (watch.json 참고)`);
    lines.push("");
  }
  if (!any) lines.push("지금은 확인할 것이 없어요.", "");
  lines.push("---", "자세한 표: `race-watch-state` 가지의 `race-factory/reports/watch.json` · 만든 곳: `.github/workflows/race-watch.yml`");
  const body = lines.join("\n");
  return body.length > 60_000 ? `${body.slice(0, 59_000)}\n\n…(너무 길어 잘림)` : body;
}

// ───────────── 열기(네트워크) ─────────────
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function decode(buffer, contentType) {
  const bytes = new Uint8Array(buffer);
  let charset = /charset=([\w-]+)/i.exec(contentType ?? "")?.[1];
  if (!charset) {
    const head = new TextDecoder("latin1").decode(bytes.slice(0, 4096));
    charset = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  }
  charset = (charset ?? "utf-8").toLowerCase();
  if (["ks_c_5601-1987", "ksc5601", "cp949", "x-windows-949", "euckr"].includes(charset)) charset = "euc-kr";
  try { return new TextDecoder(charset).decode(bytes); } catch { return new TextDecoder("utf-8").decode(bytes); }
}

export async function fetchText(url, { timeoutMs = 20_000 } = {}) {
  try {
    const response = await fetch(url, { redirect: "follow", headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "accept-language": "ko,en;q=0.5" }, signal: AbortSignal.timeout(timeoutMs) });
    const final = new URL(response.url);
    if (/^login\.|\.login\.|\/login|\/sso\b/i.test(final.hostname + final.pathname) && final.hostname !== new URL(url).hostname) {
      await response.body?.cancel();
      return { ok: false, status: "login" };
    }
    if (!response.ok) { await response.body?.cancel(); return { ok: false, status: response.status }; }
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
      if (size > MAX_BYTES) { await reader.cancel(); break; }
    }
    const buffer = Buffer.concat(chunks);
    return { ok: true, status: response.status, raw: decode(buffer, response.headers.get("content-type")) };
  } catch (error) {
    const reason = error?.cause?.code ?? error?.name ?? "error";
    return { ok: false, status: String(reason) };
  }
}

/** robots.txt 의 * 와 우리 이름 묶음에서 Disallow 만 본다(아주 작은 해석기). */
export function robotsAllows(robotsText, path) {
  if (!robotsText) return true;
  const groups = [];
  let current = null;
  for (const raw of robotsText.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const [key, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    if (!key) continue;
    if (/^user-agent$/i.test(key)) {
      if (!current || current.rules.length) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(value.toLowerCase());
    } else if (current && /^(dis)?allow$/i.test(key)) current.rules.push({ allow: /^allow$/i.test(key), path: value });
  }
  const mine = groups.filter((group) => group.agents.some((agent) => agent !== "*" && UA_TOKEN.includes(agent)));
  const rules = (mine.length ? mine : groups.filter((group) => group.agents.includes("*"))).flatMap((group) => group.rules);
  let best = null;
  for (const rule of rules) {
    if (!rule.path) continue;
    const pattern = new RegExp(`^${rule.path.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")}`);
    if (pattern.test(path) && (!best || rule.path.length > best.path.length || (rule.path.length === best.path.length && rule.allow))) best = rule;
  }
  return !best || best.allow;
}

/** 그 사이트의 robots.txt. 401 · 403 은 모두 막은 것으로, 서버에 아예 닿지 않으면(down) 읽지 않는 것으로 본다(RFC 9309). */
export async function robotsOf(origin) {
  const got = await fetchText(`${origin}/robots.txt`, { timeoutMs: 10_000 });
  if (got.ok) return { rules: /<html/i.test(got.raw.slice(0, 500)) ? "" : got.raw };
  if (typeof got.status === "string" && got.status !== "login") return { down: got.status };
  return { rules: [401, 403].includes(got.status) ? "User-agent: *\nDisallow: /" : "" };
}

/** 사이트(호스트)마다 차례로(2초 간격), 서로 다른 사이트 여럿은 함께. 닿지 않는 사이트는 한 번만 두드리고 그날은 그만둔다(down). */
export async function fetchAll(urls, state, { today, skip, perHostDelayMs = 2_000, hosts = 16 }) {
  const byHost = new Map();
  for (const url of urls) {
    const host = new URL(url).hostname;
    (byHost.get(host) ?? byHost.set(host, []).get(host)).push(url);
  }
  const results = new Map();
  const down = new Map();
  const queue = [...byHost.entries()].sort((a, b) => b[1].length - a[1].length); // 쪽이 많은 사이트부터(끝에 혼자 남아 기다리지 않게)
  async function worker() {
    for (;;) {
      const next = queue.shift();
      if (!next) return;
      const [host, list] = next;
      let robots = null;
      let first = true;
      let fails = 0;
      for (const url of list) {
        const why = skip(url, state.urls[url], today);
        if (why) { results.set(url, { ok: false, status: why, skipped: true }); continue; }
        if (down.has(host)) { results.set(url, { ok: false, status: down.get(host) }); continue; }
        if (robots === null) {
          const got = await robotsOf(new URL(url).origin);
          if (got.down) { down.set(host, got.down); results.set(url, { ok: false, status: got.down }); continue; }
          robots = got.rules;
          await sleep(perHostDelayMs);
        }
        const target = new URL(url);
        if (!robotsAllows(robots, target.pathname + target.search)) { results.set(url, { ok: false, status: "robots", skipped: true }); continue; }
        if (!first) await sleep(perHostDelayMs);
        first = false;
        const got = await fetchText(url);
        results.set(url, got.ok ? { ok: true, status: got.status, text: normalizeHtml(got.raw) } : got);
        fails = typeof got.status === "string" && got.status !== "login" ? fails + 1 : 0;
        if (fails >= 2) down.set(host, got.status);
      }
    }
  }
  await Promise.all(Array.from({ length: hosts }, worker));
  return { results, down };
}

// ───────────── 실행 ─────────────
function arg(name, fallback) {
  const at = process.argv.indexOf(name);
  return at > -1 ? process.argv[at + 1] : fallback;
}

async function readJson(path, fallback) {
  try { return JSON.parse(await readFile(path, "utf8")); } catch { return fallback; }
}

export async function main() {
  const today = arg("--today", todayKorea());
  const statePath = arg("--state", join(ROOT, "reports", "watch-state.json"));
  const outPath = arg("--out", join(ROOT, "reports", "watch.json"));
  const issuePath = arg("--issue", null);
  const limit = Number(arg("--limit", "0")) || 0;
  const races = JSON.parse(await readFile(join(ROOT, "races-2027.json"), "utf8"));
  const blocked = await readJson(join(ROOT, "reports", "blocked.json"), []);
  const blockedHosts = new Set(blocked.filter((item) => BLOCK_WHY.test(item.why ?? "")).map((item) => String(item.host).replace(/^https?:\/\//, "").split("/")[0]));
  const state = await readJson(statePath, { version: 1, urls: {}, pending: {}, acked: {} });
  state.urls ??= {};

  const useCount = new Map();
  for (const race of races) for (const url of pageUrls(race)) useCount.set(url, (useCount.get(url) ?? 0) + 1);
  const shared = new Set([...useCount].filter(([, n]) => n > 1).map(([url]) => url));
  let urls = [...useCount.keys()];
  if (limit) urls = urls.slice(0, limit);

  const skip = (url, entry, day) => {
    const host = new URL(url).hostname;
    if (HOLD_HOSTS.some((hold) => host === hold || host.endsWith(`.${hold}`))) return "hold";
    if (blockedHosts.has(host) || blockedHosts.has(host.replace(/^www\./, ""))) return "blocked";
    if (entry?.blockedUntil && entry.blockedUntil > day) return "blocked";
    return null;
  };
  const { results, down } = await fetchAll(urls, state, { today, skip });

  const pages = new Map();
  const counts = { urls: urls.length, ok: 0, failed: 0, skipped: 0 };
  const unreachable = [];
  const skipped = [];
  for (const url of urls) {
    const result = results.get(url);
    if (!result) continue;
    if (result.skipped) { counts.skipped += 1; skipped.push({ url, why: result.status }); continue; }
    const { entry, page } = updateUrlState(state.urls[url], result, today);
    state.urls[url] = entry;
    pages.set(url, page);
    if (result.ok) counts.ok += 1;
    else { counts.failed += 1; if (!page.dead) unreachable.push({ url, status: result.status, failStreak: entry.failStreak }); if (page.blocked) skipped.push({ url, why: String(result.status) }); }
  }

  const flagged = [];
  for (const race of races) {
    const signals = raceSignals(race, pages, { today, shared });
    const pending = updatePending(state, race, signals, today);
    if (Object.keys(pending).length) flagged.push({ id: race.id, name: race.name, status: race.status, date: race.date, checked: lastChecked(race), kinds: pending });
  }
  // 대회가 목록에서 빠졌으면 표시도 지운다.
  const ids = new Set(races.map((race) => race.id));
  for (const id of Object.keys(state.pending)) if (!ids.has(id)) delete state.pending[id];
  for (const id of Object.keys(state.acked)) if (!ids.has(id)) delete state.acked[id];
  for (const url of Object.keys(state.urls)) if (!useCount.has(url)) delete state.urls[url];

  const rank = (row) => Math.min(...Object.keys(row.kinds).map((kind) => ORDER.indexOf(kind)));
  flagged.sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));
  const report = {
    generatedAt: new Date().toISOString(),
    today,
    note: "규칙(정규식)으로 본 후보예요. 공식 페이지를 직접 확인하기 전에는 대회 자료를 바꾸지 않아요(race-factory/ROUTINE.md).",
    counts: { ...counts, flagged: flagged.length, byKind: Object.fromEntries(ORDER.map((kind) => [kind, flagged.filter((row) => row.kinds[kind]).length])) },
    flagged,
    unreachable,
    down: [...down.keys()].sort(),
    skipped,
  };
  state.version = 1;
  state.updated = today;
  await mkdir(dirname(statePath), { recursive: true });
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(statePath, `${JSON.stringify(state)}\n`);
  await writeFile(outPath, `${JSON.stringify(report, null, 1)}\n`);
  if (issuePath) await writeFile(issuePath, `${renderIssue(report)}\n`);
  console.log(`watch ${today}: pages ${counts.urls} (ok ${counts.ok}, failed ${counts.failed}, skipped ${counts.skipped}) · flagged ${flagged.length} ${JSON.stringify(report.counts.byKind)}`);
  return report;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
