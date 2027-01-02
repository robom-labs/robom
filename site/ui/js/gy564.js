// 기록의 러닝과 헬스(564). 러닝 기록은 그대로 두고, 위의 「기록」 자리에 두 탭을 놓는다
// 헬스: 최근 30일의 횟수와 시간, 아래에 끝낸 운동들(누르면 자세히, 지우기)
(() => {
  const M = window.ML5, R0 = R.mile, O0 = A.ml5, NAME = '<b class="m5tn">기록</b>', WEEK = "일월화수목금토";
  const WIDE_ = () => document.querySelector("#app.wide");
  let gym = 0, more = 40, top = 0;
  // 운동 이름으로 어느 부위인지. 모르면(직접 만든 것) 아령
  const PART = [[/전신/, "all"], [/엉덩이/, "glu"], [/종아리|발목/, "clf"], [/코어|몸통|복근|배 /, "cor"], [/상체|어깨|가슴|등 |팔/, "up"], [/부상|예방|무릎/, "saf"], [/하체|허벅지|다리|스쿼트|런지/, "low"]];
  const pic = (n) => { const q = PART.find((z) => z[0].test(n)); return q && window.M90 && M90.part ? M90.part(q[1]) : ic("gym", 28); };
  const mins = (L) => L.reduce((t, x) => t + Math.max(1, Math.round(x.s / 60)), 0);
  const tabs = () => `<span class="rg5" role="tablist" aria-label="기록">${["러닝", "헬스"].map((n, i) => `<button role="tab" class="${i === gym ? "on" : ""}" aria-selected="${i === gym}" ${a("rgy", i)}>${n}</button>`).join("")}</span>`;
  const day = (k) => `${k.slice(0, 4) === TODAY.slice(0, 4) || k > iso(dadd(pd(TODAY), -180)) ? "" : k.slice(0, 4) + "년 "}${+k.slice(5, 7)}월 ${+k.slice(8)}일 ${WEEK[pd(k).getDay()]}`;
  const row = (x) => `<button class="gy5r" ${a("gr9", x.id)} aria-label="${day(x.d)} ${x.n} ${mins([x])}분"><i>${pic(x.n)}</i><span><b>${x.n}</b><small>${[day(x.d), x.mv ? `동작 ${x.mv}개` : "", x.rd ? `${x.rd}세트` : ""].filter(Boolean).join(", ")}</small></span><em>${mins([x])}<small>분</small></em></button>`;
  const page = () => {
    const from = iso(dadd(pd(TODAY), -29)), L = RGY.filter((x) => x.d >= from && x.d <= TODAY), m = mins(L), h = Math.floor(m / 60), p = M.left("h12")[0];
    return `<section class="ml5 bdgs rw5 gy5 c3">${M.sky("lo")}${M.top5(`<button class="m5l" ${a("go", "bdgs")}>배지 ${M.cntg()}</button>`, tabs())}
<h1 class="m5tt"><b>${L.length}</b><em>회</em></h1><p class="m5gn"><b>최근 30일</b><span>${h ? `${h}<small>시간</small> ` : ""}${m % 60 || !h ? `${m % 60}<small>분</small>` : ""}</span></p><button class="rwh" aria-label="${M.nm("h12")}" ${a("go", "bdg1", JSON.stringify({ id: "h12" }))}>${M.medal("h12", p)}</button>
${RGY.length ? `<div class="gy5l" data-rest="button">${RGY.slice(0, more).map(row).join("")}${RGY.length > more ? `<button class="gy5m" ${a("gy5m")}>더 보기</button>` : ""}</div>` : `<div class="gy5e"><b>첫 헬스</b><button class="btn" ${a("gy5g")}>헬스 고르기</button></div>`}</section>`;
  };
  R.mile = (...z) => WIDE_() ? R0(...z) : gym ? page() : R0(...z).replace(NAME, tabs);
  const mn = Mn.mile;
  Mn.mile = (v) => { mn && mn(v); const g = v.querySelector(".gy5l"); if (g) { g.scrollTop = top; g.addEventListener("scroll", () => top = g.scrollTop, { passive: true }); } };
  A.rgy = (n) => { if (+n === gym) return; gym = +n; top = 0; re(); const e = document.querySelector("#view .rw5"); e && e.classList.add(gym ? "fr" : "fl"); };
  A.gy5m = () => { more += 60; re(); };
  A.gy5g = () => { A.tab("train"); A.tt("str"); };
  // 열 때는 러닝부터. 헬스 기록만 있으면 헬스부터
  A.ml5 = (...z) => { gym = !WIDE_() && !RC.length && RGY.length ? 1 : 0; more = 40; top = 0; return O0(...z); };
  window.GY5 = { open: () => { gym = 1; more = 40; top = 0; go("mile"); } };
})();
