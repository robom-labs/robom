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
  const { api, fn, on } = pc_, esc_ = api.esc, live = () => window.pc_ready, all = () => { if (live()) pc_.relay(); };

  // 켜 둔 채 밤 12시를 넘기면: 화면이 쥔 「오늘」을 바꾸고 다시 그린다. 어제를 보고 있었으면 새 오늘로, 다른 날을 보고 있었으면 그대로.
  let was = TODAY;
  const typing = () => document.activeElement?.matches("#pc input, #pc textarea"), dayOn = () => (typing() ? setTimeout(dayOn, 3000) : all());
  REAL.days.push(() => {
    for (const f of pc_.dys || []) f();
    const { train: t, rec: r } = pc_.st, old = was;
    was = TODAY;
    if (t?.k === old) Object.assign(t, { k: TODAY, u: "", y: +TODAY.slice(0, 4), m: +TODAY.slice(5, 7) });
    if (r?.k === old) r.k = TODAY;
    // 일요일이 되면 새 주. 새로 고칠 때처럼 빈 주(입문)를 저절로 채운다
    const tr = pc_.F.train;
    if (!tr.isFirst() && tr.isBlank(TODAY)) api.tx(tr.weekFill(TODAY).run);
    dayOn();
  });

  // 다른 창이나 휴대폰에서 훈련과 기록이 바뀌면 보던 화면도 바로 바꾼다. 적는 중, 창을 연 중, 끌어 옮기는 중에는 끝난 뒤에.
  let far = 0;
  const farOn = () => {
    clearTimeout(far);
    far = setTimeout(() => {
      if (typing() || pc_.win_.length || pc_.hold || pc.classList.contains("dg")) return farOn();
      if (live() && ["today", "train", "rec", "badge", "prof", "myrace"].includes(pc_.cur())) pc_.draw(pc_.cur());
    }, 300);
  };
  RB.b.plan.on(farOn);
  RB.b.log.on(farOn);

  // ── 로그인: 누구인지는 진짜 로그인이 안다. 여기서는 로그인 화면으로 보내기만 한다. ──
  Object.assign(fn.login, {
    on: () => BX.who.status === "member",
    need: (f) => { if (BX.who.status === "member") { f?.(); return true; } BX.goLogin(); return false; },
    start: async () => { BX.goLogin(); return false; },
    out: () => { on.st_lo(); return true; },
    leave: async () => { location.href = "/account/delete/"; return true; },
  });
  on.login = () => BX.goLogin();
  // 로그아웃: 묻는 창은 PC 창으로(휴대폰 창은 이 화면 뒤에 숨는다). 정말 나간 뒤에만 나갔다고 한다. 못 보낸 것이 있으면 한 번 더 묻는다.
  const askOut = (n) => pc_.win({
    id: "lo", w: 440, title: n ? `보내지 못한 것 ${n}개` : "로그아웃할까요?",
    body: () => `<p class="st_x">${n ? "지금 로그아웃하면 이 기기에서 지워져요" : RB.saveState === "local" ? "이 기기에 있는 계획과 기록이 지워져요" : "이 기기에서는 지워지고, 다시 로그인하면 돌아와요"}</p>`,
    foot: () => `<button class="x_ob b" data-do="shut">취소</button><button class="x_ob b st_d" data-do="st_lx|${n ? "force" : "ask"}">로그아웃</button>`,
  });
  on.st_lo = () => askOut(0);
  on.st_lx = async (how) => {
    if (on.st_lx.w) return;
    on.st_lx.w = 1;
    try {
      const n = how === "force" ? 0 : await RB.b.auth.flush().catch(() => 1);
      pc_.shut("lo");
      if (n > 0) return askOut(n);
      await A.pv2("로그아웃", 1);
    } catch { pc_.say("지금은 로그아웃할 수 없어요"); } finally { on.st_lx.w = 0; }
  };
  BX.onWho.push(all);
  // 대회 자료가 화면보다 늦게 오면 그 화면을 다시 그린다(안 그러면 「대회 없음」이나 빈 목록으로 남는다)
  pc_.raceState = () => (typeof RB.raceState === "function" ? RB.raceState() : "wait");
  on.r_ag = () => { A.ragain?.(); pc_.draw(["myrace", "race1"].includes(pc_.cur()) ? pc_.cur() : "race"); };
  // 코스 목록: 답이 없거나 못 받으면 빈 칸으로 두지 않는다
  const csl = () => { if (pc_.cur() === "course") pc_.draw("course.list"); };
  fn.place.late = () => CS8.bad() || REAL.slow("course", csl);
  on.cs_ag = () => {
    REAL.slow0("course");
    CS8.again();
    fn.place.ready().then(() => { if (pc_.cur() === "course") fn.place.isReady() ? pc_.show("course") : csl(); });
    csl();
  };
  RB.racesIn = () => { if (!live()) setTimeout(RB.racesIn, 200); else if (["race", "race1", "myrace", "today", "train"].includes(pc_.cur())) pc_.draw(pc_.cur()); };

  // ── 나: 이름은 서버의 것, 사진은 이 기기의 것. 이름을 바꾸면 휴대폰에서도 바뀐다 ──
  const member = () => BX.who.status === "member", myName = () => (member() ? BX.who.nickname || "" : S.nm || "");
  api.me = () => ({ n: myName(), photo: REAL.pic || "" });
  { const me0 = fn.set.me; fn.set.me = () => ({ ...me0(), name: myName() }); }
  const NICK = { NICKNAME_TAKEN: "이미 쓰는 이름이에요", NICKNAME_INVALID: "이름은 한글, 영문, 숫자 2~10자예요", NICKNAME_BANNED: "쓸 수 없는 말이 들어 있어요", NICKNAME_CHANGE_TOO_SOON: "이름은 30일에 한 번 바꿀 수 있어요" };
  on.st_nm = async () => {
    const e = document.querySelector("#pc .st_n input"), n = e.value.replace(/\s+/g, " ").trim(), no = (t) => { pc_.say(esc_(t)); e.isConnected && e.focus(); };
    if (!n) return no("이름을 적어 주세요");
    if (n === myName()) return pc_.win_.some((w) => w.id === "me") ? pc_.shut("me") : pc_.say("지금과 같은 이름이에요");
    if (on.st_nm.w) return;
    on.st_nm.w = 1;
    try {
      if (member()) {
        const live = await (await RB.b.live()).openLive({ id: BX.who.id, nickname: BX.who.nickname, region: BX.who.region });
        if (!live) return no("지금은 바꿀 수 없어요");
        for (const go of ["check", "change"]) { const r = await live.nickname[go](n); if (!r.ok) return no(NICK[r.code] || r.text || "지금은 바꿀 수 없어요"); if (go === "change") BX.who.nickname = r.data; }
        ME.n = BX.safe(BX.who.nickname);
      } else { S.nm = BX.safe(n).slice(0, 10); ME.n = S.nm || "나"; save(); }
      pc_.shut("me");
      all();
      pc_.say("이름을 변경했어요");
    } catch (x) { no(BX.net(x)); } finally { on.st_nm.w = 0; }
  };
  on.st_ph1 = () => {
    const i = Object.assign(document.createElement("input"), { type: "file", accept: "image/*" });
    i.onchange = async () => {
      const u = i.files[0] && (await (await RB.b.more())[1].pickPhoto(i.files[0]));
      if (!i.files[0]) return;
      if (!u) return pc_.say("이 사진은 못 써요. 다른 사진을 골라 주세요");
      REAL.pic = u;
      all();
      pc_.say("사진을 변경했어요");
    };
    i.click();
  };

  // 헬스: 따라 하기를 끝내면 휴대폰과 똑같이 기록에도 남긴다.
  api.gyWarm = () => A.gywm();
  api.gyLog = (u, r, sets) => A.gylg(u, r.sec, r.moves.length, sets);
  api.gyDrop = (id) => RB.undone(id);

  // 고친 것이 어디까지 저장됐는지. 휴대폰과 맞추는 것은 서버에 저장이 켜진 사람만
  pc_.saved = () => ({ synced: "휴대폰에도 저장", sending: "저장 중", offline: "인터넷 연결 없음", local: "이 기기에 저장" })[RB.saveState] || "";

  // ── 현재 위치: 누를 때만 브라우저가 묻는다. 좌표는 이 브라우저를 안 떠난다 ──
  pc_.canHere = () => RB.place.canLocate();
  pc_.hereTerms = RB.place.terms;
  pc_.nameHere = () => !S.gps8 && !PLC.away; // 위쪽 줄의 동네가 지금 있는 곳인가
  pc_.isHere = () => !S.gps8; // 기기가 알려 준 내 자리를 알 때만 「여기서」
  pc_.fromHere = () => (pc_.isHere() ? "여기서" : `${api.place()}에서`);
  /** 새로 잰다. 찾으면 true. 못 찾으면 까닭만 알리고 지도는 그대로 둔다. */
  const seek = async (pick) => {
    const r = await REAL.seek(pick);
    if (r.ok) { pc_.shut("place"); all(); return true; }
    if (r.reason !== "busy") pc_.say({ denied: "브라우저의 위치 허용이 꺼져 있어요", far: "국내에서만 찾을 수 있어요" }[r.reason] || "위치를 찾지 못했어요");
    return false;
  };
  let then_ = null;
  on.here = async () => {
    const then = then_;
    if (!(await seek(!then))) return;
    if (then) then(); else pc_.say("현재 위치로 변경했어요");
  };
  on.place = ((f) => (...q) => { then_ = null; return f(...q); })(on.place);
  // 지도의 「현재 위치」: 새로 잰 다음 그 자리로(재는 동안 지도를 밀었으면 점만). 위치 약관을 아직 안 본 사람에게는 약관이 적힌 단추를 먼저 보인다.
  on.x_me = ((f) => async (ev) => {
    const maps = () => [...document.querySelectorAll("#pc .x_mp")], i = maps().indexOf(ev.target.closest(".x_mp")), c = pc_.cur();
    const go = () => { if (pc_.cur() === c && maps()[i] && !PLC.stay) f({ target: maps()[i] }); };
    if (!RB.place.canLocate() || !RB.place.ready()) { on.place(); then_ = go; return; }
    if (await seek()) go();
  })(on.x_me);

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
    const c = (r.name.charCodeAt(r.name.length - 1) - 44032) % 28;
    pc_.say(`${r.name}${c > 0 && c !== 8 ? "으로" : "로"} 변경했어요`);
  };

  pc_.here = () => HERE;
  // 뛴 날의 페이스는 기록 화면과 같은 값으로(계획에 적힌 분과 km는 반올림한 값이라 어긋난다)
  pc_.ran8 = (k, u) => {
    const L = RC.map((q) => q[5].r).filter((r) => r && r.date === k && r.km > 0 && r.sec > 0), r = L.find((q) => q.blockId === u) || (L.length === 1 ? L[0] : null);
    return r ? api.pf(r.sec / r.km) : "";
  };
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
  pc_.ls.see(); // 문서 목록이 덮인 채 새로 고친 때에만 이어서 덮는다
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
  on.pcre = () => { M() ? M().retry(all) : A.bxre(); };
  on.pcbirth = (v) => A.mbirth(+v);
  on.pcyear = () => { const e = document.querySelector("#pc .pc_yr"), y = +e.value; y > 1900 && y <= +TODAY.slice(0, 4) ? M().year(y).then(all) : e.focus(); };
  const gate = () => {
    const g = M()?.G, k = g ? g.k : "load", b = (t, d, n) => `<div style="display:grid;place-content:center;justify-items:center;gap:16px;min-height:320px;text-align:center"><h2 class="x_d">${t}</h2>${d || ""}${n || ""}</div>`, go = (n) => `<button class="x_cta" data-do="pcin">${n}</button>`;
    const off = () => b("인터넷 연결 없음", "", '<button class="x_cta" data-do="pcre">다시 시도</button>');
    if (k === "ok") return "";
    if (k === "load") {
      return (!g && BX.meet.bad) || REAL.slow("meet", all) ? off() : b("불러오는 중").replace("<div", `<div data-wait="${g ? "m" : "b"}"`);
    }
    if (k === "guest") return b("정모와 톡", "", go("로그인"));
    if (k === "signup") return b("가입을 마쳐 주세요", "", go("이어서 하기"));
    if (k === "teen") return b("만 19세부터", "<p>정모와 톡은 만 19세부터 함께해요</p>");
    if (k === "birthday") return b("올해 생일이 지났나요", "<p>정모와 톡은 만 19세부터예요</p>", '<div style="display:flex;gap:10px"><button class="x_ob b" data-do="pcbirth|0">아직</button><button class="x_cta" data-do="pcbirth|1">지났어요</button></div>');
    if (k === "year") return b("태어난 해", "<p>한 번만 적어요. 나중에 못 바꿔요</p>", '<div style="display:flex;gap:10px"><input class="x_ip pc_yr" inputmode="numeric" maxlength="4" placeholder="1990" aria-label="태어난 해" style="width:120px"><button class="x_cta" data-do="pcyear">확인</button></div>');
    if (k === "none") return b("지금은 열 수 없어요");
    if (off0(g.text)) return off();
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
  const make = async (n) => {
    const s = st.make, m = s.m;
    Object.assign(NJ, { p: n ? n[0] : m.p, at: n ? [n[1], n[2]] : m.at.slice(), sp: m.sp || "", n: m.n || "", d: m.d, t: m.t, G: m.G.map((g) => ({ ...g })), mx: pc_.meetCap(m.mx) });
    const was = new Set(M().MI.keys());
    await A.njgo();
    const id = [...M().MI.keys()].find((k) => !was.has(k) && JM[M().MI.get(k)].mine);
    if (!id) return;
    s.m = null;
    Object.assign(st.gather, { d: "", ds: "", pc: "", rg: null, o: M().MI.get(id), want: 1, or: null });
    pc_.show("gather");
  };
  // 1월 5일 전에는 로봄 장소에서만 모인다. 핀이 그곳이 아니면 말없이 바꾸지 않고, 누르면 핀과 지도를 먼저 옮긴다(569).
  const goal = () => { const m = st.make?.m, n = m && M() && !M().live.pinAnywhere ? M().near(m.at)[0] : null; return n && n[4] < 20 ? n : null; };
  const short = (n) => n.replace(/ \([^)]*\)$/, "").replace(/ 구간$/, ""), off = () => { const n = st.make?.id == null && goal(); return n && !M().onSpot(n) ? n : null; };
  fn.place.goalOf = (m) => { const n = st.make?.id == null && m === st.make?.m && goal(); return n && M().onSpot(n) ? short(n[0]) : ""; };
  const made = () => { const n = off(); return n ? `${M().toward(short(n[0]))} 옮기기` : st.make?.id == null ? "정모 만들기" : ""; };
  const tell = () => { const b = document.querySelector('#pc .mk_f [data-do="mk_ok"]'), t = made(); if (b && t && b.textContent !== t) b.textContent = t; const n = document.querySelector("#pc .mk_nm"); if (n && st.make?.m) n.placeholder = pc_.mkT(st.make.m); };
  /** 이름 아래의 주소 한 줄(530). */
  const adr9 = (m) => (off() ? M().soon : M()?.addr(m.at) || "");
  const where = () => { const e = document.querySelector("#pc .mk_ad"), m = st.make?.m; if (e && m) e.textContent = adr9(m); };
  wrap("make", "form", (b) => b().replace(/(<p class="mk_ad">)/, (t) => t + esc(st.make?.m ? adr9(st.make.m) : "")));
  fn.place.nameAt = ((f) => (la, lo) => M()?.nameOf(la, lo) || f(la, lo))(fn.place.nameAt);
  fn.meet.draftAt = ((f) => (m, la, lo) => {
    const r = f(m, la, lo), at = m.at, was = m.p;
    tell();
    // 건물 조각이 늦게 오면 그때 이름을 다시 적는다. 사람이 적은 이름은 그대로.
    const put = (x) => {
      const p = document.querySelector("#pc .mk_p"), n = document.querySelector("#pc .mk_nm"), o = m.p;
      if (!x || x === o || m.at !== at || m.pn) return;
      m.p = x;
      if (p && document.activeElement !== p) { p.value = x; p.style.setProperty("--n", pc_.nw(x)); }
      if (n) n.placeholder = pc_.mkT(m);
    };
    M()?.ready(at).then(() => { if (m.p === was) put(fn.place.nameAt(...at)); if (m.mv && M().vague(m.p)) M().ask(at, put); }); // 사람이 지도를 밀거나 찾아서 고른 뒤에만 묻는다
    where();
    M()?.area(at).then(() => { if (m.p === was) put(fn.place.nameAt(...at)); where(); });
    return r;
  })(fn.meet.draftAt);
  wrap("make", "foot", (b) => { const t = made(); return t ? b().replace(">정모 만들기<", `>${esc(t)}<`) : b(); });
  on.mk_ok = () => {
    if (!can()) return;
    if (M().live.pinAnywhere) return make();
    const m = st.make.m, n = goal();
    if (!n) { M().spots(); return pc_.say("모일 곳을 불러오고 있어요. 잠시 뒤 다시 눌러 주세요"); }
    return M().onSpot(n) ? make(n) : on.mk_to(n[1], n[2], n[0]);
  };
  // 톡
  const T = fn.talk, sid = () => st.talk.id, line = (k) => T.messages(sid()).find((m) => m.k === +k), raw = (k) => MS[sid()]?.[+k];
  Object.assign(T, {
    isHost: (id) => !!M()?.lead(id), canNotice: () => false, outs: () => [],
    open: (id) => { const r = M()?.RI.get(id); if (!r) return false; r.u = 0; M().shut([id, ...pops.keys()]); M().enter(id); return true; },
    members: (id) => M().names(id),
    find: (q = {}) => {
      const t = (q.text || "").replace(/\s/g, ""), L = (M()?.all || []).filter((r) => !r.joined);
      return L.map((r) => ({ r, f: M().row(r) })).filter(({ r, f }) => (!q.kind || f[1] === q.kind) && (!t || r.title.replace(/\s/g, "").includes(t))).map(({ r, f }) => ({ id: r.id, name: f[0] || r.title, kind: f[1] || "", region: [f[2], f[3]].filter(Boolean).join(" ") || "전국", n: r.count, full: false, last: r.last, joined: false }));
    },
    kinds3: [["동네", "지역"], ["대회", "대회"], ["크루", "크루"]],
    sido: () => M()?.sido || [], areas: () => M()?.areas || [],
    home: () => M()?.home || null, rooms: (o) => (M() ? M().rooms(o) : []), make: (n, c) => M().make(n, c),
  });
  // 방이 창으로 뜨는 넓은 PC에서는 가운데 대화 칸이 숨어 있다: 로그인 안내나 끊김은 목록 자리에
  wrap("talk", "rooms", (b, s) => { const g = gate(); return g ? (document.querySelector("#pc .tk.li") ? g : "") : b(); });
  wrap("talk", "tool", (b) => (gate() ? "" : cut(b(), "tk_nw")));
  wrap("talk", "find", (b) => (gate() ? "" : b()));
  wrap("talk", "head", (b) => (gate() ? "" : b()));
  // 고른 방의 글이 아직 없으면 받아 온다(나간 뒤 다음 방, 처음 들어왔을 때)
  const load1 = (id) => { if (id != null && M()?.G.k === "ok" && M().RI.has(id) && !M().OPEN.has(id)) setTimeout(() => sid() === id && now() === "talk" && M().enter(id)); };
  wrap("talk", "msgs", (b, s) => gate() || load1(s.id) || (s.id == null ? b().replace('data-do="tk_nw">새 톡방', 'data-do="tk_fd">톡방 찾기') : M().OPEN.get(s.id)?.ok ? b() : M().OPEN.get(s.id)?.err ? `<div style="display:grid;place-content:center;gap:14px;height:100%"><b>${off0(M().OPEN.get(s.id).err) ? "인터넷 연결 없음" : esc(M().OPEN.get(s.id).err)}</b><button class="x_ob" data-do="pcget">${off0(M().OPEN.get(s.id).err) ? "다시 시도" : "다시"}</button></div>` : ""));
  wrap("talk", "form", (b) => (gate() ? "" : cut(b(), "tk_pl")));
  wrap("talk", "meet", (b) => (gate() ? "" : b()));
  /** 톡방 창이 부르는 것. tell 은 그 창에 알리는 함수: 한 일을 한 창에 알린다. */
  const via = async (tell, f) => { window.pcToast = (t) => t && tell(t); try { return await f(); } finally { window.pcToast = toast0; } };
  const stay = (id) => { const j = JM.findIndex((z) => z.room === id && !z.off); return j >= 0 && MT.joined[j] ? (JM[j].mine ? "내 정모 톡방이에요. 정모를 취소하면 닫혀요" : "정모 참가를 취소하면 톡방에서도 나가요") : ""; };
  pc_.tkr = {
    vis,
    ready: async () => { await got(); for (let i = 0; i < 100 && M()?.G.k !== "ok"; i++) await new Promise((r) => setTimeout(r, 100)); },
    open: async (id, w) => { pops.set(id, w); vis(); M().enter(id); for (let i = 0; i < 90; i++) { const o = M().OPEN.get(id); if (!o || o.ok || o.err) break; await new Promise((r) => setTimeout(r, 100)); } },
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
    if (i === "me") return pc_.show("prof");
    const k = +i;
    if (!PP[k]?.[2]) return;
    W({ id: "person", w: 400, title: M().nm(k), body: () => `<div class="tk_w1"><button class="x_wr" data-do="rp|person|${k}"><b>신고</b></button><button class="x_wr" data-do="mt_bl|${k}"><b>차단</b></button></div>` });
  };
  on.tk_ps = on.person;
  // 톡방 번호가 아직 없는 정모: 빈 창을 열지 않고 목록을 새로 받아 잇는다
  const to0 = on.tk_o;
  on.tk_o = async (id, ...a) => {
    if (M()?.RI.has(id)) return to0(id, ...a);
    await M()?.fresh?.();
    see("gather.card", "talk.rooms");
    pc_.say(M()?.G.rErr ? esc(M().G.rErr) : "톡방을 다시 불러왔어요. 한 번 더 눌러 주세요");
  };
  addEventListener("visibilitychange", () => { if (!document.hidden && M() && ["gather", "talk"].includes(now())) M().fresh(); });
  pc.addEventListener("pc:show", (e) => { if (["gather", "talk", "make"].includes(e.detail.n)) M() ? M().fresh() : got().then(all); if (e.detail.n === "make" && M()?.G.k === "ok") Promise.resolve(M().spots()).then(() => { tell(); where(); }); if (e.detail.n !== "talk") M()?.shut([...pops.keys()]); });

  // 알림이나 보낸 주소로 바로 온 톡방과 정모(#room=, #meetup=)
  const to = /^#(room|meetup)=(.+)$/.exec(location.hash);
  if (to) got().then(() => { const id = decodeURIComponent(to[2]); if (to[1] === "room") { if (M()?.RI.has(id)) on.open("talk", id); else pc_.show("talk"); } else { const i = M()?.MI.get(id); i != null ? on.open("gather", i) : pc_.show("gather"); } });

  // 새 판이 나오면 켜 둔 탭도 저절로 새 화면으로(374). 옛 화면과 새 화면이 같이 켜져 있으면 한 훈련을 서로 다르게 고친다.
  // 창이 열려 있거나, 글자를 치거나, 날짜를 고르는 중이면 기다린다.
  const APP = /js\/app-[\w-]+\.js/, mine = [...document.scripts].map((e) => (APP.exec(e.src) || [])[0]).find(Boolean);
  let seen = Date.now(), next = false;
  const calm = () => !pc_.win_.length && !pc_.hold && !(pc_.sel && pc_.sel.on()) && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "") && !["make", "talk"].includes(pc_.cur());
  const newer = async () => {
    if (!mine || document.hidden) return;
    if (!next && Date.now() - seen > 3e5) {
      seen = Date.now();
      try { const r = await fetch(location.pathname, { cache: "no-store" }), t = r.ok ? APP.exec(await r.text()) : null; next = !!t && t[0] !== mine; } catch { /* 끊긴 동안은 그대로 */ }
    }
    if (next && calm()) location.reload();
  };
  addEventListener("visibilitychange", newer);
  setInterval(newer, 60000);

  REAL.ok ? pc_.boot() : REAL.hooks.push(() => pc_.boot());
}
