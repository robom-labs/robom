// 정모, 톡, 피드의 진짜 자료. 모임을 처음 열 때만 받는다. 서버 창구는 ui-src/b-live.ts, 여기서는 원본 화면(ui/js/meet.js, wide2.js)의 목록을 채우고 이름을 다시 정한다.
// 서버에 없는 것(조마다 다른 거리, 이야기 동그라미)은 그리지 않는다. 투표, 사진, 장소, 답장, 정모 고치기, 자리 알림, 친구는 real-b-talk9.js 가 켜진 것만 그린다.
import { AREAS, SIDO, areaHas, areaOf, joinRooms } from "./room-areas.js";
import { meetSpot, findRow, talkRow, commentRow, othersCheer, freeKm, openAt, MEET_MIN, meetCap, nearSpots, spotAt, onSpot, toward, PIN_SOON } from "./meet-shape.js";
import { areaFinder, rightDong } from "./meet-addr.js";
import { nameAsker, vague, withService } from "./meet-name.js";
import { nearNames } from "./meet-near.js";
import { talk9 } from "./real-b-talk9.js";
import { closed, oldRoom } from "./real-b-closed.js";
let live = null, L = null, T9 = null;
/** 휴대폰은 새 화면(ui/js/mt207.js, mo5.js)을 쓴다. 태블릿과 PC 는 여기 있는 화면. */
/** PC 와 태블릿의 새 화면(ui-src/real-pc.js). 자료 모양은 휴대폰과 같고, 그리기와 창은 PC 가 한다. */
const PC9 = !!window.__UI.pc, NEW9 = KIND === "phone" || PC9;
const TKB = tkB;
const { safe } = BX;
/** 지금 상태. k: load, guest, signup, err, none(서버 없음), teen, birthday, year, ok */
const G = { k: "load", text: "", n: null, few: false, ban: null, noJm: false, noFeed: true, next: null, at: 0, mErr: "", rErr: "", fErr: "" };
const wide = () => KIND !== "phone" && typeof WIDE !== "undefined" && WIDE.on;
const redo = () => (wide() && WIDE.WM[cur().n] ? WIDE.wre() : re());
const box = (h, x = "") => `<div style="text-align:center;padding:64px 24px;${x}">${h}</div>`;
const more_ = (w) => `<button class="btn" style="margin-top:18px" ${w}`;

// ── 사람 ── 원본은 사람을 번호로 부른다. 번호를 1보다 작은 수로 매기면 원본의 셈(7로 나눈 나머지)을 그대로 지나간다.
const PN = new Map(), HUE = ["#ff6a52", "#2f8f6b", "#3b6fd6", "#b7791f", "#8a56c2", "#0f8a9d", "#c2477f"];
for (const k of [NaN, undefined, 0, 1, 2, 3, 4, 5, 6]) PP[k] = ["", "#8b93a1", ""];
const who = (id, name) => {
  if (id === L?.me.id) return "me";
  let k = PN.get(id);
  if (!k) { k = (PN.size + 1) / 1e5; PN.set(id, k); PP[k] = ["", HUE[PN.size % 7], id]; }
  if (name) PP[k][0] = safe(name).slice(0, 16);
  return k;
};
const nm = (k) => (k === "me" || k < 0 ? ME.n : PP[k]?.[0] || "러너");
const face = (k, s) => (k === "me" || k < 0 ? fav_("me", s, ME.n) : pv(k, s));

// ── 규칙 동의와 안 됐을 때 ──
const RULE = ["서로 존중해요. 나쁜 말은 신고해 주세요. 3명이 신고하면 가려져요.", "연락처는 저절로 가려져요.", "정모 약속을 지켜요. 말없이 안 오면 러닝 온도가 1도 내려가요."];
let RUN_ = null;
const rules = (t, name, run) => {
  if (PC9) return BX.pcRules(t, name, RULE, run);
  RUN_ = run;
  sheet(`<div class="p"><h2 class="h2 el">${t}</h2>${RULE.map((r, i) => `<div class="row" style="gap:12px;padding:10px 0;align-items:flex-start"><b class="n" style="font-size:22px;width:20px;color:var(--act)">${i + 1}</b><span class="f1">${r}</span></div>`).join("")}<button class="btn go" style="margin-top:14px" ${a("mrule")}>${name}</button></div>`);
};
A.mrule = () => { const f = RUN_; closeSheet(); f?.(); };
/** 서버의 짧은 까닭을 사람 말로. 여기 없는 것은 서버의 글 그대로. */
const WHY_ = { MEETUP_FULL: "자리가 다 찼어요", MEETUP_JOIN_BANNED: "지금은 정모에 참가할 수 없어요", MEETUP_NOT_OPEN: "참가 신청이 끝났어요", MEETUP_NOT_FOUND: "정모를 찾을 수 없어요", MEETUP_REJOIN_BLOCKED: "출발 직전에 취소한 정모는 다시 참가할 수 없어요", MEETUP_HOST_LIMIT: "지금은 정모를 더 만들 수 없어요", MEETUP_NOT_ACTIVE: "끝난 정모예요", HOST_USE_CANCEL: "내가 만든 정모는 취소만 할 수 있어요", NOT_HOST: "정모를 만든 사람만 할 수 있어요", NOT_MEETUP_HOST: "정모를 만든 사람만 수정할 수 있어요", MEETUP_EDIT_CLOSED: "출발 2시간 전까지만 수정할 수 있어요", MEETUP_EDIT_LIMIT: "정모는 하루 10번까지 수정할 수 있어요", MEETUP_TITLE: "정모 이름은 2~40자로 적어 주세요", MEETUP_TITLE_PRIVATE: "정모 이름에는 연락처를 적을 수 없어요", MEETUP_PLACE_NOT_PUBLIC: "공원이나 광장 같은 공공장소를 골라 주세요", MEETUP_CAPACITY: "인원은 4~30명으로 정해 주세요", SEAT_LEFT: "지금 자리가 있어요. 바로 참가해 보세요", ROOM_MANAGER_REQUIRED: "방장과 부방장만 할 수 있어요", ROOM_LEADER_REQUIRED: "방장만 할 수 있어요", ROOM_BANNED: "다시 들어갈 수 없는 톡방이에요", NOT_ROOM_MEMBER: "톡방에 들어온 사람만 할 수 있어요", MESSAGE_NOT_FOUND: "이미 삭제된 메시지예요", REPLY_GONE: "이미 삭제된 메시지예요", STICKER_LIMIT: "이모티콘은 한 번에 3개까지 보낼 수 있어요", STICKER_NOT_AVAILABLE: "지금은 쓸 수 없는 이모티콘이에요", DUPLICATE_MESSAGE: "같은 메시지를 연달아 보낼 수 없어요", SLOW_MODE: "잠시 뒤에 보낼 수 있어요", REPORT_ALREADY_OPEN: "이미 신고했어요", REPORT_NOT_ALLOWED: "신고할 수 없어요", FEATURE_OFF: "아직 쓸 수 없는 기능이에요", RATE_LIMITED: "잠시 뒤에 다시 해 주세요", UNKNOWN: "잠시 뒤에 다시 해 주세요", NETWORK: "인터넷 연결을 확인해 주세요", NOT_ALLOWED: "권한이 없어요", INVALID_INPUT: "적은 내용을 확인해 주세요", INVALID_PACE: "페이스를 확인해 주세요", INVALID_COORD: "국내에서만 고를 수 있어요", NICKNAME_TAKEN: "이미 쓰는 이름이에요", NICKNAME_INVALID: "이름은 한글, 영문, 숫자 2~10자예요", NICKNAME_BANNED: "쓸 수 없는 말이 들어 있어요", NICKNAME_CHANGE_TOO_SOON: "이름은 30일에 한 번 바꿀 수 있어요" };
BX.why = (r) => WHY_[r?.code] || safe(r?.text) || "";
/** 서버가 안 된다고 했을 때. 소통 규칙 동의가 먼저면 물어보고 다시 한다. */
const bad = (r, again) => {
  if (again && /RULES_REQUIRED/.test(r.code)) return rules("먼저 약속해요", "동의", async () => { await L.consent(); again(); });
  toast(BX.why(r) || "잠시 뒤 다시 해 주세요");
};
const once = {};
/** 같은 단추를 두 번 눌러도 한 번만. */
const single = async (k, f) => { if (once[k]) return; once[k] = 1; try { await f(); } catch (e) { toast(BX.net(e)); } finally { delete once[k]; } };

// ── 정모 ──
const MI = new Map();
const pcOf = (p) => { const m = /^(\d+):(\d\d)$/.exec(p); return m ? +m[1] * 60 + +m[2] : 0; };
const pcT = (s) => (s ? pcs(s) : "걷다 뛰다");
const kmT = (x) => (x.km === "자유" ? "거리 자유" : `${x.km}km`);
const soonMin = (x) => (Date.parse(`${x.day}T${x.t}:00+09:00`) - Date.now()) / 6e4;
const put = (m) => {
  let i = MI.get(m.id);
  if (i == null) { i = JM.push({ id: m.id, mem: [] }) - 1; MI.set(m.id, i); }
  const x = JM[i], P = m.paces.map(pcOf), km = m.km ?? "자유";
  Object.assign(x, { day: m.date, d: Math.round((pd(m.date) - T0) / 864e5), t: m.time, p: safe(m.place) || "모이는 곳", at: m.at, sp: safe(m.hint), n: safe(m.title) || "정모", km, P, pc: P.length ? pcT(P[0]) : "편하게", mx: m.cap, go: m.going, room: m.room ?? roomOf(m.id), host: m.host, mine: m.mine ? 1 : 0, off: 0, cx: 0 });
  if (NEW9) Object.assign(x, meetSpot({ ...m, at: x.at }, HERE));
  if (P.length > 1) x.G = P.map((s) => ({ km, pc: s || "걷다 뛰다" })); else delete x.G;
  MT.joined[i] = m.joined;
  seat(i);
};
/** 가는 사람 자리: 아는 사람은 얼굴, 나머지는 빈 자리로 수만 맞춘다. */
/** 서버의 정모 줄에는 톡방 번호가 비어 있을 수 있다. 그때는 톡방 목록에서 그 정모의 방을 찾는다. */
const roomOf = (id) => ALL.find((r) => r.meet === id)?.id ?? null;
const seat = (i) => {
  const x = JM[i], w = x.mem.filter((k) => k !== "me");
  w.length = Math.max(0, x.go - (MT.joined[i] ? 1 : 0));
  x.w = w;
};
const uOf = (id) => "j-" + id;
/** 참가한 정모의 번호. 훈련 계획에는 넣지 않고(말씀 369), 취소를 알리려고 번호만 적어 둔다. */
const planned = () => [...new Set([...(S.jn || []), ...Object.values(Plan.d).flat().filter((x) => /^j-/.test(x.u)).map((x) => x.u.slice(2))])];
const plan = (gone = []) => {
  const g = gone.filter((m) => planned().includes(m.id)), L = [...MI].filter(([, i]) => MT.joined[i] && !JM[i].off && soonMin(JM[i]) > -240).map(([id]) => id);
  if (JSON.stringify(L) !== JSON.stringify(S.jn || [])) { S.jn = L; save(); }
  if (BX.noJ()) Plan.save();
  for (const m of g) toast(`취소된 정모예요. ${safe(m.title) || "정모"}`);
};
/** 계획의 정모가 목록의 몇 번인지(BX.tag 가 물어본다). */
const mi = (id) => { const i = MI.get(id); return i != null && !JM[i].off ? i : null; };
const meets = async () => {
  const r = await L.meets(HERE, RB.place.now()?.key ?? null, planned(), NEW9 ? RG7.w() : "me");
  if (!r.ok) { G.noJm = !!r.gone; G.mErr = r.gone ? "" : r.text; return; }
  G.noJm = false;
  G.mErr = "";
  const on = new Set(r.data.list.map((m) => m.id)), cut = new Map(r.data.cancelled.map((m) => [m.id, m]));
  for (const [id, i] of MI) if (!on.has(id)) { JM[i].off = 1; if (cut.has(id)) JM[i].cx = 1; }
  r.data.list.forEach(put);
  CUT.clear();
  for (const m of r.data.cancelled) if (m.room) CUT.add(m.room);
  plan(r.data.cancelled);
};
/** 취소된 정모의 톡방. */
const CUT = new Set();
const members = async (i) => {
  const x = JM[i], r = await L.members(x.id);
  if (!r.ok) return;
  x.mem = r.data.sort((p, q) => q.host - p.host).map((m) => who(m.id, m.name));
  seat(i);
};

