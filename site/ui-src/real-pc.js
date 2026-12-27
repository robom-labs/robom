// PC 와 태블릿의 새 화면(ui-pc/)을 진짜 자료에 잇는 곳. NEW_UI_PC_ON 이 켜졌을 때만 이 묶음을 받는다.
// 휴대폰 엔진은 숨은 채로 돌며 계획 · 날씨 · 대회 · 코스를 채우고, PC 화면은 그것을 읽어 따로 그린다.
{
  const pc = document.createElement("div"), box = document.createElement("div");
  pc.id = "pc";
  box.className = "pc_ph";
  box.inert = true;
  box.setAttribute("aria-hidden", "true");
  box.append(document.querySelector(".desk"));
  document.body.prepend(pc);
  document.body.append(box);
  document.body.classList.add("pcx");
  const { api, fn, on } = pc_, live = () => window.pc_ready, all = () => { if (live()) pc_.relay(); };

  // ── 로그인: 누구인지는 진짜 로그인이 안다. 여기서는 로그인 화면으로 보내기만 한다. ──
  Object.assign(fn.login, {
    on: () => BX.who.status === "member",
    need: (f) => { if (BX.who.status === "member") { f?.(); return true; } BX.goLogin(); return false; },
    start: async () => { BX.goLogin(); return false; },
    out: () => { A.pv("로그아웃"); return true; },
    leave: async () => { location.href = "/account/delete/"; return true; },
  });
  on.login = () => BX.goLogin();
  BX.onWho.push(all);

  // ── 동네: 찾기와 바꾸기는 사이트의 동네와 한 곳에서 ──
  const found = new Map(), rows = new Map();
  Object.assign(api.places, {
    load: async () => {},
    find: (q) => {
      const k = q.trim();
      if (!found.has(k)) {
        found.set(k, []);
        if (k) RB.place.find(k).then((L) => {
          found.set(k, L.map((r) => { rows.set(r.id, r); return { i: r.id, n: r.name, s: r.sub }; }));
          const i = document.querySelector("#pc [data-win=place] [data-find]");
          if (i && i.value.trim() === k) i.dispatchEvent(new Event("input"));
        }, () => found.delete(k));
      }
      return found.get(k);
    },
  });
  on.setplace = (id) => {
    const r = rows.get(id);
    if (!r) return;
    RB.place.set(r.key, r.dong);
    pc_.shut();
    pc_.say(`${r.name} 변경했어요`);
  };

  pc_.here = () => HERE;
  // PC 화면의 작은 설정(글쇠, 이미 본 배지)도 휴대폰과 같은 저장 하나(robom:ui:v1)에 둔다
  pc_.keep = (k, v) => { if (v !== undefined) { S.pcx = { ...S.pcx, [k]: v }; save(); } return S.pcx?.[k]; };

  // ── 날씨: 오면 다시 그린다. 없으면 그 칸에 까닭과 「다시」 ──
  pc_.wxOff = () => {
    const s = REAL.wx.s;
    if (s === "ok") return "";
    return `<div class="x_gl hm_wx" style="display:grid;place-content:center;justify-items:center;gap:14px;text-align:center"><b>${s === "wait" ? "날씨 불러오는 중" : s === "none" ? "이 동네는 예보가 아직 없어요" : "날씨를 불러오지 못했어요"}</b>${s === "err" ? '<button class="x_ob" data-do="wxre">다시</button>' : ""}</div>`;
  };
  on.wxre = () => REAL.wload(1);
  let wt = 0;
  REAL.wup = () => { clearTimeout(wt); wt = setTimeout(all, 60); };

  // ── 모임: 서버에 가는 일은 real-b-meet.js 하나로 하고, 됐다는 답이 온 뒤에만 「했어요」라고 한다 ──
  const toast0 = (t) => { if (t && live()) pc_.say(esc(t)); };
  window.pcToast = toast0;
  const { esc } = api, M = () => BX.pc, W = pc_.win, st = pc_.st, now = () => pc_.cur(), see = (...p) => { if (live()) pc_.draw(...p.filter((n) => n.split(".")[0] === now())); };
  const got = () => BX.meet().catch(() => {});
  fn.meet.ready = fn.feed.ready = got;
  pc_.TABS.meet = pc_.TABS.meet.filter(([k]) => k !== "feed"); // 피드는 여는 날(NEW_UI_FEED_ON)부터
  pc_.skin.screens = pc_.skin.screens.filter((n) => n !== "feed");
  pc_.meetCap = (n) => M()?.cap(n) ?? Math.max(4, Math.min(30, n));
  BX.pcTick = () => { if (["gather", "talk", "today", "make"].includes(now())) all(); };
  BX.pcRooms = () => { if (pc_.ls.el) pc_.ls.name(); see("talk.rooms"); if (live()) pc_.x.re?.(); };
  BX.pcTalk = (id, end) => { if (pops.has(id)) bc?.postMessage({ t: "ch", id }); if (st.talk?.id !== id || now() !== "talk") return; const e = document.querySelector("#pc .tk_ms"), low = end || !e || e.scrollHeight - e.scrollTop - e.clientHeight < 80; if (low) st.talk.dn = 1; see("talk.msgs", "talk.head"); };
  // 따로 뜬 톡방 창들(ui-pc/js/pc278.js). 서버 연결은 이 큰 창 하나가 들고, 창은 그것을 빌려 읽고 쓴다.
  const pops = new Map(), bc = "BroadcastChannel" in window ? new BroadcastChannel("robom-talk") : null, seeing = new EventTarget();
  Object.defineProperty(seeing, "visibilityState", { get: () => (!document.hidden || [...pops.values()].some((w) => { try { return !w.closed && !w.document.hidden; } catch { return false; } }) ? "visible" : "hidden") });
  window.liveDoc = seeing;
  const vis = () => seeing.dispatchEvent(new Event("visibilitychange"));
  document.addEventListener("visibilitychange", vis);
  pc_.popOn = window.top === window;
  pc_.ls.see(); // 업무 모양을 켜 둔 사람에게는 처음부터 문서 목록
  { const t = document.querySelector("title"); if (t) new MutationObserver(() => { if (pc_.ls.el && document.title !== "문서 목록.xlsx") pc_.ls.name(); }).observe(t, { childList: true }); }
  BX.pcSeen = () => [...new Set([...(now() === "talk" && st.talk?.id ? [st.talk.id] : []), ...pops.keys()])];
  BX.onWho.push(() => { if (BX.who.status === "guest") for (const w of pops.values()) try { w.close(); } catch { /* 이미 닫힘 */ } });
  BX.pcRules = (t, name, L, run) => {
    on.pcrule = () => { pc_.shut("rule"); run(); };
    W({ id: "rule", w: 480, title: t, body: () => `<ol style="display:grid;gap:14px;padding-left:22px">${L.map((r) => `<li>${esc(r)}</li>`).join("")}</ol>`, foot: () => `<button class="x_ob b" data-do="shut">취소</button><button class="x_cta" data-do="pcrule">${esc(name)}</button>` });
  };
  const sure = (title, text, name, run) => {
    on.pcsure = () => { pc_.shut("sure"); run(); };
    W({ id: "sure", w: 440, title, body: () => `<p>${esc(text)}</p>`, foot: () => `<button class="x_ob b" data-do="shut">닫기</button><button class="x_cta" data-do="pcsure">${esc(name)}</button>` });
  };

  // 못 들어올 때: 로그인 전, 가입 덜 함, 나이, 끊김
  on.pcin = () => BX.goLogin();
  on.pcre = () => { M() ? M().load().then(all) : got().then(all); };
  on.pcbirth = (v) => A.mbirth(+v);
  on.pcyear = () => { const e = document.querySelector("#pc .pc_yr"), y = +e.value; y > 1900 && y <= +TODAY.slice(0, 4) ? M().year(y).then(all) : e.focus(); };
  const gate = () => {
    const g = M()?.G, k = g ? g.k : "load", b = (t, d, n) => `<div style="display:grid;place-content:center;justify-items:center;gap:16px;min-height:320px;text-align:center"><h2 class="x_d">${t}</h2>${d || ""}${n || ""}</div>`, go = (n) => `<button class="x_cta" data-do="pcin">${n}</button>`;
    if (k === "ok") return "";
    if (k === "load") return b("불러오는 중");
    if (k === "guest") return b("정모와 톡", "", go("로그인"));
    if (k === "signup") return b("가입을 마쳐 주세요", "", go("이어서 하기"));
    if (k === "teen") return b("만 19세부터", "<p>정모와 톡은 만 19세부터 함께해요</p>");
    if (k === "birthday") return b("올해 생일이 지났나요", "<p>정모와 톡은 만 19세부터예요</p>", '<div style="display:flex;gap:10px"><button class="x_ob b" data-do="pcbirth|0">아직</button><button class="x_cta" data-do="pcbirth|1">지났어요</button></div>');
    if (k === "year") return b("태어난 해", "<p>한 번만 적어요. 나중에 못 바꿔요</p>", '<div style="display:flex;gap:10px"><input class="x_ip pc_yr" inputmode="numeric" maxlength="4" placeholder="1990" aria-label="태어난 해" style="width:120px"><button class="x_cta" data-do="pcyear">확인</button></div>');
    if (k === "none") return b("지금은 열 수 없어요");
    return b(esc(g.text || "불러오지 못했어요"), "", '<button class="x_cta" data-do="pcre">다시</button>');
  };
  /** 서버가 아직 못 하는 일의 버튼은 흐리게 두지 않고 뺀다. */
  const cut = (h, ...names) => names.reduce((t, n) => t.replace(new RegExp(`<button[^>]*data-do="${n}(?:\\|[^"]*)?"[^>]*>[\\s\\S]*?</button>`, "g"), ""), h);
  const wrap = (n, p, f) => { const o = pc_.S[n].panes[p], b = o.body; o.body = (...a) => f(() => b(...a), ...a); };
  const can = () => { const g = M()?.G.k; if (g === "ok") return true; if (g === "guest" || g === "signup") BX.goLogin(); else pc_.show("gather"); return false; };

  // 정모
  wrap("gather", "list", (b) => gate() || b());
  wrap("gather", "days", (b) => (gate() ? "" : b()));
  wrap("gather", "card", (b) => (gate() ? "" : cut(b(), "mt_send", "mt_note", "gt_e")));
  wrap("gather", "tool", (b) => (gate() ? "" : b()));
  const join0 = on.gt_j, sent = async (f) => { await f(); see("gather.days", "gather.list", "gather.card", "talk.meet", "talk.rooms"); };
  on.gt_j = (i, how) => {
    if (!can()) return;
    i = +i;
    const h = { swap: "sw", both: "both", move: "mv" }[how];
    if (!h && fn.meet.sameDay(i).runs.length) return join0(i);
    st.gather.ask = null;
    sent(() => A.join(i, h || "both"));
  };
  on.gt_lv = (i) => {
    i = +i;
    const x = JM[i], late = (Date.parse(`${x.day}T${x.t}:00+09:00`) - Date.now()) / 6e4 < 120, run = () => sent(() => A.join(i, "1"));
    late ? sure("지금 취소할까요", "출발까지 2시간이 안 남았어요. 취소하면 러닝 온도가 0.3도 내려가고 다시 참가할 수 없어요.", "참가 취소", run) : run();
  };
  on.gt_rm = (i) => {
    const x = JM[+i];
    sure("정모를 취소할까요", `${x.go > 1 ? `참가한 ${x.go - 1}명에게 취소됐다고 알려요. ` : ""}되돌릴 수 없어요.`, "정모 취소", async () => { await A.jdel(+i, "1"); if (x.off) st.gather.o = null; see("gather"); });
  };
  const o0 = on.gt_o;
  on.gt_o = (i) => { o0(i); M()?.members(+i).then(() => st.gather.o === +i && see("gather.card"), () => {}); };
  const mk0 = on.gt_mk, mem0 = on.mt_mem, jo0 = on.tk_j;
  on.gt_mk = (...a) => { if (!can()) return; if (M().why) return pc_.say(esc(M().why)); pc_.shut(); mk0(...a); };
  on.meethere = ((f) => (...a) => { if (can()) M().why ? pc_.say(esc(M().why)) : f(...a); })(on.meethere);
  on.mt_mem = (i) => { mem0(i); M().members(+i).then(() => { pc_.redraw("mem"); see("gather.card"); }, () => {}); };
  on.tk_j = (i) => (fn.meet.sameDay(+i).runs.length ? jo0(i) : on.gt_j(i, "both"));
  const make = async () => {
    const s = st.make, m = s.m;
    Object.assign(NJ, { p: m.p, at: m.at.slice(), sp: m.sp || "", n: m.n || "", d: m.d, t: m.t, G: m.G.map((g) => ({ ...g })), mx: pc_.meetCap(m.mx) });
    const was = new Set(M().MI.keys());
    await A.njgo();
    const id = [...M().MI.keys()].find((k) => !was.has(k) && JM[M().MI.get(k)].mine);
    if (!id) return;
    s.m = null;
    Object.assign(st.gather, { d: "", ds: "", pc: "", rg: null, o: M().MI.get(id), want: 1, or: null });
    pc_.show("gather");
  };
  on.mk_ok = () => {
    if (!can()) return;
    const m = st.make.m, s = M().live.pinAnywhere ? null : M().spot(m.at, m.p);
    if (M().live.pinAnywhere) return make();
    if (s) { m.p = s[0]; m.at = [s[1], s[2]]; m.pn = 1; return make(); }
    // 아무 곳에나 모이는 것은 약관이 바뀌는 날부터. 그 전에는 가까운 공원과 코스에서 고른다.
    const N = M().near(m.at);
    if (!N.length) { M().spots(); return pc_.say("모일 곳을 불러오고 있어요. 잠시 뒤 다시 눌러 주세요"); }
    on.pcspot = (i) => { const z = N[+i]; m.p = z[0]; m.at = [z[1], z[2]]; m.pn = 1; pc_.shut("spot"); see("make.form"); make(); };
    W({ id: "spot", w: 440, title: "가까운 모일 곳", body: () => `<div data-list>${N.map((z, i) => `<button class="x_wr" data-do="pcspot|${i}"><b class="x_1">${esc(z[0])}</b><small>${z[4] < 1 ? `${Math.max(10, Math.round(z[4] * 100) * 10)}m` : `${z[4].toFixed(1)}km`}</small></button>`).join("")}</div>` });
  };

  // 톡
  const T = fn.talk, sid = () => st.talk.id, line = (k) => T.messages(sid()).find((m) => m.k === +k), raw = (k) => MS[sid()]?.[+k];
  Object.assign(T, {
    isHost: (id) => !!M()?.lead(id), canNotice: () => false, outs: () => [],
    open: (id) => { const r = M()?.RI.get(id); if (!r) return false; r.u = 0; M().shut([id, ...pops.keys()]); M().enter(id); return true; },
    members: (id) => M().names(id),
    find: (q = {}) => {
      const t = (q.text || "").replace(/\s/g, ""), L = (M()?.all || []).filter((r) => !r.joined);
      return L.map((r) => ({ r, f: M().row(r) })).filter(({ r, f }) => (!q.kind || f[1] === q.kind) && (!t || r.title.replace(/\s/g, "").includes(t))).map(({ r, f }) => ({ id: r.id, name: f[0] || r.title, kind: f[1] || "", region: [f[2], f[3]].filter(Boolean).join(" ") || "전국", n: r.count, full: r.count >= 100, last: r.last, joined: false }));
    },
  });
  wrap("talk", "rooms", (b, s) => (gate() ? "" : b()));
  wrap("talk", "tool", (b) => (gate() ? "" : cut(b(), "tk_nw")));
  wrap("talk", "head", (b) => (gate() ? "" : b()));
  // 고른 방의 글이 아직 없으면 받아 온다(나간 뒤 다음 방, 처음 들어왔을 때)
  const load1 = (id) => { if (id != null && M()?.G.k === "ok" && M().RI.has(id) && !M().OPEN.has(id)) setTimeout(() => sid() === id && now() === "talk" && M().enter(id)); };
  wrap("talk", "msgs", (b, s) => gate() || load1(s.id) || (s.id == null ? b().replace('data-do="tk_nw">새 톡방', 'data-do="tk_fd">톡방 찾기') : M().OPEN.get(s.id)?.ok ? b() : M().OPEN.get(s.id)?.err ? `<div style="display:grid;place-content:center;gap:14px;height:100%"><b>${esc(M().OPEN.get(s.id).err)}</b><button class="x_ob" data-do="pcget">다시</button></div>` : ""));
  wrap("talk", "form", (b) => (gate() ? "" : cut(b(), "tk_pl")));
  wrap("talk", "meet", (b) => (gate() ? "" : b()));
  /** 톡방 창이 부르는 것. tell 은 그 창에 알리는 함수: 한 일을 한 창에 알린다. */
  const via = async (tell, f) => { window.pcToast = (t) => t && tell(t); try { return await f(); } finally { window.pcToast = toast0; } };
  const stay = (id) => { const j = JM.findIndex((z) => z.room === id && !z.off); return j >= 0 && MT.joined[j] ? (JM[j].mine ? "내 정모 톡방이에요. 정모를 취소하면 닫혀요" : "정모 참가를 취소하면 톡방에서도 나가요") : ""; };
  pc_.tkr = {
    vis,
    ready: async () => { await got(); for (let i = 0; i < 100 && M()?.G.k !== "ok"; i++) await new Promise((r) => setTimeout(r, 100)); },
    open: async (id, w) => { pops.set(id, w); vis(); M().enter(id); for (let i = 0; i < 80; i++) { const o = M().OPEN.get(id); if (!o || o.ok || o.err) break; await new Promise((r) => setTimeout(r, 100)); } },
    gone: (id) => { pops.delete(id); vis(); M()?.shut(BX.pcSeen()); },
    say: (id, t, tell) => via(tell, () => M().say(id, t)),
    sticker: (id, k, tell) => via(tell, () => M().sticker(id, k)),
    stickers: (tell) => via(tell, stk),
    mute: (id, tell) => via(tell, () => M().mute(id)),
    leave: (id, tell) => via(tell, async () => { const no = stay(id); if (no) return tell(no), false; await M().exit(id); const ok = !M().RI.has(id); if (ok && sid() === id) { st.talk.id = T.order()[0] ?? null; if (now() === "talk") pc_.draw("talk"); } return ok; }),
    reportMessage: (id, k, t, tell) => via(tell, () => M().reportMessage(MS[id]?.[k]?.mid, t)),
    reportUser: (k, t, tell) => via(tell, () => M().reportUser(k, t)),
    block: (k, tell) => via(tell, () => A.blk(k, "1")),
    join: (i, tell) => via(tell, async () => { await A.join(i, "both"); all(); }),
    hide: (id, k, tell) => via(tell, () => A.mhide(id, MS[id][k].mid)),
  };
  on.pcget = () => { const o = M().OPEN.get(sid()); if (o) { o.err = ""; see("talk.msgs"); o.get(); } };
  on.tk_sd = async () => {
    const s = st.talk, id = s.id, e = document.querySelector("#pc .tk_F textarea"), t = e.value;
    if (!t.trim()) return e.focus();
    s.tx[id] = e.value = "";
    s.dn = 1;
    const ok = await M().say(id, t);
    if (!ok && !s.tx[id]) { s.tx[id] = t; if (sid() === id) see("talk.form"); }
    if (sid() === id) { see("talk.rooms"); document.querySelector("#pc .tk_F textarea")?.focus({ preventScroll: true }); }
  };
  // 이모티콘은 서버에 있는 것만
  let SK = null;
  const em0 = on.tk_em, SN = { shoe: "러닝화 친구", weather: "날씨 친구", race: "대회 날", meetup: "정모 인사", sweaty: "땀범벅 러너", react: "리액션 왕", excuse: "핑계 대장", lace: "끈풀이", watch: "워치 박사", gel: "젤리 형제", pigeon: "한강 비둘기", roller: "폼롤러 씨" }, msg0 = T.messages;
  T.stickers = () => SK || [];
  T.messages = (id) => msg0(id).map((m) => (m && /^\/stickers\//.test(m.image || "") ? { ...m, image: "", sticker: { id: "", src: m.image, word: "이모티콘" } } : m));
  on.tk_em = async (ev) => {
    const at = { target: ev.target };
    if (!(await stk())) return;
    st.talk.ek = 0;
    em0(at);
  };
  async function stk() {
    if (!SK) {
      const r = await M().stickers();
      if (!r.ok) return void M().bad(r);
      if (!r.data.length) return window.pcToast("쓸 수 있는 이모티콘이 없어요");
      const G = new Map();
      for (const s of r.data) { if (!G.has(s.set)) G.set(s.set, []); G.get(s.set).push({ id: s.id, word: s.label || "이모티콘", src: `/stickers/${s.set}/${String(s.n).padStart(2, "0")}.svg` }); }
      SK = [...G].map(([k, list], i) => ({ name: SN[k] || `모음 ${i + 1}`, i, list }));
    }
    return true;
  }
  on.tk_es = (k) => { pc_.shut("em"); M().sticker(sid(), k); };
  on.tk_in = async (id) => { const to = await M().join(id); if (!to) return; const s = st.talk; s.find = 0; s.id = to; T.open(to); pc_.draw("talk"); };
  on.tk_m = (k, ev) => {
    const m = line(k), h = T.isHost(sid()), li = (d, n) => `<button class="x_wr" data-do="${d}"><b>${n}</b></button>`;
    if (!m || m.hid || m.text === "가려진 글" || !raw(k)?.mid) return;
    W({ id: "mw", w: 220, at: ev.target.closest(".tk_bb"), body: () => `<div class="tk_w1">${m.text ? li(`tk_a5|${k}`, "복사") : ""}${m.me ? "" : li(`rp|talk|${sid()}|${k}`, "신고") + li(`tk_a4|${m.who}`, "차단")}${h ? li(`tk_a6|${k}`, "가리기") : ""}</div>` });
  };
  on.tk_a6 = (k) => { pc_.shut("mw"); A.mhide(sid(), raw(k).mid); };
  const block = (i) => { pc_.shut("mw"); pc_.shut("pk"); pc_.shut("person"); sure(`${M().nm(+i)}님을 차단할까요`, "이 사람의 글이 안 보여요.", "차단", () => A.blk(+i, "1")); };
  on.tk_a4 = on.mt_bl = on.rb = block;
  on.rq = (k, j, ...a) => { a.pop(); const t = fn.people.reasons(k === "talk" ? "talk" : "meet")[+j]; ["mw", "pk", "person"].forEach((w) => pc_.shut(w)); k === "talk" ? M().reportMessage(raw(a[1])?.mid, t) : M().reportUser(+a[0], t); };
  fn.people.reasons = () => M().live.REASONS.talk;
  on.tk_mo = (ev) => { const r = T.room(sid()), b = (d, t) => `<button class="x_wr" data-do="${d}"><b>${t}</b></button>`; W({ id: "mo", w: 240, at: ev.target.closest("button"), body: () => `<div class="tk_w1">${b("tk_mem", "참가자")}${b("tk_q|mute", r.muted ? "알림 켜기" : "알림 끄기")}${b("tk_q|leave", "나가기")}</div>` }); };
  on.tk_q = (k) => {
    const id = sid();
    pc_.shut("mo");
    if (k === "mute") return M().mute(id).then(() => see("talk.rooms"));
    if (k !== "leave") return;
    if (stay(id)) return pc_.say(stay(id));
    sure("톡방에서 나갈까요", "나가면 이 톡방의 글이 안 보여요.", "나가기", async () => { await M().exit(id); if (!M().RI.has(id)) { st.talk.id = T.order()[0] ?? null; pc_.draw("talk"); } });
  };
  // 사람 창: 친구와 1:1 톡은 서버에 켜진 뒤에. 지금은 이름, 신고, 차단.
  on.person = (i) => {
    if (i === "me") return pc_.show("set");
    const k = +i;
    if (!PP[k]?.[2]) return;
    W({ id: "person", w: 400, title: M().nm(k), body: () => `<div class="tk_w1"><button class="x_wr" data-do="rp|person|${k}"><b>신고</b></button><button class="x_wr" data-do="mt_bl|${k}"><b>차단</b></button></div>` });
  };
  on.tk_ps = on.person;
  addEventListener("visibilitychange", () => { if (!document.hidden && M() && ["gather", "talk"].includes(now())) M().fresh(); });
  pc.addEventListener("pc:show", (e) => { if (["gather", "talk", "make"].includes(e.detail.n)) M() ? M().fresh() : got().then(all); if (e.detail.n === "make" && M()?.G.k === "ok") M().spots(); if (e.detail.n !== "talk") M()?.shut([...pops.keys()]); });

  // 알림이나 보낸 주소로 바로 온 톡방과 정모(#room=, #meetup=)
  const to = /^#(room|meetup)=(.+)$/.exec(location.hash);
  if (to) got().then(() => { const id = decodeURIComponent(to[2]); if (to[1] === "room") { if (M()?.RI.has(id)) on.open("talk", id); else pc_.show("talk"); } else { const i = M()?.MI.get(id); i != null ? on.open("gather", i) : pc_.show("gather"); } });

  REAL.ok ? pc_.boot() : REAL.hooks.push(() => pc_.boot());
}
