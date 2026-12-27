// 정모와 톡을 아직 안 연 동안(lib/site.ts NEW_UI_MEET_ON = false)의 모습. 켜면 이 파일은 아무것도 안 한다.
// - 정모: 목록과 지도는 그대로. 참가, 만들기, 인원, 참가자 대신 「준비 중」과 「계획에 추가」.
// - 이미 참가한 정모는 「참가」 그대로 보이고 취소할 수 있다. 이미 들어간 톡방은 읽을 수 있고, 쓰는 자리는 이전 화면으로 간다.
// - 톡 칸은 들어간 톡방이 있을 때만.
/** 이전 화면의 그 톡방(새 화면으로 넘기지 않는 주소). */
export const oldRoom = (id) => `/meet/chat/room/?room=${encodeURIComponent(id)}`;
/** 계획에 넣는 이름: 정모 시각이 앞에. 참가한 정모(j-)와 달리 보통 러닝이다. */
export const planName = (x) => `${x.t} ${x.n}`.slice(0, 40);

/** o: { G, redo, wide, RI } (real-b-meet.js 가 준다) */
export const closed = ({ G, redo, wide, RI }) => {
  const say = () => toast("모임은 준비 중이에요"), dom = (h, f) => { const t = document.createElement("template"); t.innerHTML = h; f(t.content); return t.innerHTML; };
  const inPlan = (x) => (Plan.d[x.day] || []).find((y) => y.k === "run" && !/^j-/.test(y.u) && REAL.qt(y.n) === REAL.qt(planName(x)));
  // 누르는 일: 단추가 어디에 남아 있어도 서버로 새로 보내지 않는다. 참가 취소와 내 정모 취소만 그대로.
  for (const k of ["mkjm", "cjm", "newt", "rin", "t7j", "snd", "emo", "sk9", "rplus", "jed"]) A[k] = say;
  A.join = ((f) => (i, ...q) => (MT.joined[+i] ? f(i, ...q) : say()))(A.join);
  R.mkjm = R.pinm = () => top_("모임") + '<p class="p mut">준비 중</p>';
  document.documentElement.classList.add("mt-off"); // real.css: 만들기, 새 톡방, 톡방 찾기 단추를 어디서나 뺀다
  /** 계획에 추가하고 빼기. */
  A.jpl = (i) => {
    const x = JM[+i], y = inPlan(x);
    if (y) Plan.d[x.day] = Plan.d[x.day].filter((z) => z !== y);
    else {
      const sec = x.P?.[0] || 420, z = Plan.mk("run", FREE_, x.km === "자유" ? 60 : Math.max(10, Math.round((x.km * sec) / 300) * 5), "j");
      z.n = planName(x);
      (Plan.d[x.day] = Plan.d[x.day] || []).push(z);
    }
    Plan.save();
    redo();
    toast(y ? "계획에서 뺐어요" : "계획에 추가했어요", () => A.jpl(i));
  };
  const plan = (i, c) => `<button class="${c}" ${a("jpl", i)}>${inPlan(JM[i]) ? "계획에서 빼기" : "계획에 추가"}</button>`;
  A.jpl.btn = plan;
  const talks = () => TKR.length > 0;
  R.meet = ((f) => (p) => {
    if (p?.t === "talk" && !talks()) p.t = "jm";
    if (MT.t === "talk" && !talks()) MT.t = "jm";
    MT.tk7 = "my";
    return G.k !== "ok" ? f(p) : dom(f(p), (d) => {
      if (!talks()) d.querySelector('[data-a="mt|talk"]')?.remove();
      for (const e of d.querySelectorAll(".j7c em.s:not(.d3j)")) { e.textContent = "준비 중"; e.closest(".j7c").classList.remove("fl"); }
    });
  })(R.meet);
  R.jm = ((f) => (p) => {
    const x = JM[p.i], h = f(p);
    if (G.k !== "ok" || !x || x.off) return h;
    const on = MT.joined[p.i];
    return dom(h, (d) => {
      const foot = d.querySelector(".mo5f, .fix"), old = x.room && RI.has(x.room);
      if (!on) {
        // 인원과 참가자: 새로 참가할 수 없는 동안은 뺀다.
        d.querySelector(".pk5c>span:nth-child(3)")?.remove();
        for (const e of d.querySelectorAll("h2")) if (/^(참가자|같이 가는 사람)$/.test(e.textContent)) { e.nextElementSibling?.remove(); e.remove(); }
        if (foot) foot.innerHTML = `<b class="mt-w">준비 중</b>${plan(p.i, foot.matches(".fix") ? "btn" : "k5go")}`;
      } else if (foot && !old) foot.querySelector('[data-a^="go|room"]')?.remove();
    });
  })(R.jm);
  R.room = ((f) => (p) => dom(f(p), (d) => {
    let e = d.querySelector("#mi");
    if (!e) return;
    while (e.parentElement && !e.parentElement.querySelector("#ms")) e = e.parentElement;
    e.outerHTML = `<div class="mt-o"><a class="${wide() ? "btn go" : "k5go"}" href="${oldRoom(p.id)}">이전 화면에서 쓰기</a></div>`;
  }))(R.room);
};