// ── 톡 ──
let ALL = [];
const RI = new Map();
let FAR = null, FAR_T = 0;
/** 전국의 방은 1분에 한 번만 새로 받는다. 못 받으면 받아 둔 것으로. */
const far = async () => {
  if (!L.roomsFar || Date.now() - FAR_T < 6e4) return;
  const r = await L.roomsFar().catch(() => null);
  if (r?.ok) { FAR = r.data; FAR_T = Date.now(); }
};
/** 톡방 목록 한 줄의 둘째 글: 마지막 대화가 아니라 어떤 방인지(말씀 489). 정모는 언제 어디서, 지역은 든 곳, 대회와 크루는 날짜와 지역. */
const about = (m, j) => {
  if (CUT.has(m.id)) return "취소됨";
  if (j) { const [h, n] = String(j.t || "").split(":"); return [`${+j.day.slice(5, 7)}월 ${+j.day.slice(8, 10)}일${h ? ` ${+h}시${+n ? ` ${+n}분` : ""}` : ""}`, j.p].filter(Boolean).join(", "); }
  const x = m.kind === "dong" ? areaOf(m.region) : null, f = FAR?.find((r) => r.id === m.id), day = f?.day;
  if (x) return [x.sd, x.sub].filter(Boolean).join(", ");
  return [day ? `${+day.slice(5, 7)}월 ${+day.slice(8)}일` : "", `${m.sd || f?.sd || ""} ${m.gu || f?.gu || ""}`.trim()].filter(Boolean).join(", ") || (m.kind === "crew" ? "전국" : m.kind === "meetup" ? "정모" : m.kind === "race" ? "대회" : "");
};
const rooms = async () => {
  const [r] = await Promise.all([L.rooms(), far()]);
  if (!r.ok) { G.rErr = r.text; return; }
  G.rErr = "";
  ALL = joinRooms(r.data, FAR, L.midOf);
  for (const m of ALL) { const j = m.meet != null ? JM[MI.get(m.meet)] : null; if (j && !j.room) j.room = m.id; }
  const open = new Set(OPEN.keys());
  TKR.splice(0, TKR.length, ...ALL.filter((x) => x.joined).sort((p, q) => q.at - p.at).map((m) => {
    const x = RI.get(m.id) || { id: m.id };
    RI.set(m.id, x);
    const j = m.meet != null ? JM[MI.get(m.meet)] : JM.find((z) => z.room === m.id);
    return Object.assign(x, { n: safe(m.title) || "톡방", ph: j?.p || m.title, l: CUT.has(m.id) ? "취소됨" : m.last ? (m.who ? `${m.who}: ` : "") + m.last : "", t: m.when || "", u: open.has(m.id) && !document.hidden ? 0 : m.unread, c: m.count, mute: m.mode === "off", kd: m.kind, at9: m.at, s9: about(m, j) });
  }));
  badge();
};
const TT = document.title;
/** 안 읽은 수는 탭 이름에도. */
const badge = () => {
  const n = TKR.reduce((s, x) => s + (x.mute ? 0 : x.u), 0), t = document.title.replace(/^\(\d+\+?\) /, "") || TT;
  document.title = n ? `(${n > 99 ? "99+" : n}) ${t}` : t;
  if (PC9) BX.pcRooms?.();
};
/** 열어 둔 톡방: 그 방만 실시간. */
const OPEN = new Map(), DRF = {};
const row = (m) => {
  const x = [who(m.from), m.text, m.time, m.sticker ? { im: `/stickers/${m.sticker.set}/${String(m.sticker.n).padStart(2, "0")}.svg` } : undefined, m.id];
  x.at = m.at;
  x.src = m;
  return x;
};
const fill = (id) => { const o = OPEN.get(id); if (o) MS[id] = o.list.map(NEW9 ? (m) => (T9 ? T9.row(talkRow(row(m)), id) : talkRow(row(m))) : row).concat(o.wait); };
const add = (id, m) => {
  const o = OPEN.get(id);
  if (!o || o.list.some((x) => x.id === m.id)) return;
  if (m.from === L.me.id) { const i = o.wait.findIndex((w) => w.id === m.id || w[1] === m.text); if (i >= 0) o.wait.splice(i, 1); }
  o.list.push(m);
  fill(id);
  if (!o.names.has(m.from)) names(id);
  const x = RI.get(id);
  if (x) { x.l = (m.from === L.me.id ? "" : `${nm(who(m.from))}: `) + (m.text || "이모티콘"); x.t = m.time.replace(/^\d+\/\d+ /, ""); x.at9 = Date.now(); line(x); }
  draw(id);
  T9?.more(id);
  if (!document.hidden) L.touch(id);
};
/** 가리기는 원문을 서버에 남기므로 방침 시행일(NEW_UI_MORE_ON)부터. */
const canHide = (id) => !!L?.more && !!OPEN.get(id)?.lead;
const names = async (id) => {
  const o = OPEN.get(id), r = await L.people(id);
  if (!o || !r.ok) return;
  o.people = r.data;
  for (const p of r.data) { who(p.id, p.name); o.names.add(p.id); }
  const x = RI.get(id);
  if (x) x.c = r.data.length;
  draw(id);
  side(id);
};
const enter = async (id) => {
  if (OPEN.has(id) || !L) return;
  const o = { list: [], wait: [], people: [], names: new Set(), more: false, lead: false, off: null, ok: false, err: "" };
  OPEN.set(id, o);
  /** quiet = 실시간이 안 될 때 뒤에서 읽는 것. 새것이 없으면 화면을 다시 그리지 않는다. */
  const get = async (quiet) => {
    // 답이 없으면 8초 뒤 「다시」. 늦게라도 오면 그 글이 열린다.
    const late = setTimeout(() => { if (OPEN.get(id) === o && !o.ok) { o.err = "인터넷 연결을 봐 주세요"; draw(id); } }, 8000);
    const r = await L.talk(id).catch((e) => ({ ok: false, text: BX.net(e) })).finally(() => clearTimeout(late));
    if (OPEN.get(id) !== o || (quiet && (!r.ok || r.data.list.at(-1)?.id === o.list.at(-1)?.id))) return;
    if (!r.ok) { o.err = safe(r.text); return draw(id); }
    const old = o.list.filter((m) => r.data.list.length && m.at < r.data.list[0].at);
    o.list = old.concat(r.data.list);
    if (!old.length) o.more = r.data.more;
    o.ok = true;
    o.err = "";
    fill(id);
    draw(id, !quiet);
    T9?.more(id, 0).then(() => T9.more(id, 1));
    L.touch(id);
  };
  o.off = L.listen(id, (m) => add(id, m), (mid) => { const m = o.list.find((z) => z.id === mid); if (m) { m.text = "가려진 글"; m.sticker = null; m.hid = 1; fill(id); draw(id); } }, (quiet) => { get(quiet); });
  o.get = get;
  await Promise.all([get(), names(id), L.leader(id).then((v) => { o.lead = v; }).catch(() => {})]);
  draw(id);
};
const shut = (keep = []) => { for (const [id, o] of OPEN) if (!keep.includes(id)) { o.off?.(); OPEN.delete(id); } };
/** 지금 보이는 톡방만 이어 둔다. */
const seen = () => {
  if (PC9) return BX.pcSeen?.() ?? [];
  if (tab !== "meet" || G.k !== "ok") return [];
  if (!wide()) return cur().n === "room" ? [cur().p.id] : [];
  return MT.t === "talk" && !WIDE.WS.tl ? [WIDE.WS.room || TKR[0]?.id, WIDE.WS.r2].filter(Boolean) : [];
};
/** 글 줄들. 넓은 화면은 줄의 차례로 글을 찾으므로 줄 하나에 요소 하나. */
const lines = (id) => {
  const o = OPEN.get(id), Q = MS[id] || [];
  let pr = null, dy = "";
  return Q.map((m, i) => {
    const me = m[0] === "me", d = m.at ? iso(new Date(m.at)) : "", nd = d && d !== dy, f = pr !== m[0] || nd;
    pr = m[0];
    if (d) dy = d;
    const hid = m.src?.hid || m[1] === "가려진 글", tm = `<span class="s13 mut nw">${m.at ? m[2].replace(/^\d+\/\d+ /, "") : m[2]}</span>`;
    const b = m[3] ? `<img src="${m[3].im}" alt="이모티콘" width="120" height="120" style="display:block">` : `<span style="display:inline-block;vertical-align:top;max-width:${me ? 250 : 230}px;overflow-wrap:anywhere;white-space:pre-wrap;border-radius:${me ? "18px 4px 18px 18px" : "4px 18px 18px 18px"};padding:10px 14px;${hid ? "color:var(--mut);background:var(--sf)" : me ? "background:#ffe14d;color:#1c1a10" : "background:var(--up)"}">${esc(m[1])}</span>`;
    const t = m[4] ? `<button style="text-align:left;display:block;max-width:100%" ${a("msg", id, m[4])}>${b}</button>` : b;
    const day = nd ? `<b class="s13 mut" style="display:block;width:100%;text-align:center;margin:${i ? 14 : 0}px 0 12px">${md(pd(d))} ${WD[pd(d).getDay()]}요일</b>` : "";
    return `<div class="row" style="flex-wrap:wrap;gap:0">${day}${me ? `<div class="row" style="width:100%;justify-content:flex-end;align-items:flex-end;gap:6px;margin-top:${f && !nd ? 12 : 4}px">${tm}${t}</div>` : `<div class="row" style="width:100%;align-items:flex-start;gap:8px;margin-top:${f && !nd ? 12 : 4}px">${f ? `<button ${a("pp", m[0])} aria-label="${nm(m[0])}">${pv(m[0], 38)}</button>` : '<span style="width:38px;flex:none"></span>'}<div style="min-width:0">${f ? `<b class="s14" style="display:block;margin-bottom:4px">${nm(m[0])}</b>` : ""}<div class="row" style="align-items:flex-end;gap:6px">${t}${tm}</div></div></div>`}</div>`;
  }).join("") || (o?.ok ? box(`<b class="mut">첫 인사를 남겨 보세요</b>`) : o?.err ? off0(o.err) ? net0(a("rget", id)) : box(`<b>${o.err}</b><br>${more_(a("rget", id))}>다시</button>`) : "");
};
A.rget = (id) => { const o = OPEN.get(id); if (o) { o.err = ""; draw(id); o.get(); } };
const boxOf = (id) => (wide() && WIDE.WS.r2 === id ? $("#ms2") : seen()[0] === id ? $("#ms") : null);
/** 톡방 글만 다시 그린다. 쓰던 글과 커서는 건드리지 않는다. */
const draw = (id, end) => {
  if (PC9) return BX.pcTalk?.(id, end);
  const e = boxOf(id);
  if (!e) return;
  const low = end || e.scrollHeight - e.scrollTop - e.clientHeight < 80;
  e.innerHTML = NEW9 ? lines9(id) : lines(id);
  tips(e, id);
  if (low) e.scrollTop = 1e6;
};
/** PC: 글에 마우스를 올리면 복사, 신고(방장은 가리기). */
const tips = (e, id) => {
  if (!wide()) return;
  (MS[id] || []).forEach((m, i) => {
    const r = e.children[i], w = r?.lastElementChild;
    if (!w || !m[4] || m[3] || m.src?.hid) return;
    r.querySelector(".wbt")?.remove();
    w.classList.add("wmsg");
    const d = document.createElement("span");
    d.className = "wbt";
    d.innerHTML = `<button data-w="cpy|${esc(id)}|${i}">복사</button>${m[0] === "me" ? "" : `<button ${a("mrep", id, m[4])}>신고</button>`}${canHide(id) ? `<button ${a("mhide", id, m[4])}>가리기</button>` : ""}`;
    m[0] === "me" ? w.prepend(d) : w.append(d);
  });
};
/** 넓은 화면의 왼쪽 목록 한 줄. */
const line = (x) => {
  const e = $$(".wtr1 [data-w]").find((z) => z.dataset.w === "rm|" + x.id), s = e && $$(".wt2 small", e);
  if (s?.length > 1) { s[0].textContent = x.s9 ?? x.l; s[1].textContent = x.t.replace(/^오[전후] /, ""); }
  BX.pcRooms?.(); // PC 톡방 목록도 새 말로
};

// ── 피드 ──
const KD = { 질문: "ask" };
const toFeed = (p) => {
  const o = FD.find((x) => x.id === p.id) || { id: p.id, c: [], ...(NEW9 ? { p: "방금" } : {}) }; // 새 화면에서 「방금」은 곳을 안 적는 글(코스를 짐작해 붙이지 않게)
  if (NEW9) Object.defineProperty(o, "lk", { configurable: true, get() { return othersCheer(this.n0, this.lkd); } });
  return Object.assign(o, { w: p.mine ? "me" : who(p.from, p.name), kd: KD[p.topic] || (p.run && p.run.km ? "run" : "txt"), tp: p.topic, ag: p.ago, x: p.text, km: p.run?.km ?? null, t: p.run?.sec ? mmss(p.run.sec) : "", n0: p.cheers, lkd: p.cheered, cn: p.comments, a: 1 });
};
const feed = async (more) => {
  const r = await L.feed(more ? G.next : null);
  if (!r.ok) { G.noFeed = !!r.gone; G.fErr = r.gone ? "" : r.text; BX.feedOk = !r.gone; return; }
  G.noFeed = false;
  G.fErr = "";
  BX.feedOk = true;
  const hid = new Set(S.fh || []), N = r.data.posts.filter((p) => !hid.has(p.id)).map(toFeed), old = more ? FD.slice() : [];
  FD.splice(0, FD.length, ...old, ...N.filter((x) => !old.includes(x)));
  G.next = r.data.next;
};
const comments = async (i) => {
  const x = FD[i], r = await L.comments(x.id);
  if (!r.ok) return bad(r);
  x.c = r.data.map((c) => [c.mine ? "me" : who(c.from, c.name), c.text, c.id]);
  if (NEW9) x.c = x.c.map(commentRow);
  x.cn = x.c.length;
  x.got = 1;
};

// ── 받기 ──
let going = null;
const wipe = () => { shut(); JM.splice(0); MI.clear(); BX.tag(); MT.joined = {}; TKR.splice(0); RI.clear(); FD.splice(0); ALL = []; for (const k in MS) delete MS[k]; };
/**
 * 8초만 기다린다. 화면은 그때 「다시」를 보이고(gate, REAL.slow), 늦게라도 온 답은 그 사람 것이면 그대로 쓴다.
 * again = 답 없는 것이 걸려 있어도 새로 묻는다. 사람이 바뀌었을 때도 그렇다.
 */
let turn = 0, asked = null;
const load = (again) => {
  if (!live) return Promise.resolve();
  if (going && !again && asked === BX.who) return going;
  asked = BX.who;
  if (G.k === "load") REAL.slow("meet", BX.waitDraw);
  const p = Promise.race([ask(++turn), new Promise((r) => setTimeout(r, 8000))]).finally(() => {
    if (going === p) going = null;
    if (G.k !== "load") { REAL.slow0("meet"); tries = 0; }
    G.at = Date.now();
    REAL.deep();
  });
  return (going = p);
};
/** 폰 알림을 눌러 온 톡방이나 정모를 연다. 목록에 없으면(나갔거나 취소됨) 모임 화면 그대로. */
REAL.deep = () => {
  if (!REAL.to || !L) return;
  const [k, id] = REAL.to;
  REAL.to = null;
  if (k === "room" && RI.has(id)) wide() ? WIDE.X.rm(id) : go("room", { id }, { full: 1 });
  else if (k === "meetup" && MI.has(id)) go("jm", { i: MI.get(id) });
};
/** 톡방이나 정모에 처음 들어갔을 때 한 번만 폰 알림을 켤지 묻는다(앱에서만, 폰의 창이 묻는다). */
const ring = () => { if (BX.app?.push && BX.app.perm && !BX.app.perm.notif && !S.askn) { S.askn = 1; save(); BX.post({ t: "notif" }); } };
const ask = async (my) => {
  const w = BX.who, mine = () => BX.who === w || (BX.who.id === w.id && BX.who.status === w.status);
  try {
    if (!w.status) { G.k = "load"; return; }
    if (w.status !== "member") {
      if (L) { wipe(); L = null; }
      G.k = w.status;
      if (G.k === "guest") { const c = await live.guestCount(HERE, RB.place.now()?.key ?? null).catch(() => null); if (!mine()) return; G.n = c?.n ?? null; G.few = !!c?.few; }
      return;
    }
    if (!L || L.me.id !== w.id) {
      wipe();
      const N = await live.openLive({ id: w.id, nickname: w.nickname, region: w.region });
      if (!mine()) return;
      if (!N) { G.k = "err"; G.text = ""; return; }
      if (!L || L.me.id !== w.id) {
        L = N;
        if (L.more) await T9?.start();
        spots();
        L.every(() => { if (G.k === "ok" && Date.now() - G.at > 5e4) load().then(tick); });
      }
    }
    const k = await L.lock();
    if (!mine()) return;
    if (!k.ok) { if (my === turn && G.k !== "ok") { G.k = "err"; G.text = safe(k.text); } return; }
    const lock = k.data.lock;
    G.why = k.data.canOpen ? "" : safe(k.data.why[0]) || "아직 정모를 만들 수 없어요";
    G.ban = null;
    if (lock === "sanction") { const s = await L.sanction(); G.ban = { id: s.ok ? s.data?.id : null, r: s.ok ? safe(s.data?.reason) : "", until: k.data.until }; }
    else if (lock !== "ok") { wipe(); G.k = lock; return; }
    await meets();
    await Promise.all([rooms(), feed()]);
    if (!mine()) return;
    G.k = "ok";
    REAL.slow0("meet");
    if (!going || my !== turn) tick();
  } catch (e) { const t = BX.net(e); if (my === turn && G.k !== "ok") { G.k = "err"; G.text = t; } }
};
const tick = () => {
  if (PC9) return BX.pcTick?.();
  if (tab !== "meet") return;
  const n = cur().n;
  if (n === "room" || (wide() && MT.t === "talk")) { TKR.forEach(line); return; }
  if (["meet", "jm"].includes(n)) BX.soon();
};
/** 「다시」. 새로 묻고, 두 번째에도 답이 없으면 쪽을 새로 연다(연결이 바뀐 뒤 죽은 길에 묶인 것은 새로 열어야 풀린다). */
let tries = 0;
const retry = (draw) => {
  if (REAL.past("meet")) tries++;
  G.k = "load";
  REAL.slow0("meet");
  if (!BX.who.status) BX.login().catch(() => {});
  load(1).then(draw);
  draw();
  if (tries > 1) BX.anew('[data-wait="m"]');
};
A.mload = () => retry(() => { if (tab === "meet") redo(); });
/** 화면을 열 때마다(30초 안에 받은 것은 그대로). 서버 창구(live)가 아직 안 왔으면 묻지 않는다: 물으면 곧바로 끝나고 다시 그리고 또 물어서 화면이 멎는다. 오면 start 가 받는다. */
const fresh = () => { if (live && Date.now() - G.at > 3e4 && !going) load().then(() => { if (tab === "meet") tick(); }); };

// ── 못 들어올 때 ──
const gate = () => {
  const T = (t, s, b = "") => box(`<span style="display:inline-grid;place-items:center;width:84px;height:84px;border-radius:30px;background:var(--sf);color:var(--ac)">${ic2("chat", 42)}</span><h2 class="d d24" style="margin:20px 0 6px">${t}</h2>${s ? `<p class="mut">${s}</p>` : ""}${b}`);
  const go_ = (n) => `${more_(a("mlogin"))}>${n}</button>`;
  if (G.k === "load") return REAL.slow("meet", BX.waitDraw) ? net0(a("mload")) : box(`<b class="mut" role="status" data-wait="m">불러오는 중</b>`);
  if (G.k === "guest") return live.meetOn ? e0(G.n ? `가까운 정모 ${G.n}개${G.few ? " 넘게" : ""}` : live.feedOn ? "정모, 톡, 피드" : "정모와 톡", "로그인", a("mlogin")) : T("모임", "", go_("로그인"));
  if (G.k === "signup") return T("가입을 마쳐 주세요", "조금만 더 하면 돼요", go_("이어서 하기"));
  if (G.k === "teen") return T("만 19세부터", "정모와 톡은 만 19세부터 함께해요");
  if (G.k === "birthday") return T("올해 생일이 지났나요", "정모와 톡은 만 19세부터예요", `<div class="row" style="justify-content:center;gap:8px;margin-top:18px"><button class="btn gh" ${a("mbirth", 0)}>아직</button><button class="btn" ${a("mbirth", 1)}>지났어요</button></div>`);
  if (G.k === "year") return T("태어난 해", "한 번만 적어요. 나중에 못 바꿔요", `<div class="row" style="justify-content:center;gap:8px;margin-top:18px"><input id="myr" inputmode="numeric" maxlength="4" aria-label="태어난 해" placeholder="1990" style="width:120px;height:52px;border-radius:18px;background:var(--sf);text-align:center"><button class="btn" ${a("myear")}>저장</button></div>`);
  if (G.k === "none") return T("지금은 열 수 없어요", "");
  if (off0(G.text)) return net0(a("mload"));
  return T(G.text || "불러오지 못했어요", "", `${more_(a("mload"))}>다시</button>`);
};
A.mlogin = () => BX.goLogin();
A.mbirth = (v) => single("birth", async () => { const r = await L.birthday(!!+v); if (!r.ok) return bad(r); await load(); redo(); });
A.myear = () => {
  const y = +$("#myr").value;
  if (!(y > 1900 && y <= +TODAY.slice(0, 4))) return $("#myr").focus();
  single("year", async () => { const r = await L.year(y); if (!r.ok) return bad(r); await load(); redo(); });
};
/** 이용 제한 중이면 위에 한 줄. 이의 신청은 제한마다 한 번. */
const band_ = () => (G.ban ? `<div class="p"><div class="row" style="background:var(--sf);border-radius:min(20px,var(--r));padding:14px 16px;margin:10px 0;gap:10px">${ic("lock")}<span class="f1"><b>이용 제한 중</b><span class="s14 mut" style="display:block">${G.ban.r || "운영 정책"}${G.ban.until && G.ban.until !== "infinity" ? `, ${md(new Date(G.ban.until))}까지` : ""}</span></span>${G.ban.id ? `<button class="btn sm" ${a("mapl")}>이의 신청</button>` : ""}</div></div>` : "");
A.mapl = () => { sheet(`<div class="p"><h2 class="h2">이의 신청</h2><textarea id="mapt" rows="5" maxlength="1000" aria-label="까닭" placeholder="까닭 (10자 이상)" style="width:100%;border-radius:18px;background:var(--sf);padding:14px 16px;resize:none"></textarea><button class="btn go" style="margin-top:10px" ${a("mapl2")}>보내기</button></div>`); };
A.mapl2 = () => {
  const t = $("#mapt").value.trim();
  if ([...t].length < 10) return $("#mapt").focus();
  single("appeal", async () => { const r = await L.appeal(G.ban.id, t); if (!r.ok) return bad(r); closeSheet(); toast("보냈어요. 7일 안에 알려 드려요"); });
};
/** 회원만 되는 일 앞에서. */
const can = () => {
  if (G.k === "ok") return true;
  if (G.k === "guest" || G.k === "signup") { BX.goLogin(); return false; }
  tab = "meet";
  stack = [{ n: "meet", p: {} }];
  paint("");
  return false;
};

// ── 휴대폰: 모임 첫 화면 ──
const TABS = () => [["jm", "정모"], ["talk", "톡"], ["feed", "피드"]].filter(([k]) => !(k === "feed" && G.noFeed) && !(k === "jm" && G.noJm));
const dayN = (x) => (x.d === 0 ? "오늘" : x.d === 1 ? "내일" : `${md(dadd(T0, x.d))} ${WD[dadd(T0, x.d).getDay()]}요일`);
const near_ = () => JM.map((x, i) => ({ ...x, i })).filter((x) => !x.off && x.d >= 0).sort((p, q) => p.d - q.d || (p.t < q.t ? -1 : 1));
const jbtn = (x) => (MT.joined[x.i] ? `<span class="row b s14" style="gap:4px;color:var(--ok)">${ic("check", 18)}${x.mine ? "내 정모" : "참가 중"}</span>${x.mine ? "" : `<button class="btn sm" style="background:var(--bg);color:var(--ink)" ${a("join", x.i)}>참가 취소</button>`}` : x.go >= x.mx ? `<b class="s14 mut">다 찼어요</b>` : `<button class="btn sm" ${a("join", x.i)}>참가</button>`);
/** 모이는 곳이 아는 코스면 그 사진. 모르는 곳에는 사진을 지어 넣지 않는다. */
const pho = (n) => COURSES.find((c) => c.n === n && c.ph)?.ph || "";
/** 정모 때의 날씨: 받은 예보가 이 근처(30km)일 때만. 시간별 예보가 있으면 그 시각, 없으면 그날 오전이나 오후 예보. */
const jwe = (x) => {
  const { wx, midk, hk, wi } = REAL;
  if (wx.s !== "ok" || !x.at || RB.distanceKm({ lat: x.at[0], lng: x.at[1] }, { lat: HERE[0], lng: HERE[1] }) > 30) return "";
  const H = +x.t.slice(0, 2), near = (z) => Math.abs(z.h - H), h = wx.d.hours.filter((z) => z.date === x.day && near(z) < 2).sort((p, q) => near(p) - near(q))[0];
  const m = h ? null : wx.d.mid.find((z) => z.date === x.day);
  if (!h && !m) return "";
  const k = h ? hk({ sn: h.sn || h.lv?.snow, mm: h.mm || h.lv?.rain, cl: h.cloud }) : midk(((H < 12 ? m.am : m.pm) || m).sky), t = h ? h.t : H < 12 ? m.lo : m.hi, w = { n: "눈", r: "비", x: "비" }[k];
  return `<span class="jwc ${w ? "on" : ""}">${k ? wi(k, 22, H < 6 || H > 18) : ""}${t == null ? "" : `${t}°`}${w ? ` ${w}` : ""}</span>`;
};
const jcard = (x) => `<div class="card" style="border-radius:var(--r);overflow:hidden;background:var(--sf);margin-bottom:14px;position:relative"><button style="display:block;width:100%;text-align:left" ${a("go", "jm", JSON.stringify({ i: x.i }))}>${pho(x.p) ? `<span style="display:block;height:150px;position:relative"><img src="${pho(x.p)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block"><span style="position:absolute;inset:0;background:linear-gradient(rgba(8,12,20,.0) 30%,rgba(8,12,20,.7))"></span><span style="position:absolute;left:16px;bottom:10px;right:16px;color:#fff;display:flex;align-items:flex-end;gap:10px"><b class="s20 el f1" style="display:block">${jt(x.t)}, ${x.p}</b>${jwe(x)}</span></span>` : `<span class="row" style="gap:10px;padding:18px 16px 0"><b class="s20 el f1" style="display:block">${jt(x.t)}, ${x.p}</b>${jwe(x).replace("jwc", "jwc jwd")}</span>`}<span class="row" style="padding:14px 16px 0"><span class="f1" style="min-width:0"><b class="el" style="display:block;font-size:17px">${x.n}</b><span class="s14 mut el" style="display:block;margin-top:2px">${x.P.length > 1 ? `${x.P.length}개 조로 나눠 뛰어요` : x.P[0] ? `1km에 ${x.pc}` : x.P.length ? "걷다 뛰다" : "편하게"}</span></span><span class="nw b">${x.km === "자유" ? "거리 자유" : `<span class="n" style="font-size:28px">${x.km}</span>km`}</span></span></button><div class="row" style="padding:10px 12px 12px 16px;min-height:62px"><span class="s14 mut b f1">${live.meetOn ? `${x.go} / ${x.mx}명` : MT.joined[x.i] ? "" : "준비 중"}</span>${live.meetOn || MT.joined[x.i] ? jbtn(x) : A.jpl.btn(x.i, "btn sm")}</div></div>`;
jmB = () => {
  if (G.mErr) return off0(G.mErr) ? net0(a("mload")) : box(`<b>${safe(G.mErr)}</b><br>${more_(a("mload"))}>다시</button>`);
  const N = near_().filter((x) => MT.d < 0 || x.d === MT.d);
  let last = -1;
  return `<div class="p" style="padding-top:4px">${N.map((x) => { const h = x.d !== last ? `<h2 class="d d20" style="margin:${last < 0 ? 2 : 22}px 0 10px">${dayN(x)}</h2>` : ""; last = x.d; return h + jcard(x); }).join("") || box(`<b class="s20">${MT.d < 0 ? "가까이에 아직 없어요" : "이날은 아직 없어요"}</b><br>${more_(a("mkjm"))}>정모 만들기</button>`, "padding:50px 0")}</div>`;
};
tkB = () => {
  if (G.rErr) return off0(G.rErr) ? net0(a("mload")) : box(`<b>${safe(G.rErr)}</b><br>${more_(a("mload"))}>다시</button>`);
  if (!TKR.length) { const N = near_().slice(0, 3); return `${box(`<b class="s20">아직 톡방이 없어요</b><br>${more_(a("newt"))}>새 톡방</button>`, "padding:40px 24px 30px")}${N.length ? `<div class="p"><h2 class="d d20" style="margin:0 0 10px">다가오는 정모</h2>${N.map(jcard).join("")}</div>` : ""}`; }
  return TKB();
};
R.meet = (p) => {
  if (p.t) { MT.t = p.t; delete p.t; }
  if (G.k !== "ok") return `<div class="hero" style="padding-bottom:12px"><h1 class="p d d34" style="margin:8px 0 0">모임</h1></div>${gate()}`;
  const T = TABS();
  if (!T.some(([k]) => k === MT.t)) MT.t = T[0][0];
  const un = TKR.reduce((s, x) => s + x.u, 0), add_ = { jm: ["정모 만들기", "mkjm"], talk: ["새 톡방", "newt"], feed: ["올리기", "postk"] }[MT.t];
  return `<div class="hero" style="padding-bottom:${MT.t === "jm" ? 18 : 12}px"><div class="row" style="padding-right:12px;height:58px"><div class="seg f1">${T.map(([k, n]) => `<button class="${MT.t === k ? "on" : ""}" ${a("mt", k)}>${n}${k === "talk" && un ? `<span class="n" style="font-size:13px;background:#ff6a52;color:#1a0906;border-radius:9px;padding:2px 6px;margin-left:3px;vertical-align:8px">${un > 99 ? "99+" : un}</span>` : ""}</button>`).join("")}</div><button class="ib" aria-label="${add_[0]}" style="background:var(--btn);color:var(--onbtn)" ${a(add_[1])}>${ic("plus", 24)}</button></div>${MT.t === "jm" ? jmHead() : ""}</div>${band_()}${{ jm: jmB, talk: tkB, feed: fdB }[MT.t]()}`;
};
Mn.meet = () => { fresh(); };

// ── 정모 하나 ──
R.jm = ({ i }) => {
  const x = JM[i];
  if (G.k !== "ok" || !x) return top_("정모") + (G.k === "ok" ? box("<b>없는 정모예요</b>") : gate());
  const d = dadd(T0, x.d), on = MT.joined[i] && !x.off, c = COURSES.find((z) => z.n === x.p && z.ph), full = x.go >= x.mx && !on;
  const P = (on ? ["me", ...x.w] : x.w), rest = x.go - P.filter(Boolean).length;
  return `<div style="position:relative;height:${pho(x.p) ? 320 : 210}px;margin-top:-14px;background:#1b1240">${pho(x.p) ? `<img src="${pho(x.p)}" alt="" style="width:100%;height:100%;object-fit:cover">` : ""}<div style="position:absolute;inset:0;background:linear-gradient(rgba(8,12,20,.35),transparent 30%,rgba(8,12,20,.72))"></div><button class="ib" aria-label="뒤로" style="position:absolute;left:12px;top:16px;background:var(--bg)" ${a("back")}>${ic("back", 24)}</button><div style="position:absolute;left:20px;right:20px;bottom:18px;color:#fff"><b>${x.cx ? "취소됨, " : ""}${md(d)} ${WD[d.getDay()]}요일 ${jt(x.t)}</b><h1 class="d d34" style="color:#fff;margin-top:4px;overflow-wrap:anywhere">${x.n}</h1></div></div><div class="p"><div class="row" style="margin-top:20px">${[["거리", x.km === "자유" ? "자유" : x.km + "km"], x.P.length > 1 ? ["나눠 뛰기", x.P.length + "개 조"] : ["1km에", x.pc], ["가는 사람", `${x.go} / ${x.mx}명`]].map(([k, v]) => `<div class="f1"><span class="s14 mut b">${k}</span><br><b class="s20">${v}</b></div>`).join("")}</div>${x.P.length > 1 ? `<div style="margin-top:20px">${x.P.map((s, q) => `<div class="li" style="min-height:54px"><b class="f1" style="color:var(--act)">${q + 1}조</b><b>${s ? "1km에 " : ""}${pcT(s)}</b></div>`).join("")}</div>` : ""}${x.at ? `<div style="margin-top:22px;position:relative;height:180px;border-radius:var(--r);overflow:hidden;background:var(--sf)">${jmap(x.at, 350, 180)}<b style="position:absolute;left:10px;bottom:10px;background:var(--bg);color:var(--ink);border-radius:14px;padding:9px 14px;box-shadow:var(--sh)">${x.p}${x.sp ? ", " + x.sp : ""}</b></div>` : `<div class="li" style="margin-top:14px">${ic("pin")}<b>${x.p}${x.sp ? ", " + x.sp : ""}</b></div>`}${c ? `<button class="row" style="width:100%;margin-top:12px;background:var(--sf);border-radius:var(--r);padding:10px 16px 10px 10px" ${a("go", "crs", JSON.stringify({ i: COURSES.indexOf(c) }))}><span style="width:84px;height:76px;padding:10px;flex:none">${rline(c.p, "var(--ac)", 5)}</span><span class="f1" style="text-align:left"><b>${x.p}</b><br><span class="s14 mut">달릴 길 보기</span></span>${ic("right")}</button>` : ""}<div class="sec"><h2>같이 가는 사람</h2><div class="hs" style="margin:0 -20px;gap:16px">${P.filter(Boolean).map((k) => `<button style="text-align:center;flex:none" ${k === "me" ? "disabled" : a("pp", k)}>${face(k, 58)}<b class="s14" style="display:block;margin-top:6px">${nm(k)}</b>${(k === "me" ? x.mine : PP[k][2] === x.host) ? '<span class="s13 mut b">방장</span>' : ""}</button>`).join("")}${rest > 0 ? `<b class="mut" style="align-self:center;white-space:nowrap">${P.some(Boolean) ? "그리고 " : ""}${rest}명</b>` : ""}</div></div></div><div style="height:100px"></div><div class="fix">${x.cx ? `<button class="btn go" disabled style="opacity:.5">취소된 정모</button>` : on ? `<button class="btn gh" ${a(x.mine ? "jdel" : "join", i)}>${x.mine ? "정모 취소" : "참가 취소"}</button>${x.room ? `<button class="btn" ${a("go", "room", JSON.stringify({ id: x.room }), "full")}>${ic("chat", 20)}톡방</button>` : ""}` : full ? `<button class="btn go" disabled style="opacity:.5">다 찼어요</button>` : `<button class="btn go" ${a("join", i)}>참가</button>`}</div>`;
};
const got = {};
Mn.jm = ((f) => (v, p) => { f?.(v, p); const x = JM[p.i]; if (G.k !== "ok" || !x || got[x.id] === x.go || (!live.meetOn && !MT.joined[p.i])) return; got[x.id] = x.go; members(p.i).then(() => { if (cur().n === "jm" && cur().p.i === p.i) redo(); }); })(Mn.jm);
const after = async () => { await meets(); await rooms(); G.at = Date.now(); redo(); };
/** 그날 러닝이 있으면 먼저 묻는다(묻는 창은 시안의 것): sw 정모로 바꾸기 · both 둘 다 · mv 훈련을 다른 날로. 계획은 참가가 된 뒤에만 고친다. */
const askJ = A.join;
const swap = (i, q) => {
  const L = jrn(i), mz = q === "mv" && jmvk(i), U = [];
  if (!L.length || q === "both" || (q === "mv" && !mz)) return { U, say: "" };
  const m = mz && mvto(mz[0].u, mz[1]);
  if (m) U.push(m);
  for (const x of L) if (!mz || x !== mz[0]) U.push(mvout(x.u));
  Plan.save();
  return { U, say: m ? m.say : "", n: L[0].n };
};
A.join = (i, q) => {
  i = +i;
  if (!can()) return;
  const x = JM[i];
  if (!MT.joined[i]) {
    const how = ["sw", "both", "mv"].includes(q) ? q : "";
    if (!how && jrn(i).length) return askJ(i);
    if ($(".sh")) closeSheet();
    return single("join", async () => {
      const r = await L.join(x.id);
      if (!r.ok) return bad(r, () => A.join(i, how));
      MT.joined[i] = true;
      delete got[x.id];
      const s = swap(i, how);
      await after();
      const undo = () => single("join", async () => {
        const r2 = await L.leave(x.id);
        if (!r2.ok) return bad(r2);
        MT.joined[i] = false;
        x.mem = x.mem.filter((k) => k !== "me");
        delete got[x.id];
        for (const u of s.U.reverse()) u.undo();
        Plan.save();
        await after();
      });
      ring();
      toast(s.say || hwarn(s.n ? `${s.n} 대신 정모` : "참가 중", x.day), s.U.length && soonMin(x) >= 120 ? undo : null, !s.U.length && x.room ? ["톡방", () => go("room", { id: x.room }, { full: 1 })] : null);
    });
  }
  const late = soonMin(x) < 120;
  if (late && q !== "1") return sheet(`<div class="p"><h2 class="h2">지금 취소할까요</h2><p>출발까지 2시간이 안 남았어요. 취소하면 러닝 온도가 0.3도 내려가고 다시 참가할 수 없어요.</p><button class="btn go" style="margin-top:16px" ${a("join", i, 1)}>참가 취소</button></div>`);
  closeSheet();
  return single("join", async () => {
    const r = await L.leave(x.id);
    if (!r.ok) return bad(r);
    MT.joined[i] = false;
    x.mem = x.mem.filter((k) => k !== "me");
    delete got[x.id];
    await after();
    toast("참가 취소", late ? null : () => A.join(i));
  });
};
A.jdel = (i, q) => {
  const x = JM[i];
  if (q !== "1") return sheet(`<div class="p"><h2 class="h2">정모를 취소할까요</h2><p>${x.go > 1 ? `참가한 ${x.go - 1}명에게 취소됐다고 알려요. ` : ""}되돌릴 수 없어요.</p><button class="btn go" style="margin-top:16px" ${a("jdel", i, 1)}>정모 취소</button></div>`);
  closeSheet();
  return single("jdel", async () => {
    // 취소 뒤에는 톡방이 닫힐 수 있어서 알리는 글을 먼저 올린다.
    const said = x.room && x.go > 1 ? await L.send(x.room, `정모 취소: ${x.d ? md(dadd(T0, x.d)) : "오늘"} ${jt(x.t)}, ${x.p}`) : null;
    const r = await L.cancel(x.id);
    if (!r.ok) { if (said?.ok) await L.send(x.room, "정모는 그대로 해요"); return bad(r); }
    Object.assign(x, { off: 1, cx: 1 });
    const f = Plan.find(uOf(x.id));
    if (f) { Plan.d[f[0]] = Plan.d[f[0]].filter((y) => y !== f[2]); Plan.save(); }
    stack = [{ n: "meet", p: {} }];
    paint("");
    await after();
    toast("정모를 취소했어요");
  });
};
delete A.jed;

/** 정모를 열 수 있는 로봄 장소 [이름, 위도, 경도, 번호]. */
const SP = [];
const spots = () => L?.places().then((P) => { if (!P.length) return; SP.splice(0, SP.length, ...P.map(([n, y, x, id]) => [safe(n), y, x, id])); JP.splice(0, JP.length, ...SP.map((s) => s.slice(0, 3))); }).catch(() => {});

// ── 정모 만들기 ── 거리는 하나, 페이스만 조마다.
A.mkjm = (pl) => {
  if (!can()) return;
  closeSheet();
  if (G.why) return toast(G.why);
  const n = typeof pl === "string" ? pl : "";
  BX.raw["mkjm@"](pl);
  // 모일 곳을 아직 안 골랐으면 늘 지금 아는 자리에서: 내 자리를 알면 거기서, 모르면 동네 가운데에서(전에 열어 본 자리에 안 남게)
  NJ.at = n ? openAt(NJ.at, HERE, S.gps8 ? PLC.mid : null) : (S.gps8 ? PLC.mid : HERE).slice(0, 2);
  if (!n) NJ.p = "";
  NJ.mx = meetCap(NJ.mx); // 쓰다 만 정모에 남은 옛 정원
  redo();
};
const step = (l, f, ...x) => `<button class="ib" style="width:44px;height:44px;touch-action:manipulation" data-hold aria-label="${l}" ${a(f, ...x)}>${ic(/줄/.test(l) ? "minus" : "plus", 18)}</button>`;
/** 원본의 만들기 화면에서 거리와 페이스 자리만 바꾼다. */
const mkForm = () => {
  const h = BX.raw.mkjm(), s = h.indexOf('<div class="row" style="margin:24px 0 8px"><b class="f1">거리와 페이스</b>'), e = h.indexOf('<div class="row" style="margin-top:14px;background:var(--sf)');
  const card = 'style="background:var(--sf);border-radius:min(20px,var(--r));height:60px;padding:0 8px 0 16px;gap:0;margin-bottom:8px"';
  const mid = `<b style="display:block;margin:24px 0 8px">거리</b><div class="row" ${card}><b class="f1">다 같이</b>${step("거리 줄이기", "njk", 0, -1)}<span style="min-width:92px;text-align:center"><span class="n" id="gk0" style="font-size:28px">${NJ.G[0].km}</span><b> km</b></span>${step("거리 늘리기", "njk", 0, 1)}</div><div class="row" style="margin:20px 0 8px"><b class="f1">1km 페이스</b>${NJ.G.length < 4 ? `<button class="chip" style="height:44px" ${a("njg")}>${ic("plus", 16)}조 더하기</button>` : ""}</div>${NJ.G.map((g, i) => `<div class="row" ${card}><b class="f1" style="color:var(--act)">${NJ.G.length > 1 ? i + 1 + "조" : "다 같이"}</b>${NJ.G.length > 1 ? `<button class="s14 b mut" style="height:44px;padding:0 8px" ${a("njx", i)}>빼기</button>` : ""}${step("페이스 줄이기", "njc", i, -1)}<b id="gc${i}" style="min-width:84px;text-align:center">${pcs(g.pc)}</b>${step("페이스 늘리기", "njc", i, 1)}</div>`).join("")}`;
  const x = s > 0 && e > s ? h.slice(0, s) + mid + h.slice(e) : h;
  return (NJ.p ? x : x.replace('<b class="el" style="display:block"></b>', '<b class="el" style="display:block">모일 곳</b>').replace(">바꾸기</b>", ">고르기</b>")).replace('maxlength="24"', 'maxlength="40"');
};
A.njg = () => { const g = NJ.G.at(-1); NJ.G.push({ km: g.km, pc: Math.max(210, g.pc - 30) }); redo(); };
A.njp = (n) => { NJ.mx = meetCap(NJ.mx + +n); const e = $("#gmx"); if (e) e.textContent = NJ.mx + "명"; };
// 모이는 곳은 로봄 장소 목록에서만(live.pinAnywhere 가 꺼져 있는 동안). 지도에서 고른 자리가 목록의 장소가 아니면 가까운 곳을 보여 주고 고르게 한다.
const setSpot = (s) => { NJ.p = s[0]; NJ.at = [s[1], s[2]]; };
const askSpot = () => {
  const N = nearSpots(SP, NJ.at);
  if (!N.length) { spots(); return toast("모일 곳을 불러오고 있어요. 잠시 뒤 다시 눌러 주세요"); }
  sheet(`<div class="p"><h2 class="h2">가까운 모일 곳</h2>${N.map((s) => `<button class="li" style="min-height:56px" ${a("njs", s[3])}><b class="f1 el" style="min-width:0;text-align:left">${s[0]}</b><span class="s14 mut nw">${s[4] < 1 ? Math.max(10, Math.round(s[4] * 100) * 10) + "m" : s[4].toFixed(1) + "km"}</span></button>`).join("")}</div>`);
};
A.njs = (id) => {
  const s = SP.find((z) => z[3] === id), c = cur();
  if (!s) return;
  closeSheet();
  setSpot(s);
  if (c.n === "pinm") { c.ok = 1; back(); } else redo();
};
A.njgo = () => {
  if (NJ.p && T9?.save()) return;
  if (!NJ.p) return wide() ? toast("지도에서 모일 곳을 골라 주세요") : A.njm();
  const spot = live.pinAnywhere ? null : spotAt(SP, NJ.at, NJ.p);
  if (!live.pinAnywhere && spot?.[0] !== NJ.p) return askSpot();
  const g = NJ.G[0], P = [...new Set(NJ.G.map((x) => x.pc))].sort((p, q) => p - q), p = spot ? NJ.p : NJ.p.replace(/ 근처$/, "");
  return single("make", async () => {
    if (!spot) await soon_(NR.ready(NJ.at));
    const o = spot ? null : NR.out(NJ.at); // 집과 숙소 안이면 가까운 바깥. 화면의 핀은 그대로
    const r = await L.create({ ...(spot ? { placeId: spot[3] } : { pin: { lat: o[0], lon: o[1], label: NJ.p.slice(0, 40) } }), hint: NJ.sp.trim() || null, regionCode: null, startsAt: `${iso(dadd(T0, NJ.d))}T${NJ.t}:00+09:00`, title: (NJ.n.trim() || `${p} ${g.km}km`).slice(0, 40), distanceM: Math.round(g.km * 1000), paceGroups: P.map((s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`), capacity: meetCap(NJ.mx), minMembers: MEET_MIN, withRoom: true });
    if (!r.ok) return bad(r, A.njgo);
    await meets();
    await rooms();
    const i = MI.get(r.data.id);
    tab = "meet";
    MT.t = "jm";
    MT.d = -1;
    stack = [{ n: "meet", p: {} }, ...(i == null ? [] : [{ n: "jm", p: { i } }])];
    paint("up");
    toast(r.data.room ? "정모와 톡방을 만들었어요" : "정모를 만들었어요");
  });
};
/** 핀이 가리키는 곳의 이름과 저장할 자리. 자료는 핀이 있는 조각 하나만 받는다(ui-src/meet-near.js). */
const NR = nearNames((k) => fetch(new URL(`../geo/near/${k}.json`, document.baseURI)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }));
const nameOf = (la, lo) => { const q = NR.name([la, lo]), o = q?.sure ? "" : window.MP10?.nmAt?.(la, lo, JP); return q?.sure || (o && !vague(o) ? o : q?.near || rightDong(o, AR.name([la, lo]))); };
/** 핀이 가리키는 곳의 시와 구, 동(530). 우리 자료의 경계로 찾고 밖에 묻지 않는다. 아직 모르면 빈 글. */
const AR = areaFinder((p) => fetch(new URL(`../geo/${p}`, document.baseURI)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }));
/** 만나는 곳 지도: 크기를 알면 바로 그리고, 모르면 정해진 뒤에 한 번만 그린다(534). */
let RZ = 0;
window.RBZ = (at, draw) => {
  const z = NR.zoom(at);
  if (z !== null) return draw(z);
  const id = `rbz${++RZ}`;
  NR.zoomed(at).then((k) => { const e = document.getElementById(id); if (e) e.outerHTML = draw(k); });
  return `<i id="${id}"></i>`;
};
Object.assign(window.RBZ, { zoom: NR.zoom, zoomed: NR.zoomed });
const addrOf = (at) => AR.name(at) || "";
const soon_ = (p) => Promise.race([p, new Promise((done) => setTimeout(done, 3000))]);
/** 정모 자리를 고르는 지도(톡의 「장소 보내기」도 같은 화면을 쓴다). */
const meetPin = () => NEW9 && !wide() && !T9?.place();
/** 지도의 「내 위치로」: 새로 잰 다음 그 자리로. 재는 사이 화면이 다시 그려지면 새로 그린 지도의 것을 부른다. */
let toMe = null;
const seekMe = () => { toMe = A.pmh; A.pmh = () => REAL.findFor(() => toMe()); };
const pinPage = () => (meetPin() ? BX.raw.pinm().replace('class="ac-nm"', `class="ac-nm${live.pinAnywhere ? "" : " q8f"}"`).replace("</label>", '</label><p id="q8u" class="q8u"></p>').replace(">이 장소로 설정<", ">여기서 모이기<") : BX.raw.pinm());
R.pinm = () => (G.k === "ok" ? pinPage().replace("역, 공원, 코스 이름", "공원, 코스 이름").replace(/(id="pmn">)(<)/, "$1지도를 밀어 고르기$2") : top_("") + gate());
R.mkjm = () => (G.k === "ok" ? mkForm() : top_("새 정모") + gate());
Mn.mkjm = (...q) => G.k === "ok" && BX.raw["Mn.mkjm"](...q);
Mn.pinm = (...q) => { if (G.k !== "ok") return; const r = BX.raw["Mn.pinm"](...q), n = $("#pmn"); if (n && "value" in n) n.placeholder = "장소 이름"; if (meetPin() && Q9) Q9.stick(); else seekMe(); return r; };
// 원본의 지도 화면은 「정했다」는 표시(ok)가 없으면 나갈 때 고른 자리를 되돌린다. 우리 것이 먼저 표시한 뒤 나간다.
A.pmok = () => {
  const c = cur(), was = c.ok;
  c.ok = 1;
  if (T9?.pin()) { if (cur() === c) c.ok = was; return; }
  if (live.pinAnywhere) { if (!NJ.p.trim()) NJ.p = (!wide() && nameOf(NJ.at[0], NJ.at[1])) || "지도에서 고른 곳"; NJ.at = NR.out(NJ.at); }
  else {
    const g = meetPin() && Q9?.goal();
    if (g && !onSpot(g)) { c.ok = was; return Q9.hop(g); }
    const s = g || spotAt(SP, NJ.at, NJ.p);
    if (!s) { c.ok = was; return askSpot(); }
    setSpot(s);
  }
  back();
};

// ── 톡방 ──
R.room = ({ id }) => {
  const x = RI.get(id);
  if (G.k !== "ok") return top_("톡방") + gate();
  if (!x) return top_("톡방") + box(`<b>들어간 톡방이 아니에요</b><br>${more_(a("mtalk"))}>톡방 보기</button>`);
  x.u = 0;
  badge();
  const j = JM.findIndex((z) => z.room === id && !z.off), q = JM[j], cut = CUT.has(id);
  return `<div style="position:absolute;inset:0;display:flex;flex-direction:column;background:${S.th === "black" ? "#111316" : "color-mix(in srgb,var(--rn) 9%,var(--bg))"}"><div style="background:var(--bg);padding-top:var(--tp)">${top_(`${x.n} <span class="mut" style="font-weight:500">${x.c}</span>`, `<button class="ib" aria-label="더 보기" ${a("rmore")}>${ic("more", 24)}</button>`)}${cut ? `<b class="p" style="display:block;padding-bottom:12px;color:var(--act)">취소됨</b>` : q ? `<button class="row" style="width:100%;padding:8px 20px 12px;text-align:left" ${a("go", "jm", JSON.stringify({ i: j }))}><span style="width:44px;height:44px;border-radius:14px;background:url(${cph(q.p)}) center/cover;flex:none"></span><span class="f1" style="min-width:0"><b class="el" style="display:block">${dayN(q)} ${jt(q.t)}</b><span class="s14 mut el" style="display:block">${q.p}, ${kmT(q)}</span></span><span class="tag ok">${q.go}명</span></button>` : ""}</div><div id="ms" style="flex:1;overflow-y:auto;padding:16px 14px;scrollbar-width:none">${lines(id)}</div><div class="row" style="background:var(--bg);padding:8px 10px max(12px,env(safe-area-inset-bottom));gap:6px"><input id="mi" aria-label="메시지" placeholder="메시지" maxlength="500" autocomplete="off" style="flex:1;min-width:0;height:44px;border-radius:22px;background:var(--sf);padding:0 16px"><button class="ib" aria-label="보내기" style="background:#ffe14d;color:#1c1a10" ${a("snd", id)}>${ic("send", 22)}</button></div></div>`;
};
A.mtalk = () => { MT.t = "talk"; tab = "meet"; stack = [{ n: "meet", p: {} }]; paint(""); };
/** 그린 뒤: 쓰던 글 되살리기, 위로 밀면 지난 글, 보내기 열쇠. */
const mount = (id, ms, mi) => {
  if (!ms || !RI.has(id)) return;
  ms.scrollTop = 1e6;
  tips(ms, id);
  ms.onscroll = async () => {
    const o = OPEN.get(id);
    if (ms.scrollTop > 60 || !o?.more || o.busy) return;
    o.busy = 1;
    const h = ms.scrollHeight, r = await L.older(id, o.list);
    o.busy = 0;
    if (!r.ok) return;
    o.list = r.data.list;
    o.more = r.data.more;
    fill(id);
    ms.innerHTML = NEW9 ? lines9(id) : lines(id);
    tips(ms, id);
    ms.scrollTop = ms.scrollHeight - h;
  };
  if (mi) {
    mi.value = DRF[id] || "";
    mi.addEventListener("input", () => { DRF[id] = mi.value; });
    if (!wide()) mi.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) A.snd(id); };
    else mi.dispatchEvent(new Event("input"));
  }
  enter(id);
};
Mn.room = (v, { id }) => { if (!wide()) mount(id, $("#ms"), $("#mi")); };
const send = (id, e) => {
  const o = OPEN.get(id), t = e.value.trim();
  if (!t) return e.focus();
  if (!o) return;
  const w = ["me", t, "보내는 중"];
  o.wait.push(w);
  e.value = "";
  DRF[id] = "";
  e.dispatchEvent(new Event("input", { bubbles: true })); // 쓰던 글 저장도 비워지게
  e.focus();
  fill(id);
  draw(id, 1);
  const no = (r) => {
    o.wait = o.wait.filter((z) => z !== w);
    fill(id);
    draw(id);
    if (!e.value && e.isConnected) { e.value = DRF[id] = t; e.dispatchEvent(new Event("input")); }
    bad(r, () => e.isConnected && send(id, e));
  };
  (T9 ? T9.send(id, t) : L.send(id, t)).then((r) => {
    if (!r.ok) return no(r);
    o.wait = o.wait.filter((z) => z !== w);
    const had = o.list.find((m) => m.id === r.data.id);
    if (had) had.text = r.data.text;
    else o.list.push({ id: r.data.id, from: L.me.id, text: r.data.text, sticker: null, time: clock(), at: new Date().toISOString() });
    fill(id);
    draw(id, 1);
    T9?.more(id);
    const x = RI.get(id);
    if (x) { x.l = r.data.text; x.t = clock(); x.at9 = Date.now(); line(x); }
    if (r.data.warning) toast(safe(r.data.warning));
    else if (r.data.masked) toast("연락처는 가려서 보냈어요");
  }, () => no({ code: "", text: "보내지 못했어요. 인터넷 연결을 봐 주세요" }));
};
const clock = () => { const d = new Date(Date.now() + 324e5), h = d.getUTCHours(); return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
A.snd = (id) => send(id, $("#mi"));
const msgOf = (id, mid) => OPEN.get(id)?.list.find((m) => m.id === mid);
A.msg = (id, mid) => {
  const m = msgOf(id, mid);
  if (!m || m.hid || wide()) return;
  const k = who(m.from), li = (f, i, n) => `<button class="li" ${f}>${ic(i)}<b class="f1">${n}</b></button>`;
  sheet(`<div class="p">${m.sticker ? "" : li(a("mcpy", id, mid), "list", "복사")}${k === "me" ? "" : li(a("mrep", id, mid), "flag", "신고") + li(a("pp", k), "ppl", nm(k))}${canHide(id) ? li(a("mhide", id, mid), "x", "가리기") : ""}</div>`);
};
A.mcpy = (id, mid) => { closeSheet(); (navigator.clipboard?.writeText(msgOf(id, mid).text) || Promise.reject()).then(() => toast("복사했어요"), () => toast("복사하지 못했어요")); };
/** 신고 까닭 고르기. */
const report = (L_, run) => { RUN_ = run; sheet(`<div class="p"><h2 class="h2">왜 신고하나요</h2>${L_.map((t) => `<button class="li" ${a("mrep2", t)}><b class="f1">${t}</b></button>`).join("")}</div>`); };
A.mrep2 = (t) => { const f = RUN_; closeSheet(); single("rep", async () => { const r = await f(t); if (!r.ok) return bad(r); toast("신고했어요"); }); };
A.mrep = (id, mid) => report(live.REASONS.talk, (t) => L.reportMessage(mid, t));
A.prep = (k) => report(live.REASONS.talk, (t) => L.reportUser(PP[k][2], t));
A.mhide = (id, mid) => {
  closeSheet();
  return single("hide", async () => { const r = await L.hide(mid); if (!r.ok) return bad(r); const m = msgOf(id, mid); if (m) { m.text = "가려진 글"; m.sticker = null; m.hid = 1; } fill(id); draw(id); toast("가렸어요"); });
};
A.pp = (k) => sheet(`<div class="p"><div class="row" style="gap:12px;margin-bottom:10px">${pv(k, 52)}<b class="s20">${nm(k)}</b></div><button class="li" ${a("prep", k)}>${ic("flag")}<b class="f1">신고</b></button><button class="li" ${a("blk", k)}>${ic("x")}<b class="f1">차단</b></button></div>`);
A.blk = (k, q) => {
  if (q !== "1") return sheet(`<div class="p"><h2 class="h2">${nm(k)}님을 차단할까요</h2><p>이 사람의 글이 안 보여요.</p><button class="btn go" style="margin-top:16px" ${a("blk", k, 1)}>차단</button></div>`);
  closeSheet();
  return single("blk", async () => {
    const id = PP[k][2], r = await L.block(id);
    if (!r.ok) return bad(r);
    for (const [rid, o] of OPEN) { o.list = o.list.filter((m) => m.from !== id); fill(rid); }
    for (let i = FD.length - 1; i >= 0; i--) if (FD[i].w === +k) FD.splice(i, 1); else { const x = FD[i], n = x.c.length; x.c = x.c.filter((c) => c[0] !== +k); x.cn = Math.max(0, x.cn - n + x.c.length); }
    for (const x of JM) if (x.host === id) x.off = 1;
    redo();
    S.bkn = { ...S.bkn, [id]: nm(k) }; // 차단한 사이에는 서버가 이름을 안 주므로 목록에 쓸 이름을 이 기기에 남긴다
    save();
    toast(`${nm(k)}님 차단함`, () => A.ubl(id));
    await Promise.all([meets(), rooms(), feed()]);
    redo();
  });
};
/** 차단 풀기(알림의 「실행 취소」, 차단한 사람 목록). 사라졌던 글과 정모는 서버에서 다시 읽는다. */
A.ubl = (id, list) => single("ubl", async () => {
  const r = await L.unblock(id);
  if (!r.ok) return bad(r);
  if (S.bkn) { delete S.bkn[id]; save(); }
  if (list) A.bks();
  await Promise.all([meets(), rooms(), feed(), ...[...OPEN.values()].map((o) => o.get?.())]);
  redo();
  toast("차단을 해제했어요");
});
/** 설정, 내 정보의 「차단한 사람」. */
window.BLK9 = () => live.meetOn && G.k === "ok";
A.bks = () => single("bks", async () => {
  const r = await L.blocks();
  if (!r.ok) return bad(r);
  sheet(`<div class="p"><h2 class="h2">차단한 사람</h2>${r.data.map((x) => `<div class="li" style="min-height:60px"><b class="f1 el">${esc(S.bkn?.[x.id] || "회원")}</b><button class="btn sm gh" style="width:auto" ${a("ubl", x.id, 1)}>차단 해제</button></div>`).join("") || '<b class="mut">없음</b>'}</div>`);
});
const RID = () => (wide() ? WIDE.WS.room || TKR[0]?.id : cur().p.id);
A.rmore = () => { const x = RI.get(RID()); if (x) sheet(`<div class="p">${[["bell", x.mute ? "알림 켜기" : "알림 끄기"], ["ppl", "사람 보기"], ["flag", "신고"], ["x", "톡방 나가기"]].map(([i, n]) => `<button class="li" ${a("rm2", n)}>${ic(i)}<b class="f1">${n}</b></button>`).join("")}</div>`); };
const people = (id, f, t) => sheet(`<div class="p"><h2 class="h2">${t}</h2>${(OPEN.get(id)?.people || []).filter((p) => f === "pp" || p.id !== L.me.id).map((p) => { const k = who(p.id, p.name); return `<button class="li" style="min-height:58px" ${k === "me" ? "disabled" : a(f, k)}>${face(k, 40)}<b class="f1">${nm(k)}</b><span class="s14 mut b">${k === "me" ? "나" : p.role === "leader" ? "방장" : p.role === "co_leader" ? "부방장" : ""}</span></button>`; }).join("") || '<b class="mut">없음</b>'}</div>`);
A.rm2 = (n) => {
  const id = RID(), x = RI.get(id);
  if (n === "사람 보기") return people(id, "pp", `함께하는 사람 ${x.c}명`);
  if (n === "신고") return people(id, "prep", "누구를 신고할까요");
  if (n === "톡방 나가기") {
    const j = JM.findIndex((z) => z.room === id && !z.off);
    if (j >= 0 && MT.joined[j]) { closeSheet(); return toast(JM[j].mine ? "내 정모 톡방이에요. 정모를 취소하면 닫혀요" : "정모 참가를 취소하면 톡방에서도 나가요", null, ["정모 보기", () => go("jm", { i: j })]); }
    return sheet(`<div class="p"><h2 class="h2">톡방에서 나갈까요</h2><button class="btn go" style="margin-top:8px" ${a("rout", id)}>나가기</button></div>`);
  }
  closeSheet();
  single("mute", async () => { const r = await L.mute(id, !x.mute); if (!r.ok) return bad(r); x.mute = !x.mute; badge(); toast(x.mute ? "이 톡방 알림을 껐어요" : "이 톡방 알림을 켰어요"); });
};
A.rout = (id) => { closeSheet(); single("out", async () => { const r = await L.exit(id); if (!r.ok) return bad(r); shut(); RI.delete(id); delete MS[id]; await rooms(); if (wide()) { WIDE.WS.room = TKR[0]?.id; WIDE.WS.r2 = null; } A.mtalk(); toast("톡방에서 나왔어요"); }); };
/** 새 톡방: 들어갈 수 있는 방 고르기. */
A.newt = () => {
  if (!can()) return;
  const N = ALL.filter((x) => !x.joined);
  sheet(`<div class="p"><h2 class="h2">새 톡방</h2>${N.map((x) => `<button class="li" style="min-height:64px" ${a("rin", x.id)}><span style="width:44px;height:44px;border-radius:16px;background:var(--sf);display:grid;place-items:center;flex:none;color:var(--ac)">${ic2(x.kind === "dong" ? "map" : x.race ? "medal" : "chat", 24)}</span><span class="f1" style="min-width:0;text-align:left"><b class="el" style="display:block">${safe(x.title)}</b><span class="s14 mut">${x.count}명</span></span><b class="s14" style="color:var(--act)">들어가기</b></button>`).join("") || `<p class="mut b" style="padding:14px 0">지금 들어갈 수 있는 톡방이 없어요</p><button class="btn go" ${a("mkjm")}>정모 만들기</button>`}</div>`);
};
A.rin = (id) => {
  const x = ALL.find((z) => z.id === id);
  rules(safe(x.title), "동의하고 들어가기", () => single("in", async () => {
    const r = await L.enter(x);
    if (!r.ok) return bad(r);
    FAR_T = 0;
    await rooms();
    ring();
    const to = r.data || id;
    if (!RI.has(to)) return redo();
    wide() ? WIDE.X.rm(to) : go("room", { id: to }, { full: 1 });
  }));
};

/** 톡방 찾기 한 곳: 지역(묶음마다 하나), 대회, 크루. 찾는 말이 있으면 전국에서. */
const findRooms = ({ kind = "동네", sd = "", text = "" } = {}) => {
  const q = text.replace(/\s/g, ""), k = { 동네: "dong", 대회: "race", 크루: "crew" }[kind], H = areaOf(RB.place.now()?.key) || areaOf(L?.me.region), D = (r) => (H && r.mid && L.midOf(H.code) ? Math.hypot(r.mid[0] - L.midOf(H.code)[0], (r.mid[1] - L.midOf(H.code)[1]) * 0.8) : 9);
  const X = ALL.filter((r) => (r.kind === k || (k === "dong" && r.kind === "official")) && (q || !sd || r.sd === sd)).map((r) => ({ r, x: k === "dong" ? areaOf(r.region) : null }))
    .filter(({ r, x }) => !q || r.title.replace(/\s/g, "").includes(q) || (x ? areaHas(x, q) : `${r.sd}${r.gu}`.includes(q)));
  if (k === "dong") { const N = new Map(AREAS.map((x, i) => [x, i])); X.sort((a, b) => (b.x === H) - (a.x === H) || (b.r.count - a.r.count) || (sd && !q ? N.get(a.x) - N.get(b.x) : D(a.r) - D(b.r))); }
  return X.map(({ r, x }) => ({ id: r.id, name: x ? x.name : safe(r.title), sub: x ? [q || !sd ? x.sd : "", x.sub].filter(Boolean).join(", ") : [r.day ? `${+r.day.slice(5, 7)}월 ${+r.day.slice(8)}일` : "", `${r.sd} ${r.gu}`.trim() || "전국"].filter(Boolean).join(", "), n: r.count, joined: r.joined, home: !!x && x === H }));
};
/** 새 톡방: 이름과 지역. 만들면 그 방의 번호를 준다. */
const makeRoom = (name, code) => new Promise((done) => {
  const t = name.trim();
  if (t.length < 2 || t.length > 30) { toast("톡방 이름은 2자에서 30자"); return done(""); }
  rules(safe(t), "동의하고 만들기", () => single("mk", async () => {
    const r = await L.makeRoom(t, code || null);
    if (!r.ok) { bad(r); return done(""); }
    FAR_T = 0;
    await rooms();
    done(r.data.id);
  }));
});

// ── 피드 ──
const heart = (x, i) => `<div class="row" style="padding:4px 10px;gap:0"><button class="row" style="height:48px;padding:0 10px;gap:6px;${x.lkd ? "color:var(--act)" : ""}" aria-label="응원" aria-pressed="${!!x.lkd}" ${a("lk", i)}>${ic("heart", 26, x.lkd)}<b>${x.n0}</b></button><button class="row" style="height:48px;padding:0 10px;gap:6px" aria-label="댓글" ${a("cm", i)}>${ic("chat", 26)}<b>${x.cn}</b></button></div>`;
fpost = (x, i) => {
  const run = x.kd === "run", sub = [x.kd === "ask" ? "물어봐요" : /^(러닝일상|질문)$/.test(x.tp || "러닝일상") ? "" : safe(x.tp), x.ag].filter(Boolean).join(", ");
  return `<article style="margin-bottom:26px"><div class="row p" style="height:60px;gap:10px">${face(x.w, 40)}<span class="f1"><b>${nm(x.w)}</b><br><span class="s13 mut">${sub}</span></span><button class="ib" style="margin-right:-10px" aria-label="더 보기" ${a("fmore", i)}>${ic("more", 24)}</button></div>${run ? `<div style="margin:0 20px;padding:24px 22px;border-radius:min(24px,var(--r));background:#1b1240;color:#fff"><span class="nw"><span class="n" style="font-size:72px">${x.km}</span><b> km</b></span>${x.t ? `<br><span class="n" style="font-size:28px">${x.t}</span>` : ""}</div><p class="p" style="margin-top:12px;overflow-wrap:anywhere;white-space:pre-wrap">${esc(x.x)}</p>` : `<div style="margin:0 20px;padding:22px 20px;border-radius:min(24px,var(--r));background:${x.kd === "ask" ? "var(--rnb)" : "var(--sf)"}"><p style="font-size:21px;font-weight:700;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap">${esc(x.x)}</p></div>`}${heart(x, i)}</article>`;
};
fdB = () => (G.fErr ? off0(G.fErr) ? net0(a("mload")) : box(`<b>${safe(G.fErr)}</b><br>${more_(a("mload"))}>다시</button>`) : FD.map(fpost).join("") + (FD.length ? (G.next ? `<div class="p"><button class="btn" style="width:100%;background:var(--sf);color:var(--ink)" ${a("fnext")}>더 보기</button></div>` : "") : box(`<b class="s20">아직 글이 없어요</b><br>${more_(a("post", "txt"))}>첫 글 쓰기</button>`)));
A.fnext = () => single("next", async () => { await feed(1); redo(); });
A.lk = (i) => {
  const x = FD[i], on = !x.lkd;
  x.lkd = on;
  x.n0 += on ? 1 : -1;
  redo();
  single("lk" + x.id, async () => {
    const r = await L.cheer(x.id, on);
    if (r.ok) { x.lkd = r.data.cheered; x.n0 = r.data.cheerCount; } else { x.lkd = !on; x.n0 += on ? -1 : 1; bad(r); }
    redo();
  });
};
/** 댓글의 글 번호. */
const cid = (c) => (NEW9 ? c.id : c[2]);
const crow = (i, c, [w, t] = c, id = cid(c)) => `<div class="row" style="padding:9px 0;align-items:flex-start;gap:10px">${face(w, 36)}<span class="f1" style="min-width:0;overflow-wrap:anywhere"><b class="s14">${nm(w)}</b><br>${esc(t)}</span><button class="ib" style="width:40px;height:40px" aria-label="더 보기" ${a("cmore", i, id)}>${ic("more", 20)}</button></div>`;
A.cm = (i) => {
  const x = FD[i], h = () => `<div class="p" style="min-height:380px;padding-bottom:70px"><h2 class="h2">댓글</h2>${x.c.map((c) => crow(i, c)).join("") || `<b class="mut">${x.got || !x.cn ? "첫 댓글을 남겨 보세요" : "불러오는 중"}</b>`}</div><div class="row" style="position:sticky;bottom:-22px;background:var(--bg);padding:10px 16px 14px;gap:8px"><input id="ci" aria-label="댓글 쓰기" placeholder="댓글" maxlength="200" style="flex:1;min-width:0;height:48px;border-radius:24px;background:var(--sf);padding:0 18px"><button class="ib" style="background:var(--btn);color:var(--onbtn)" aria-label="올리기" ${a("cs2", i)}>${ic("send")}</button></div>`;
  sheet(h());
  comments(i).then(() => {
    const e = $("#ci");
    if (!e) return;
    const v = e.value, f = document.activeElement === e;
    sheet(h());
    $(".sh").style.animation = $(".dim").style.animation = "none";
    $("#ci").value = v;
    if (f) $("#ci").focus();
  }).catch((e) => toast(BX.net(e)));
};
const say = (i, e, then) => {
  const t = e.value.trim(), x = FD[i];
  if (!t) return e.focus();
  single("say", async () => {
    const r = await L.comment(x.id, t);
    if (!r.ok) return bad(r, () => single("say", async () => { const q = await L.comment(x.id, t); if (!q.ok) return bad(q); await comments(i); redo(); }));
    e.value = "";
    if (r.data.warning) toast(safe(r.data.warning));
    await comments(i);
    then();
  });
};
A.cs2 = (i) => say(i, $("#ci"), () => { redo(); A.cm(i); $(".sh").style.animation = "none"; $(".sh").scrollTop = 1e6; });
A.cmore = (i, id) => {
  const c = FD[i].c.find((z) => cid(z) === id), li = (f, k, n) => `<button class="li" ${f}>${ic(k)}<b class="f1">${n}</b></button>`;
  sheet(`<div class="p">${c[0] === "me" ? li(a("cdel", i, id), "trash", "지우기") : li(a("crep", i, id), "flag", "신고") + li(a("blk", c[0]), "x", "차단")}</div>`);
};
A.cdel = (i, id) => { closeSheet(); single("cdel", async () => { const r = await L.removeComment(id); if (!r.ok) return bad(r); await comments(i); redo(); toast("지웠어요"); }); };
A.crep = (i, id) => report(live.REASONS.feed, (t) => L.reportFeed("COMMENT", id, live.feedReason(t)));
A.fmore = (i) => sheet(`<div class="p">${(FD[i].w === "me" ? [["trash", "지우기"]] : [["x", "이 글 안 보기"], ["flag", "신고"], ["ppl", "차단"]]).map(([k, n]) => `<button class="li" ${a("fm2", i, n)}>${ic(k)}<b class="f1">${n}</b></button>`).join("")}</div>`);
const fhide = (x) => { S.fh = [...(S.fh || []), x.id].slice(-300); save(); const i = FD.indexOf(x); if (i >= 0) FD.splice(i, 1); redo(); };
A.fm2 = (i, n) => {
  const x = FD[i];
  if (n === "차단") return A.blk(x.w);
  if (n === "신고") return report(live.REASONS.feed, async (t) => { const r = await L.reportFeed("POST", x.id, live.feedReason(t)); if (r.ok) fhide(x); return r; });
  if (n === "지우기") return sheet(`<div class="p"><h2 class="h2">글을 지울까요</h2><p>되돌릴 수 없어요.</p><button class="btn go" style="margin-top:16px" ${a("fdel", x.id)}>지우기</button></div>`);
  closeSheet();
  fhide(x);
  toast("숨겼어요", () => { S.fh = S.fh.filter((z) => z !== x.id); save(); FD.splice(Math.min(i, FD.length), 0, x); });
};
A.fdel = (id) => { closeSheet(); single("fdel", async () => { const r = await L.removePost(id); if (!r.ok) return bad(r); const i = FD.findIndex((x) => x.id === id); if (i >= 0) FD.splice(i, 1); redo(); toast("지웠어요"); }); };
PK.splice(0, PK.length, ["txt", "글", "쓰고 싶은 말", "pen"], ["run", "달린 기록", "내 기록에서 골라요", "shoe"], ["ask", "물어보기", "러너들에게 질문", "chat"]);
const kinds = () => PK.filter(([k]) => k !== "run" || RC.some((x) => x[2] > 0));
A.postk = () => { if (can()) sheet(`<div class="p"><h2 class="h2">무엇을 올릴까요</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${kinds().map(([k, n, t, i]) => `<button class="col" style="background:var(--sf);border-radius:min(22px,var(--r));padding:16px;height:128px;justify-content:space-between;align-items:flex-start;text-align:left" ${a("post", k)}>${ic2(i, 38)}<span><b style="display:block;font-size:17px">${n}</b><span class="s14 mut">${t}</span></span></button>`).join("")}</div></div>`); };
A.post = (k) => {
  if (!can()) return;
  if (G.noFeed) return toast("지금은 피드를 쓸 수 없어요");
  closeSheet();
  Object.assign(PO, { k: k || "txt", r: Math.max(0, RC.findIndex((x) => x[2] > 0)), t: "" });
  go("post", {}, { full: 1, up: 1 });
};
A.torec = () => {
  const c = cur(), i = c.n === "recd" ? c.p.i : (rlog(), 0);
  MT.t = "feed";
  tabgo("meet", "meet", { t: "feed" });
  const go_ = () => { if (!can()) return; A.post("run"); PO.r = i; redo(); };
  G.k === "ok" ? go_() : load().then(go_);
};
R.post = () => {
  if (G.k !== "ok") return top_("올리기") + gate();
  const k = PO.k, q = PK.find((x) => x[0] === k), m = RC[PO.r], big = k !== "run";
  return `<div class="top sub"><button class="ib" aria-label="뒤로" ${a("back")}>${ic("back", 24)}</button><b class="f1">${q[1]}</b><button class="btn sm go" style="margin-right:8px" ${a("pogo")}>올리기</button></div>${big || !m ? "" : `<div style="margin:0 20px;padding:24px 22px;border-radius:min(24px,var(--r));background:#1b1240;color:#fff"><span class="n" style="font-size:84px">${m[2]}</span><b> km</b><br><span class="n" style="font-size:28px">${m[3]}</span></div><div class="hs" style="margin-top:14px">${RC.map((x, i) => (x[2] > 0 && i < 20 ? `<button class="chip ${PO.r === i ? "on" : ""}" style="height:46px" aria-pressed="${PO.r === i}" ${a("por", i)}>${rcd(x)} ${x[2]}km</button>` : "")).join("")}</div>`}<div class="p" style="margin-top:14px"><textarea id="pot" maxlength="300" aria-label="쓸 말" placeholder="${{ txt: "무슨 생각을 하고 있어요?", ask: "무엇이 궁금해요?" }[k] || "한마디"}" rows="${big ? 9 : 3}" style="width:100%;border-radius:min(20px,var(--r));background:var(--sf);padding:16px 18px;resize:none;display:block;${big ? "font-size:20px;line-height:1.55" : ""}">${esc(PO.t || "")}</textarea></div>`;
};
Mn.post = (...q) => G.k === "ok" && BX.raw["Mn.post"](...q);
A.pogo = () => {
  const k = PO.k, t = (PO.t || "").trim(), m = k === "run" ? RC[PO.r] : null;
  if (!t) { toast("쓸 말을 적어 주세요"); return $("#pot").focus(); }
  single("post", async () => {
    // 피드에는 거리와 시간만. 달린 길과 1km 기록은 보내지 않는다.
    const r = await L.post({ text: t, topic: k === "ask" ? "질문" : "러닝일상", ...(m ? { km: m[2], sec: m.r?.sec ?? m[5]?.r?.sec } : {}) });
    if (!r.ok) return bad(r, A.pogo);
    await feed();
    tab = "meet";
    MT.t = "feed";
    stack = [{ n: "meet", p: {} }];
    paint("up");
    toast(r.data.warning ? safe(r.data.warning) : "피드에 올렸어요");
  });
};
for (const k of ["story", "emo", "emk", "ems", "rph", "rps2", "rplus", "rpk", "newv", "newv2", "vt", "nts", "ntp", "ntgo", "rrep", "fm3", "poc", "poi", "pop", "pop2"]) delete A[k];

// ── 휴대폰: 새 화면에 잇기 ── 그리는 것은 화면 원본(BX.raw), 자료 꼴은 meet-shape.js, 누르는 일은 위의 서버 일. 서버에 없는 단추는 뺀다.
let JX = null, Q9 = null;
const cutBtn = (h, act, ...x) => { const k = a(act, ...x).slice(0, -1); let at; while ((at = h.indexOf(k)) >= 0) { const s = h.lastIndexOf("<button", at), e = h.indexOf("</button>", at) + 9; h = h.slice(0, s) + h.slice(e); } return h; };
const page9 = (t, b) => MO5.pg("one", MO5.hd(t), b);
const room9 = (p) => T9.room(freeKm(BX.raw.room(p)), p.id);
/** 톡방 글만(새 글이 왔을 때). */
const lines9 = (id) => {
  if (!(MS[id] || []).length) return lines(id);
  const t = document.createElement("template");
  t.innerHTML = room9({ id });
  return t.content.querySelector("#ms").innerHTML;
};
if (NEW9) {
  T9 = talk9({ live: () => L, OPEN, fill, draw, single, bad, who, nm, redo, cutBtn, meets: () => meets() });
  MT.nd = 1; // 시안의 「새 글 3」 흉내를 안 한다
  S.fr7 = [];
  if (!["all", "my"].includes(MT.f7)) MT.f7 = "all";
  const { row: li9, ls } = MO5, raw = BX.raw, pins = () => (S.pn7 ||= []);
  REAL.jwc = () => (JX ? jwe(JX) : "");
  ccs = (x) => (x.got ? x.c : Array.from({ length: x.cn || 0 }, () => ["me", "", []]));
  // ── 지도에서 찍고 언제, 얼마나(말씀 478): 로그인 전과 정모가 하나도 없을 때의 첫 화면. 둘째 화면은 R.mkq. ──
  const Q = Q9 = (() => {
    const s = { d: null, t: 420, km: 5, pc: 390, ok: 0 }, T1 = [300, 1350];
    let all = null, pend = null, K = null, was = null, snap = 0;
    const get = () => pend ??= fetch(window.__UI.data.spots).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((L) => { all = L.map(([id, n, y, x]) => [safe(n), y, x, id]); if (tab === "meet" && cur().n === "meet") redo(); }).catch(() => { pend = null; all ||= []; });
    const near = (n = 1, at = NJ.at) => nearSpots(all?.length ? all : SP, at, n), here = () => { const m = !S.gps8 && window.MX9?.me?.(); return m ? MP10.ll(m.x, m.y) : null; };
    const hm = (t) => `${String(t / 60 | 0).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`, late = (d, t) => d === 0 && soonMin({ day: iso(T0), t: hm(t) }) < 60, day = (d) => dadd(T0, d);
    const lo = () => { let t = T1[0]; while (late(s.d, t) && t < T1[1]) t += 30; return t; }; // 오늘은 한 시간 뒤부터
    const days = () => { const o = late(0, T1[1]) ? 1 : 0; return [0, 1, 2, 3, 4, 5, 6].map((d) => d + o); };
    const fix = () => { if (!days().includes(s.d)) s.d = [1, 2, 3, 4, 5, 6].find((d) => [0, 6].includes(day(d).getDay())) ?? 1; s.t = Math.max(lo(), Math.min(T1[1], s.t)); };
    const km_ = (v) => (v < 1 ? Math.max(10, Math.round(v * 100) * 10) + "m" : v.toFixed(1) + "km"), clean = (n) => n.replace(/ \([^)]*\)$/, "").replace(/ 구간$/, "");
    const dn = () => (s.d === 0 ? "오늘" : s.d === 1 ? "내일" : WD[day(s.d).getDay()] + "요일"), wh = () => `${dn()} ${s.t / 60 | 0}시${s.t % 60 ? " 반" : ""}`, pace = () => `${Math.floor(s.pc / 60)}'${String(s.pc % 60).padStart(2, "0")}"`;
    const far = (p, q) => Math.hypot((p[0] - q[0]) * 111.2, (p[1] - q[1]) * 88.3), away = () => { const h = here(), k = h ? far(h, NJ.at) : 9e3; return k < 300 ? `여기서 ${km_(k)}` : ""; };
    /** 이름 아래 한 줄: 주소와 거리. 좁으면 거리를 빼고 주소를 다 보인다. */
    const sub = (u) => {
      const g = goal(), no = g && !onSpot(g), t = no ? PIN_SOON : s.ok ? addrOf(NJ.at) : "가까운 모일 곳이 없어요", k = s.ok && !no ? away() : "";
      if (s.ok && !t && AR.name(NJ.at) === null) AR.ready(NJ.at).then(() => AR.name(NJ.at) !== null && told());
      u.innerHTML = `<span>${esc(t)}</span>${k ? `<b>${k}</b>` : ""}`;
      if (t && k && u.firstChild.scrollWidth > u.firstChild.clientWidth) u.lastChild.remove();
    };
    /** 단추의 글: 모이는 곳은 늘 핀이 있는 그 자리. 1월 5일 전에 로봄 장소가 아니면 핀을 먼저 옮긴다(569). */
    const go_ = () => { const n = goal(); return n && !onSpot(n) ? `${toward(clean(n[0]))} 옮기기` : "여기서 모이기"; };
    const hop = (n) => A.pmg(n[0], n[1], n[2], (z) => z);
    const pm = (k, n, no) => `<span class="q8b">${[[-1, "minus", "줄이기"], [1, "plus", "늘리기"]].map(([v, i, l]) => `<button data-hold aria-label="${n} ${l}" data-m="${k}|${v}" ${no(v) ? "disabled" : ""} ${a("q8", k, v)}>${ic(i, 22)}</button>`).join("")}</span>`;
    const end = { t: (v) => (v < 0 ? s.t <= lo() : s.t >= T1[1]), km: (v) => (v < 0 ? s.km <= 1 : s.km >= 50), pc: (v) => (v < 0 ? s.pc <= 210 : s.pc >= 720) };
    /** 긴 이름은 글자를 줄이고, 그래도 길면 두 줄로. 칸 높이는 그대로다. */
    const fitN = (e) => {
      const st = (k, v) => e.style.setProperty(k, v, "important"), big = e.tagName === "H2", low = big ? 16 : 15;
      for (const k of ["font-size", "line-height", "white-space"]) e.style.removeProperty(k);
      let z = parseFloat(getComputedStyle(e).fontSize);
      while (z > low && e.scrollWidth > e.clientWidth) st("font-size", --z + "px");
      if (big && e.scrollWidth > e.clientWidth) { st("font-size", "19px"); st("line-height", "20px"); st("white-space", "normal"); }
    };
    /** 이름과 거리만 그 자리에서 바꾼다. 핀이 멎을 때마다 부른다. */
    const told = () => {
      s.ok = live.pinAnywhere || goal() ? 1 : 0;
      for (const e of document.querySelectorAll("[data-q8n]")) { e.textContent = clean(NJ.p); fitN(e); }
      const u = $("#q8u"), g = $("#q8g") || (meetPin() && cur().n === "pinm" && $(".mo5p4 .k5go"));
      if (u) sub(u);
      if (g) { g.disabled = !s.ok; if (g.textContent !== go_()) { g.textContent = go_(); fitN(g); } }
    };
    /** 네이버의 건물 이름, 없으면 주소(1월 28일부터, live.naverName). 사람이 고른 자리만 묻고, 내 위치는 묻지 않는다. */
    const who_ = nameAsker({ load: () => RB.naver.load().then(withService) });
    /** 우리 자료에 이름이 없을 때만. 내 위치 그대로(30m 안)면 묻지 않고, 집 안이면 「앞」을 붙인다. 이름 없는 집의 번지는 쓰지 않는다. */
    const ask = (at, put) => { const h = here(); who_.stop(); if (live.naverName && !(h && far(h, at) < 0.03)) who_.ask(at, (x) => { const o = NR.name(at)?.home; if (!o || !/\d( 앞)?$/.test(x)) put(o && !/ 앞$/.test(x) ? `${x} 앞` : x); }); };
    const named = (c, x) => { if (cur() !== c) return; const n = $("#pmn"); snap = 1; if (n) { n.value = x; n.oninput?.(); } snap = 0; NJ.p = x; told(); };
    /** 1월 5일 전에는 로봄 장소에서만 모인다. 지도는 그대로 두고, 가리킨 자리에서 가장 가까운 장소를 단추에 적는다. 아무 곳이나 되면 null. */
    const goal = () => { const n = live.pinAnywhere ? null : near()[0]; return n && n[4] < 20 ? n : null; };
    /** 핀이 가리키는 자리가 바뀌었다. 지도는 사람이 미는 대로만 움직인다: 여기서 옮기지 않는다. */
    const moved = () => {
      if (snap) return;
      const c = cur();
      who_.stop();
      if (!NJ.p || NJ.p === "고른 자리") NJ.p = "지도에서 고른 곳";
      const g = goal();
      if (onSpot(g)) NJ.p = g[0]; // 로봄 장소에 왔으면 그 이름
      else later_(c);
      if (!s.me && c.mv && vague(NJ.p)) ask(NJ.at, (x) => named(c, x));
      told();
    };
    /** 이름 자료는 늦게 온다(역과 코스, 건물 조각). 그사이 핀이 그대로고 사람이 이름을 안 적었으면 다시 적는다. */
    let got = 0;
    const later_ = (c) => {
      if (s.hold && far(s.hold, NJ.at) < 0.003) return; // 정한 자리의 이름은 그대로
      const at = NJ.at, was_ = NJ.p, again = () => { const x = NJ.at === at && NJ.p === was_ && nameOf(at[0], at[1]); if (x && x !== was_) named(c, x); };
      if (!got) M9.courses().then(() => { got = 1; again(); }).catch(() => {});
      if (!NR.name(at)) NR.ready(at).then(again);
      if (AR.name(at) === null) AR.ready(at).then(again);
    };
    /** 새 정모 안의 지도도 첫 지도와 같게: 핀 하나, 놓으면 정해지는 자리, 이름과 거리. */
    const stick = () => {
      const n = $("#pmn"), c = cur(), V = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      if (!n) return;
      c.nm9 = nameOf;
      Object.defineProperty(n, "value", { configurable: true, get: () => V.get.call(n), set: (x) => { V.set.call(n, x); if (document.activeElement !== n) moved(); if (x !== NJ.p) V.set.call(n, NJ.p); } });
      n.addEventListener("input", () => who_.stop());
      n.readOnly = !live.pinAnywhere; // 로봄 장소의 이름은 못 고친다
      mine();
      const first = () => {
        if (cur() !== c || !n.isConnected) return;
        if (!NJ.p) { NJ.p = nameOf(NJ.at[0], NJ.at[1]) || ""; snap = 1; n.value = NJ.p; snap = 0; }
        moved();
        if (n.value !== NJ.p) { snap = 1; n.value = NJ.p; n.oninput?.(); snap = 0; }
      };
      told();
      Promise.all([get(), M9.load(), M9.dongs()]).then(first, first);
    };
    /** 「내 위치로」가 옮긴 것은 네이버에 묻지 않는다. */
    const mine = () => { const go_ = A.pmh; A.pmh = () => { s.me = 1; try { go_(); } finally { s.me = 0; } }; seekMe(); };
    A.q8h = () => A.pmh();
    const key = () => [S.th, S.fs, view().clientWidth, view().clientHeight].join();
    /** 지도 하나를 두 화면이 같이 쓴다. 다시 그려도 떼었다 붙이기만 한다. */
    const map = (v, two) => {
      const box = $("#q8m");
      if (!box) return;
      // 아직 안 고른 핀(처음 놓인 자리 30m 안)은 아는 자리가 바뀌면 따라간다: 다른 지도에서 내 위치를 쟀거나 동네를 바꿨을 때
      const b = (here() || HERE).slice(0, 2), stale = !two && s.b0 && far(b, s.b0) > 0.002 && far(NJ.at, s.b0) < 0.03 && !(PLC.stay > Date.now());
      const own = was && K && K.k === key() && !(stale && S.gps8);
      if (!own && stale) s.set = s.ok = 0;
      if (!two) s.b0 = b;
      if (!own) {
        K = document.createElement("div");
        K.className = "q8k";
        K.k = key();
        K.innerHTML = `<div id="pm" role="application" tabindex="0" aria-label="지도, 밀어서 모일 곳 고르기" style="width:${box.clientWidth}px;height:${Math.max(300, box.clientHeight)}px"><canvas id="pmv"></canvas></div>${/<span id="pmp"[^]*?<\/svg><\/span>/.exec(BX.raw.pinm())[0]}<input id="pmn" hidden><input id="pms" hidden><div class="mo5p2"><div class="k5tt"><input id="pmq" class="mo5i" aria-label="장소 찾기" placeholder="역, 동네, 공원 이름" autocomplete="off"><button class="q8r" aria-label="장소 찾기" ${a("pmf")}>${ic("search", 24)}</button></div><div id="pml"></div></div><button class="q8r me" aria-label="내 위치로" ${a("q8h")}>${ic("locate", 24)}</button>`;
      }
      box.append(K);
      if (!own) {
        if (!s.set) { Object.assign(NJ, { p: "", at: b.slice() }); s.set = 1; }
        const n = $("#pmn", K) || K.querySelector("#pmn");
        let val = NJ.p;
        Object.defineProperty(n, "value", { get: () => val, set: (x) => { val = x; moved(); } });
        cur().nm9 = nameOf;
        BX.raw["Mn.pinm"](v);
        mine();
        K.cy = parseFloat(K.querySelector("#pmp").style.top) || box.clientHeight / 2;
        const c = cur(), name = () => { if (cur() === c && (!NJ.p || vague(NJ.p))) { NJ.p = nameOf(NJ.at[0], NJ.at[1]) || NJ.p; moved(); } };
        name();
        Promise.all([M9.load(), M9.dongs()]).then(name, () => {});
        K.two = false;
      }
      // 둘째 화면의 작은 지도는 정해진 곳을 보여 주고, 돌아오면 밀어 둔 자리 그대로.
      if (K.two !== !!two && s.ok) { K.two = !!two; const q = (!two && s.free) || { p: NJ.p, at: NJ.at.slice() }; if (!two) s.free = null; A.pmg(q.p, q.at[0], q.at[1], (z) => { const was_ = s.z; s.z = two ? z : 0; return two ? Math.max(z, 15.6) : was_ || z; }); }
      const y = Math.round(two ? box.clientHeight / 2 - 2 : box.clientHeight / 2 + 14);
      box.style.setProperty("--py", y + "px");
      K.querySelector("#pm").style.setProperty("top", y - K.cy + "px", "important");
      K.classList.toggle("two", !!two);
      K.querySelector("#pm").tabIndex = two ? -1 : 0;
      told();
    };
    const fit = () => { const e = $("#q8w"); if (!e) return; e.style.removeProperty("font-size"); for (let z = parseFloat(getComputedStyle(e).fontSize); z > 24 && e.scrollWidth > e.clientWidth; z -= 1) e.style.setProperty("font-size", z + "px", "important"); };
    const sync = () => {
      const T = { t: wh(), km: `${s.km}<small>km</small>`, pc: pace() };
      for (const e of view().querySelectorAll("[data-q8v]")) if (e.innerHTML !== T[e.dataset.q8v]) e.innerHTML = T[e.dataset.q8v];
      for (const e of view().querySelectorAll("[data-m]")) { const [k, v] = e.dataset.m.split("|"); e.disabled = end[k](+v); }
      for (const e of view().querySelectorAll("[data-q8d]")) { const on = +e.dataset.q8d === s.d; e.classList.toggle("on", on); e.setAttribute("aria-pressed", on); }
      fit();
    };
    A.q8 = (k, v) => { if (k === "d") s.d = +v; else if (!end[k](+v)) s[k] += v * { t: 30, km: 1, pc: 10 }[k]; fix(); sync(); };
    A.q8n = () => {
      if (!s.ok) return;
      const n = goal();
      if (n && !onSpot(n)) return hop(n);
      s.free = { p: NJ.p, at: NJ.at.slice() };
      if (n) setSpot(n); else s.hold = NJ.at = NR.out(NJ.at); // 집과 숙소 안이면 저장될 바로 앞을 지금 보여 준다
      fix(); go("mkq", {}, { full: 1, up: 1 });
    };
    const ready = async () => { await get(); if (!SP.length) await spots(); };
    A.q8go = () => {
      fix();
      const t = hm(s.t), n = near()[0];
      if (G.k !== "ok") {
        const id = live.pinAnywhere ? `p${Math.round(NJ.at[0] * 1e5)}_${Math.round(NJ.at[1] * 1e5)}` : n?.[3] || ""; // 아무 곳이나 되면 자리(약 1m: 동 번호가 안 바뀌게), 아니면 장소 번호
        REAL.nw = [id, iso(day(s.d)), ...t.split(":"), String(s.km), String(s.pc)];
        if (id) try { history.replaceState({ r: 1 }, "", `#new=${id}.${iso(day(s.d))}.${t.replace(":", "")}.${s.km}.${s.pc}`); } catch { /* 주소만 그대로 */ }
        return BX.goLogin();
      }
      if (G.why) return toast(G.why);
      single("q8", async () => {
        await ready();
        const m = live.pinAnywhere ? null : spotAt(SP, NJ.at, NJ.p);
        Object.assign(NJ, { sp: "", d: s.d, t, G: [{ km: s.km, pc: s.pc }], gi: 0, mx: meetCap(10), n: "", ed: null }, m ? { p: m[0], at: [m[1], m[2]] } : {});
        MT.wk5 = null;
        if (m || live.pinAnywhere) A.njgo(); else askSpot();
      });
    };
    /** 로그인하고 돌아온 사람: 고른 그대로 둘째 화면을 연다. 지난 날이나 이상한 값은 고칠 수 있는 값으로. */
    const back_ = async () => {
      const w = REAL.nw;
      if (!w || !["ok", "guest"].includes(G.k)) return;
      REAL.nw = null;
      await get();
      const d = Math.round((pd(w[1]) - T0) / 864e5), t = +w[2] * 60 + +w[3], pin = /^p(3[3-8]\d{5})_(1[23]\d{6})$/.exec(w[0]);
      if (pin && live.pinAnywhere) await soon_(Promise.all([M9.load(), M9.dongs(), NR.ready([pin[1] / 1e5, pin[2] / 1e5])]).catch(() => {}));
      const own = pin && live.pinAnywhere && [pin[1] / 1e5, pin[2] / 1e5], z = own ? [nameOf(own[0], own[1]) || "지도에서 고른 곳", ...own] : (all || []).find((q) => q[3] === w[0]);
      Object.assign(s, { d: d >= 0 && d < 8 ? d : null, t: t >= T1[0] && t <= T1[1] && t % 30 === 0 ? t : 420, km: Math.max(1, Math.min(50, +w[4] || 5)), pc: Math.max(210, Math.min(720, Math.round(+w[5] / 10) * 10 || 390)) });
      if (z) { Object.assign(NJ, { p: z[0], at: [z[1], z[2]] }); s.set = s.ok = 1; K = null; }
      fix();
      if (tab !== "meet" || cur().n !== "meet") return;
      if (z && !G.why) { go("mkq", {}, { full: 1, up: 1 }); if (own) later_(cur()); } else redo();
    };
    REAL.deep = ((f) => () => { f(); back_(); })(REAL.deep);
    const note = () => { was = !!K?.isConnected; };
    R.mkq = () => {
      note();
      fix();
      return MO5.pg("one g8 g82", MO5.hd("새 정모"), `<div class="q8m" id="q8m"><button class="q8t" aria-label="지도에서 다시 고르기" ${a("back")}><b data-q8n>${clean(NJ.p)}</b></button></div><div class="q8p"><div class="q8a"><b id="q8w" data-q8v="t">${wh()}</b>${pm("t", "시각", end.t)}</div><div class="q8d" role="group" aria-label="날짜">${days().map((d) => `<button data-q8d="${d}" class="${d === s.d ? "on" : ""}" aria-pressed="${d === s.d}" ${a("q8", "d", d)}>${WD[day(d).getDay()]}<b>${day(d).getDate()}</b></button>`).join("")}</div><div class="q8l"><span>거리</span><b data-q8v="km">${s.km}<small>km</small></b>${pm("km", "거리", end.km)}</div><div class="q8l"><span>페이스</span><b data-q8v="pc">${pace()}</b>${pm("pc", "페이스", end.pc)}</div><button data-one class="k5go" ${a("q8go")}>정모 만들기</button></div>`);
    };
    Mn.mkq = (v) => { map(v, 1); fit(); };
    return {
      stick,
      goal, ask, hop,
      ok: () => { if (!all) get(); return !all || !!all.length; },
      on: () => cur().n === "meet" && MT.t !== "talk" && !!$("#q8m"),
      page: () => {
        note();
        const talk = MT.t === "talk", un = TKR.reduce((n, x) => n + x.u, 0);
        return MO5.pg("rt g8 g81", `<div class="k5t mo5b"><div class="seg f1" role="tablist">${[["jm", "정모"], ["talk", "톡"]].map(([k, n]) => `<button role="tab" aria-selected="${talk === (k === "talk")}" class="${talk === (k === "talk") ? "on" : ""}" ${a("mt", k)}>${n}${k === "talk" && un && G.k === "ok" ? ` <small>${un > 99 ? "99+" : un}</small>` : ""}</button>`).join("")}</div></div>`, talk ? e0("톡", "로그인", a("mlogin")) : `<div class="q8m" id="q8m"></div><div class="q8p"><h2 data-q8n>${all ? clean(NJ.p || "") : ""}</h2><p id="q8u"></p><button id="q8g" data-one class="k5go" ${a("q8n")} ${s.ok ? "" : "disabled"}>${go_()}</button></div>`);
      },
      mount: (v) => { if (all && $("#q8m")) map(v, 0); },
    };
  })();
  /** 화면을 그리기 앞에: 찾기 목록, 차례, 고정. */
  const ready9 = () => {
    window.MT7D = { tk: ALL.filter((r) => !r.joined).map((r) => Object.assign(findRow(r, safe, Date.now()), { gs: r.names, ll: r.mid, sub: r.sub })), nk: ["러너"] };
    for (const x of TKR) { x.n9 = (MS[x.id] || []).length; x.pn = pins().includes(x.id); }
  };
  R.meet = (p) => {
    if (p.t) { MT.t = p.t; delete p.t; }
    if (live?.meetOn && Q.ok() && (G.k === "guest" ? !G.n : G.k === "ok" && MT.t !== "talk" && MT.t !== "feed" && !G.mErr && !JM.some((x) => !x.off))) return Q.page(); // 못 받은 것은 없는 것이 아니다
    if (G.k !== "ok") return MO5.pg("rt", '<div class="k5t"><h1 class="h2 p">모임</h1></div>', gate());
    const T = TABS();
    if (!T.some(([k]) => k === MT.t)) MT.t = T[0][0];
    ready9();
    let h = freeKm(raw.meet(p));
    for (const k of ["jm", "feed"]) if (!T.some(([t]) => t === k)) h = cutBtn(h, "mt", k);
    if (MT.t === "feed") {
      h = cutBtn(cutBtn(cutBtn(h, "f7t", "fr"), "rg7"), "f7t", "rg");
      if (G.next && FD.length) h = h.replace(/<\/div>(?=<\/section>)/, `<button class="k5go gh" ${a("fnext")}>더 보기</button></div>`);
    }
    // 갈래 단추는 그 갈래의 방이 있을 때만.
    if (MT.t === "talk") for (const k of ["동네", "대회", "크루"]) if (!MT7D.tk.some((r) => r[1] === k)) h = cutBtn(h, "t7k", k);
    h = h.replace(/([>])([^<>,]+), \2</g, "$1$2<"); // 자리를 안 적은 정모: 같은 동네 이름이 두 번
    const er = { jm: G.mErr, talk: G.rErr, feed: G.fErr }[MT.t];
    const has = { jm: JM.some((x) => !x.off), talk: TKR.length, feed: FD.length }[MT.t]; // 전에 받은 것이 있으면 그 위에
    return h.replace('<div class="mo5v">', () => `<div class="mo5v">${band_()}${!er ? "" : off0(er) ? net0(a("mload"), has) : box(`<b>${safe(er)}</b><br>${more_(a("mload"))}>다시</button>`, "padding:28px 24px")}`);
  };
  Mn.meet = (...q) => { if ($("#q8m")) Q.mount(q[0]); else if (G.k === "ok") raw["Mn.meet"](...q); fresh(); };
  R.jm = ({ i }) => {
    const x = JM[i];
    if (G.k !== "ok" || !x) return page9("정모", G.k === "ok" ? box("<b>없는 정모예요</b>") : gate());
    JX = x;
    let h = freeKm(raw.jm({ i }));
    JX = null;
    h = T9.meet(h, x, +i).replace(/<li class="mo5r"><b><\/b>.*?<\/li>/g, ""); // 이름을 아직 모르는 자리
    h = h.replace(/(data-a="jdel\|[^>]*>)삭제</, "$1정모 취소<");
    if (!x.room || !RI.has(x.room)) h = h.replace(/<button class="k5go" data-a="go\|room[^>]*>톡방<\/button>/, "");
    if (x.off) h = h.replace(/<div class="mo5f">[\s\S]*?<\/div>(?=<\/section>)/, `<div class="mo5f"><button class="k5go" disabled>${x.cx ? "취소된 정모" : "지난 정모"}</button></div>`);
    return h;
  };
  /** 참가자가 보는 장소 이름은 한 줄. 길찾기 단추 옆에 안 들어가면 이름이 가로 전체를 쓰고 단추는 그 아래로(lg). 사람이 적은 아주 긴 이름만 두 줄(533). */
  const fitP = (v) => {
    const pl = v.querySelector(".ac-pl"), b = pl?.querySelector(".f1>b");
    if (!b) return;
    const st = (k, x) => b.style.setProperty(k, x, "important"), fits = (from, to) => { for (let z = from; z >= to; z--) { st("font-size", `${z}px`); if (b.scrollWidth <= b.clientWidth) return true; } return false; };
    for (const k of ["font-size", "white-space"]) b.style.removeProperty(k);
    pl.classList.remove("lg");
    const top = Math.round(parseFloat(getComputedStyle(b).fontSize));
    st("white-space", "nowrap");
    if (fits(top, 18)) return;
    pl.classList.add("lg");
    if (!fits(top, 15)) { st("font-size", "19px"); st("white-space", "normal"); st("overflow-wrap", "anywhere"); }
  };
  Mn.jm = ((f) => (v, p) => { f(v, p); fitP(v); document.fonts?.ready.then(() => v.isConnected && fitP(v)); if (JM[p.i] && !JM[p.i].at) v.querySelector(".mo5m")?.remove(); for (const e of v.querySelectorAll(".mo5h>p>:nth-child(n+2)")) if (!e.childElementCount && !e.textContent.trim()) e.remove(); })(Mn.jm);
  // 정모 만들기: 서버는 거리가 하나라서 어느 조에서 바꿔도 다 같이 바뀐다.
  R.mkjm = () => {
    T9.leave();
    if (G.k !== "ok") return page9("새 정모", gate());
    const h = raw.mkjm().replace('maxlength="24"', 'maxlength="40"');
    return NJ.p ? h : h.replace(/(data-a="njm"[\s\S]*?<em>)/, "$1지도에서 고르기");
  };
  R.pinm = () => (G.k === "ok" ? pinPage().replace("역, 공원, 코스 이름", "공원, 코스 이름").replace(/(id="pmn">)(<)/, "$1지도를 밀어 고르기$2") : page9("", gate()));
  A.njk = ((f) => (i, n) => { f(i, n); for (const g of NJ.G) g.km = NJ.G[i].km; })(A.njk);
  A.njg = () => { const g = NJ.G.at(-1); NJ.gi = NJ.G.length; NJ.G.push({ km: g.km, pc: Math.max(210, g.pc - 30) }); redo(); };
  // 지역을 바꾸면 그 지역의 정모를 받는다.
  A.rg7u = ((f) => (k) => { f(k); if (cur().n === "meet" && G.k === "ok") meets().then(() => cur().n === "meet" && redo(), (e) => toast(BX.net(e))); })(A.rg7u);

  // 톡
  R.room = ({ id }) => {
    if (G.k !== "ok") return page9("톡방", gate());
    T9.leave();
    const x = RI.get(id);
    if (!x || !x.n || !TKR.includes(x)) return page9("톡방", box(`<b>들어간 톡방이 아니에요</b><br>${more_(a("mtalk"))}>톡방 보기</button>`));
    x.u = 0;
    badge();
    return room9({ id }).replace('<div id="ms"></div>', () => `<div id="ms">${lines(id)}</div>`);
  };
  Mn.room = (v, p) => { if (G.k !== "ok" || !$("#ms")) return; mount(p.id, $("#ms"), $("#mi")); raw["Mn.room"](v, p); };
  const muteR = (id) => { const x = RI.get(id); single("mute", async () => { const r = await L.mute(id, !x.mute); if (!r.ok) return bad(r); x.mute = !x.mute; badge(); toast(x.mute ? "이 톡방 알림을 껐어요" : "이 톡방 알림을 켰어요"); if (cur().n === "meet") redo(); }); };
  const outR = (id) => {
    const j = JM.findIndex((z) => z.room === id && !z.off);
    if (j >= 0 && MT.joined[j]) { closeSheet(); return toast(JM[j].mine ? "내 정모 톡방이에요. 정모를 취소하면 닫혀요" : "정모 참가를 취소하면 톡방에서도 나가요", null, ["정모 보기", () => go("jm", { i: j })]); }
    ls("톡방에서 나갈까요", [["나가기", a("rout", id), "", 0], ["닫기", a("close"), "", 0]]);
  };
  const crowd = (id, t, f) => sheet(`<div class="p mo5s"><h2 class="h2">${t}</h2><ul class="t5l">${(OPEN.get(id)?.people || []).map((p) => [p, who(p.id, p.name)]).filter(([, k]) => f === "pp" || k !== "me").map(([p, k]) => (k === "me" ? `<li class="mo5r"><b>${nm(k)}</b><em>나</em></li>` : li9(nm(k), /leader/.test(p.role) ? "방장" : "", a(f, k)))).join("")}</ul></div>`);
  A.rmore = () => { const x = RI.get(cur().p.id); if (x) ls(x.n, [["참가자 보기", a("rm2", "참가자 보기"), "", `${x.c}명`], [x.mute ? "알림 켜기" : "알림 끄기", a("rm2", "알림"), "", 0], ["신고", a("rm2", "신고")], ["톡방 나가기", a("rm2", "톡방 나가기"), "", 0]]); };
  A.rm2 = (n) => {
    const id = cur().p.id;
    if (!RI.has(id)) return;
    if (n === "참가자 보기") return crowd(id, `참가자 ${RI.get(id).c}명`, "pp");
    if (n === "신고") return crowd(id, "누구를 신고할까요", "prep");
    if (n === "톡방 나가기") return outR(id);
    closeSheet();
    muteR(id);
  };
  A.t7a = (id, k) => {
    if (k === "x") return outR(id);
    closeSheet();
    if (k === "mute") return muteR(id);
    const P = pins(), i = P.indexOf(id);
    i < 0 ? P.push(id) : P.splice(i, 1);
    save();
    redo();
  };
  A.t7j = (id) => A.rin(id);
  /** 톡방 만들기(말씀 488): 이름과 지역만. */
  A.newt = () => { if (!can()) return; const h = areaOf(RB.place.now()?.key) || areaOf(L.me.region); NW.n = ""; NW.sd = h?.sd || ""; NW.c = h?.code || ""; nwt(); };
  const NW = {}, nwt = () => {
    const y = $(".sh .nw_a")?.scrollTop || 0, on = !!$("#nwn");
    sheet(`<div class="p mo5s"><h2 class="h2">톡방 만들기</h2><input id="nwn" class="nw_i" maxlength="30" aria-label="톡방 이름" placeholder="톡방 이름" autocomplete="off" value="${safe(NW.n)}"><div class="nw_s" role="group" aria-label="지역">${["", ...SIDO].map((s) => `<button aria-pressed="${NW.sd === s}" ${a("nws", s)}>${s || "전국"}</button>`).join("")}</div>${NW.sd ? `<div class="nw_a">${AREAS.filter((x) => x.sd === NW.sd).map((x) => `<button aria-pressed="${NW.c === x.code}" ${a("nwc", x.code)}>${x.name}</button>`).join("")}</div>` : ""}</div><div class="mo5w2"><button class="k5go" id="nwg" ${NW.n.trim().length < 2 ? "disabled" : ""} ${a("nwgo")}>만들기</button></div>`);
    if (on) { const s = $(".sh"), d = $(".dim"); if (s) s.style.animation = "none"; if (d) d.style.animation = "none"; const b = $(".sh .nw_a"); if (b) b.scrollTop = y; }
    if (!on || NW.top) { const b = $(".sh .nw_a"), e = b?.querySelector("[aria-pressed=true]"); if (e) b.scrollTop = e.offsetTop - b.offsetTop - 60; NW.top = 0; }
    const i = $("#nwn");
    if (i) i.oninput = () => { NW.n = i.value; const b = $("#nwg"); if (b) b.disabled = NW.n.trim().length < 2; };
  };
  A.nws = (s) => { NW.sd = s || ""; NW.top = 1; const h = areaOf(RB.place.now()?.key) || areaOf(L.me.region); NW.c = NW.sd ? (h?.sd === NW.sd ? h.code : AREAS.find((x) => x.sd === NW.sd).code) : ""; nwt(); };
  A.nwc = (c) => { NW.c = c; nwt(); };
  A.nwgo = async () => { const id = await makeRoom(NW.n, NW.c); if (!id) return; closeSheet(); MT.tk7 = "my"; MT.t = "talk"; go("room", { id }, { full: 1 }); };
  // 글을 길게 누르면: 복사, 신고, 방장은 가리기.
  const mid9 = () => (MS[cur().p.id] || [])[+window.MM7]?.mid;
  REAL.mm9 = (p) => (p.dataset.mm != null ? T9.menu() : "") + (p.dataset.mm != null && canHide(cur().p.id) ? `<li><button ${a("mo9h")}><span class="f1"><b>가리기</b></span></button></li>` : "");
  A.mo9h = () => { const m = mid9(); m ? A.mhide(cur().p.id, m) : closeSheet(); };
  A.mo9r = () => { const m = mid9(); m ? A.mrep(cur().p.id, m) : closeSheet(); };
  // 이모티콘: 서버에 있는 것만.
  let SK9 = null;
  A.emo = async () => {
    const id = cur().p.id, r = SK9 ? { ok: true, data: SK9 } : await L.stickers().catch(() => ({ ok: false, text: "" }));
    if (!r.ok) return bad(r);
    if (!r.data.length) return toast("쓸 수 있는 이모티콘이 없어요");
    SK9 = r.data;
    if (cur().n === "room" && cur().p.id === id) sheet(`<div class="mo5s"><h2 class="h2">이모티콘</h2><div class="mo5st">${SK9.map((s) => `<button aria-label="${safe(s.label) || "이모티콘"}" ${a("sk9", id, s.id)}><img src="/stickers/${s.set}/${String(s.n).padStart(2, "0")}.svg" alt="" width="76" height="76"></button>`).join("")}</div></div>`);
  };
  A.sk9 = (id, sid) => { closeSheet(); single("stk", async () => { const r = await L.sticker(id, sid); if (!r.ok) return bad(r); await OPEN.get(id)?.get(); }); };
  // 사람: 신고와 차단. 친구가 켜져 있으면 원본의 사람 창.
  const u7o = A.u7;
  A.u7m = (k) => ls(nm(+k), [["신고", a("prep", k)], ["차단", a("blk", k)]]);
  A.u7 = A.pp = (k) => (k !== "me" && +k > 0 && T9.on("friend") ? u7o(k) : k === "me" || +k < 0 ? go("me") : ls(nm(k), [["신고", a("prep", k)], ["차단", a("blk", k)]]));
}

// ── 넓은 화면 ──
/** 톡방 오른쪽 칸: 정모와 사람. */
const sideH = (id) => {
  const x = RI.get(id), j = JM.findIndex((z) => z.room === id && !z.off), q = JM[j], on = q && MT.joined[j], P = OPEN.get(id)?.people || [];
  if (!x) return "";
  return `<button class="ib wrix" aria-label="닫기" data-w="ri|">${ic("x", 22)}</button>${q ? `<h3>정모</h3><div class="wrj">${q.at ? `<span class="wrjm">${jmap(q.at, 320, 150)}</span>` : ""}<b class="s18 d">${q.n}</b><p>${dayN(q)} ${jt(q.t)}, ${q.p}</p>${jwx(q.d, q.t)}<div class="wrg"><span><b class="n">${q.km}</b>${q.km === "자유" ? "" : "km"}<small>${q.P.length > 1 ? `${q.P.length}개 조` : q.pc}</small></span></div><div class="wjf"><i>${q.go} / ${q.mx}</i></div><div class="row" style="gap:8px">${q.mine ? "" : WIDE.btn(on ? "" : "go", on ? "check" : "", on ? "참가 중" : "참가", a("join", j))}${WIDE.btn("", "", "자세히", a("go", "jm", JSON.stringify({ i: j })))}</div></div>` : CUT.has(id) ? `<h3>정모</h3><div class="wrj"><b>취소됨</b></div>` : `<div class="wrj z">${WIDE.btn("", "plus", "정모 만들기", a("mkjm"))}</div>`}<h3>사람 <span class="mut">${x.c}</span></h3><div class="wpp">${P.slice(0, 12).map((p) => { const k = who(p.id, p.name); return k === "me" ? `<span class="me">${face("me", 44)}<small>나</small></span>` : `<button ${a("pp", k)}>${pv(k, 44)}<small class="el">${nm(k)}</small></button>`; }).join("")}</div>`;
};
const side = (id) => { if (wide() && seen()[0] === id) { const e = $(".wtk > .wri"); if (e) e.innerHTML = sideH(id); } };
/** 넓은 화면에서 정모와 톡이 닫혀 있을 때: 정모 목록 한 줄기와, 들어간 톡방은 이전 화면으로. */
const wideShut = () => `<div class="mt-ws"><h1 class="d d34">모임</h1>${band_()}${TKR.length ? `<h2 class="d d20">내 톡방</h2>${TKR.map((x) => `<a class="li" href="${oldRoom(x.id)}"><b class="f1">${x.n}</b>${ic("right")}</a>`).join("")}` : ""}${jmB()}</div>`;
const cmtH = (i) => { const x = FD[i]; return `<div class="row" style="height:48px"><h3 class="f1" style="margin:0">댓글 ${x.cn}</h3><button class="ib" aria-label="닫기" data-w="cmt|${i}">${ic("x", 22)}</button></div><div class="wll" data-k="cm"><p class="wfx" style="overflow-wrap:anywhere"><b>${nm(x.w)}</b> ${esc(x.x)}</p>${x.c.map((c) => crow(i, c)).join("") || `<b class="mut wno">${x.got || !x.cn ? "첫 댓글" : "불러오는 중"}</b>`}</div><div class="wci1"><input id="wci" placeholder="댓글" aria-label="댓글" maxlength="200"><button class="ib" aria-label="보내기" data-w="cs|${i}">${ic("send", 20)}</button></div>`; };
const trim = (h) => {
  if (G.noFeed) h = h.replace(/<button class="[^"]*" data-w="mt\|feed">.*?<\/button>/, "");
  return h.replace(/<b class="n">자유<\/b><small>km<\/small>/g, "<small>거리 자유</small>");
};
const wideOn = () => {
  const { WM, WN, WS, X } = WIDE, O = BX.wide, shell = () => `<div style="display:grid;place-items:center;height:100%">${gate()}</div>`;
  WM.meet = () => {
    if (G.k !== "ok") return shell();
    if (!live.meetOn) return wideShut();
    if (G.noFeed && MT.t === "feed") MT.t = "jm";
    if (WS.room && !RI.has(WS.room)) WS.room = TKR[0]?.id;
    if (WS.r2 && !RI.has(WS.r2)) WS.r2 = null;
    let h = trim(O.meet());
    if (MT.t === "talk") h = h.replace(/(<aside class="wri"[^>]*>)[\s\S]*<\/aside>/, (_, t) => `${t}${sideH(WS.room || TKR[0]?.id)}</aside>`);
    if (MT.t === "feed") {
      h = h.replace(/<button data-a="post\|run"[^]*?<\/button>/, (b) => (kinds().length > 2 ? b : ""));
      if (WS.fc != null && FD[WS.fc]) h = h.replace(/(<aside class="wfr">)[\s\S]*<\/aside>/, (_, t) => `${t}${cmtH(WS.fc)}</aside>`);
      else if (!near_().length) h = h.replace("<h3>다가오는 정모</h3>", `<h3>다가오는 정모</h3><div class="wrj z">${WIDE.btn("", "plus", "정모 만들기", a("mkjm"))}</div>`);
      if (G.next && FD.length) h = h.replace(/<\/div>\s*<aside class="wfr">/, (z) => `<div style="padding:0 0 30px;text-align:center"><button class="btn" ${a("fnext")}>더 보기</button></div>${z}`);
    }
    return h;
  };
  WM.room = (p) => { MT.t = "talk"; if (p.id && RI.has(p.id)) WS.room = p.id; return WM.meet(); };
  const orig = O.nroom;
  WN.room = (w, p) => {
    if (G.k !== "ok" || !live.meetOn || !$("#ms")) return;
    orig(w, p);
    const b = $("#wrm1"), id = WS.room || TKR[0]?.id;
    b.ondragover = b.ondragleave = b.ondrop = null;
    $$(".wbt", w).forEach((e) => e.remove());
    mount(id, $("#ms"), $("#mi"));
    if (WS.r2) mount(WS.r2, $("#ms2"), $("#mi2"));
  };
  WN.meet = (w) => {
    fresh();
    if (G.k === "ok" && live.meetOn) O.nmeet(w);
  };
  X.snd2 = (id) => send(id, $("#mi2"));
  X.rx = ((f) => (id, k) => (k === "rmore" ? f(id, k) : null))(X.rx);
  X.jn = (i) => A.join(+i);
  delete X.pic;
  X.cmt = ((f) => (i) => { f(i); if (WS.fc != null) comments(WS.fc).then(() => { if (WS.fc != null) { const e = $(".wfr .wll"), h = document.createElement("div"); h.innerHTML = cmtH(WS.fc); if (e) e.innerHTML = $(".wll", h).innerHTML; } }).catch(() => {}); })(X.cmt);
  X.cs = ((f) => (i, ...q) => (tab !== "meet" ? f(i, ...q) : say(+i, $("#wci"), () => { redo(); $("#wci")?.focus(); })))(X.cs);
  X.rm = ((f) => (id) => { if (id == null || RI.has(id)) return f(id); A.mtalk(); })(X.rm);
};

/** BX.meet() 가 부른다: 처음 한 번 받고, 로그인이 바뀌면 다시. */
export async function start(_, l) {
  live = l;
  window.MT7D ??= { tk: [], nk: ["러너"] }; // 여기부터 불러오는 중, 다시, 빈 목록은 이 파일이 그린다
  if (!live.meetOn) closed({ G, redo, wide, RI });
  BX.mi = mi;
  REAL.wide(wideOn);
  paint = ((f) => (x) => { f(x); const s = seen(); shut(s); })(paint);
  BX.onWho.push(() => { G.k = G.k === "ok" && L?.me.id === BX.who.id ? "ok" : "load"; load().then(() => { if (PC9) tick(); else if (tab === "meet") BX.soon(); }); }); // PC 는 이 탭 이름을 안 쓴다
  addEventListener("visibilitychange", () => { if (!document.hidden && G.k === "ok") fresh(); });
  REAL.days.push(() => { if (L) load().then(tick); });
  if (PC9) BX.pc = {
    G, live, OPEN, RI, MI, SP, enter, shut, load, retry, fresh, single, members, who, nm, can: () => G.k === "ok",
    get L() { return L; }, get all() { return ALL; },
    nameOf, vague, ready: NR.ready, ask: (at, put) => Q9.ask(at, put), addr: addrOf, area: AR.ready, spot: (at, name) => spotAt(SP, at, name), near: (at) => nearSpots(SP, at), onSpot, toward, soon: PIN_SOON, spots, cap: meetCap,
    lead: canHide,
    row: (r) => findRow(r, safe, Date.now()),
    sido: SIDO, areas: AREAS, areaOf,
    /** 내 지역의 시도와 묶음. */
    get home() { return areaOf(RB.place.now()?.key) || areaOf(L?.me.region) || null; },
    rooms: (o) => findRooms(o),
    make: makeRoom,
    /** 톡 보내기. 되면 true, 안 되면 까닭을 알리고 false(쓴 글은 화면이 되살린다). */
    async say(id, text) {
      const o = OPEN.get(id), t = text.trim();
      if (!o || !t) return false;
      const w = ["me", t, "보내는 중"], end = () => { o.wait = o.wait.filter((z) => z !== w); };
      o.wait.push(w);
      fill(id);
      draw(id, 1);
      const r = await L.send(id, t).catch(() => ({ ok: false, code: "", text: "보내지 못했어요. 인터넷 연결을 봐 주세요" }));
      end();
      if (r.ok) {
        const had = o.list.find((m) => m.id === r.data.id), x = RI.get(id);
        if (had) had.text = r.data.text;
        else o.list.push({ id: r.data.id, from: L.me.id, text: r.data.text, sticker: null, time: clock(), at: new Date().toISOString() });
        if (x) { x.l = r.data.text; x.t = clock(); x.at9 = Date.now(); }
      }
      fill(id);
      draw(id, 1);
      if (r.ok) BX.pcRooms?.();
      if (!r.ok) bad(r, () => BX.pc.say(id, t));
      else if (r.data.warning) toast(safe(r.data.warning));
      else if (r.data.masked) toast("연락처는 가려서 보냈어요");
      return r.ok;
    },
    sticker: (id, sid) => single("stk", async () => { const r = await L.sticker(id, sid); if (!r.ok) return bad(r); await OPEN.get(id)?.get(); draw(id, 1); }),
    stickers: () => L.stickers().catch(() => ({ ok: false, text: "" })), bad,
    mute: (id) => single("mute", async () => { const x = RI.get(id), r = await L.mute(id, !x.mute); if (!r.ok) return bad(r); x.mute = !x.mute; badge(); toast(x.mute ? "이 톡방 알림을 껐어요" : "이 톡방 알림을 켰어요"); }),
    exit: (id) => single("out", async () => { const r = await L.exit(id); if (!r.ok) return bad(r); shut(); RI.delete(id); delete MS[id]; await rooms(); toast("톡방에서 나왔어요"); }),
    join: (id) => new Promise((done) => {
      const x = ALL.find((z) => z.id === id);
      if (!x) return done("");
      rules(safe(x.title), "동의하고 들어가기", () => single("in", async () => { const r = await L.enter(x); if (!r.ok) { bad(r); return done(""); } FAR_T = 0; await rooms(); done(r.data || id); }));
    }),
    reportMessage: (mid, t) => single("rep", async () => { const r = await L.reportMessage(mid, t); if (!r.ok) return bad(r); toast("신고했어요"); }),
    reportUser: (k, t) => single("rep", async () => { const r = await L.reportUser(PP[k][2], t); if (!r.ok) return bad(r); toast("신고했어요"); }),
    year: (y) => single("year", async () => { const r = await L.year(y); if (!r.ok) return bad(r); await load(); }),
    names: (id) => (OPEN.get(id)?.people || []).map((p) => who(p.id, p.name)),
    get why() { return G.why; },
  };
  await load();
}
/** 정모 목록을 다시 받고, 제대로 받았으면 true. */
export async function look() {
  if (G.k !== "ok") await load();
  else try { await meets(); BX.tag(); } catch { return false; }
  return G.k === "ok" && !G.mErr;
}
