(() => {
  const { sv, cc, kind, dsc, say, N0, end, ga, gn } = G17, { V } = PG17, HT = { f: 1, h: 0.96, t: 0.74, l: 0.46, e: 0.36, w: 0.2, c: 0.2, x: 0.2 };
  let nn = 0;
  const t0 = trk;
  trk = function(w, S2, at = null, center = "", o = {}) {
    if (at !== null || center || w > 104 || !S2 || !S2.length) return t0(w, S2, at, center, o);
    const T = S2.reduce((s, q) => s + q.m, 0) || 1, b = S2.reduce((p2, q) => (HT[q.c] ?? 0) > (HT[p2.c] ?? 0) ? q : p2, S2[0]), h = Math.round(w * 0.62), H = (v) => h - 4 - (h - 9) * v, W = w - 4;
    let d = "", p = 2, y = 0;
    S2.forEach((q, i) => {
      const L = q.m / T * W, yy = H(HT[q.c] ?? 0.3), r = Math.min(3, L * 0.3);
      d += i ? `C${(p + r / 2).toFixed(1)} ${y.toFixed(1)} ${(p + r / 2).toFixed(1)} ${yy.toFixed(1)} ${(p + r).toFixed(1)} ${yy.toFixed(1)}` : `M2 ${h - 3}C4 ${h - 3} 4 ${yy.toFixed(1)} 7 ${yy.toFixed(1)}`;
      p += L;
      const z = i === S2.length - 1;
      d += `L${(p - (z ? 5 : 0)).toFixed(1)} ${yy.toFixed(1)}`;
      y = yy;
    });
    d += `C${w - 4} ${y.toFixed(1)} ${w - 4} ${h - 3} ${w - 2} ${h - 3}`;
    const id = "tw" + ++nn;
    return `<svg class="ytw" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="color:${TC[b.c]};flex:none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".38"/><stop offset="1" stop-color="currentColor" stop-opacity=".04"/></linearGradient></defs><path d="${d}V${h}H2Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };
  calHead = function() {
    const f = TS.cm ? pd(TS.cm) : pd(TS.cd.slice(0, 8) + "01"), s = dadd(f, -dm(f.getDay())), n = Math.ceil((dm(f.getDay()) + new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()) / 7);
    return `<div class="row sb p" style="margin-top:6px"><h1 class="ypt" style="line-height:44px;margin:0"><b>${f.getMonth() + 1}월</b></h1><span class="row" style="gap:0"><button class="ib" aria-label="지난달" ${a("cmv", -1)}>${ic("back")}</button><button class="s14 b" style="height:44px;padding:0 10px" ${a("dayj", TODAY)}>오늘</button><button class="ib" aria-label="다음 달" ${a("cmv", 1)}>${ic("right")}</button></span></div><div class="cgr ycg">${[...MW].map((x) => `<span class="s13 mut b">${x}</span>`).join("")}${Array.from({ length: n * 7 }, (_, i) => dadd(s, i)).map((d) => {
      const k = iso(d), L = (Plan.d[k] || []).filter((x) => !x.lost), o = d.getMonth() !== f.getMonth();
      return `<button class="dayr cdy ${k === TS.cd ? "on" : ""} ${k === TODAY ? "td" : ""}" data-day="${k}" data-o="${o ? 1 : ""}" aria-pressed="${k === TS.cd}" ${a("dayj", k)} aria-label="${md(d)}, ${L.length ? L.map((x) => x.n + (x.done ? " 했어요" : "")).join(", ") : "비어 있어요"}"><span class="yn">${d.getDate()}</span><span class="ycc">${L.slice(0, 3).map((x) => `<i class="${x.done ? "ydd" : k < TODAY ? "yms" : ""}" style="--c:${cc(x)};height:${Math.max(9, Math.min(24, 6 + dmin(x) * 0.21)).toFixed(0)}px"></i>`).join("")}</span></button>`;
    }).join("")}</div>`;
  };
  calBody = function() {
    const k = TS.cd, d = pd(k), L = (Plan.d[k] || []).filter((x) => !x.lost), past = k < TODAY;
    return `${k === TODAY ? misd() : ""}<div class="p" id="week"><div data-day="${k}"><div class="row sb" style="margin:18px 0 6px;min-height:44px"><h2 class="ypt" style="font-size:20px;margin:0"><b>${k === TODAY ? "오늘" : md(d) + " " + WD[d.getDay()] + "요일"}</b></h2></div>${L.map((x) => {
      const c = x.done ? "ydd" : past ? "yms" : "";
      return `<button class="it ycr" data-u="${x.u}" ${a("item", x.u)} aria-label="${x.n} ${hm(dmin(x))}${x.done ? ", 했어요" : past ? ", 못 했어요" : ""}"><span class="yk ${c}" style="--c:${cc(x)};height:${Math.max(44, Math.min(92, 26 + dmin(x) * 0.8)).toFixed(0)}px">${x.done ? ic("check", 18) : sv(kind(x), 20)}</span><span class="f1"><b>${x.n}${x.must ? "<em>중요</em>" : ""}</b><small>${dsc(x)}</small></span><b class="nw">${hm(dmin(x))}</b></button>`;
    }).join("")}<button class="ycr" ${a("add", k)}><span class="yk yka">${ic("plus", 19)}</span><span class="f1"><b style="font-weight:600">${L.length ? "더 담기" : past ? "한 것 적기" : "쉬는 날, 담기"}</b></span></button></div></div>${iso(dadd(pd(TS.ws), 6)) < TODAY ? "" : `<div class="p" style="margin-top:14px"><button class="btn gh" ${a("fillw")}>${ic("repeat", 20)}이 주 채우기</button></div>`}`;
  };
  const b0 = band;
  band = function() {
    b0();
    const e = $("#band");
    if (!e || e.className === "pk" || e.dataset.y === e._k + S.goat + gn() + Run.ind) return;
    e.dataset.y = e._k + S.goat + gn() + Run.ind;
    const L = lft(), g = ga();
    e.innerHTML = `<span class="ybn">${L.slice(0, 4).map((x) => `<i style="--c:${cc(x)};flex:${Math.max(20, x.m)} 1 0;max-width:${Math.max(26, Math.min(64, 14 + x.m * 0.62)).toFixed(0)}px">${sv(kind(x), 15)}</i>`).join("")}</span><span class="f1"><b class="el">${g ? `${say(N0() + g)}에 ${gn() || (G17.inD() ? "시작해요" : "나가요")}` : `<small>지금 ${G17.inD() ? "시작하면" : "나가면"}</small>${say(end(), 0)}에 끝나요`}</b></span>${ic(g ? "bell" : "right", 19)}`;
  };
  const f0 = fly;
  fly = function(b) {
    try {
      const r = b && b.getBoundingClientRect && b.getBoundingClientRect(), s = $(".st"), q = $("#app").getBoundingClientRect();
      if (r && s && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
        const t = s.getBoundingClientRect(), i = document.createElement("i"), x = lft()[0];
        i.className = "yfl";
        i.style.cssText = `left:${r.left - q.left + r.width / 2 - 14}px;top:${r.top - q.top}px;--c:${cc(b.dataset.k === "str" ? { k: "str" } : { k: "run", id: b.dataset.id })}`;
        $("#app").append(i);
        i.animate([{ transform: "none" }, { transform: `translate(${(t.left + t.width / 2 - r.left - r.width / 2) * 0.4}px,-46px) scale(1.08)`, offset: 0.35 }, { transform: `translate(${t.left + t.width / 2 - r.left - r.width / 2}px,${t.top - r.top}px) scale(.35)`, opacity: 0.5 }], { duration: 560, easing: "cubic-bezier(.4,.1,.3,1)" }).onfinish = () => {
          i.remove();
          s.animate([{ transform: "scale(1)" }, { transform: "scale(1.09)" }, { transform: "scale(1)" }], { duration: 240 });
        };
        return;
      }
    } catch {
    }
    f0(b);
  };
  {
    const g = SLST.find((g2) => g2[1].some((x) => x[0] === "hub")), o = (k) => g[1].find((x) => x[0] === k)[2]();
    g[1].push(["hubn", "밤 10시에 나가려고 밀었을 때", () => {
      o("hub");
      G17.G.s = 480;
      hdraw();
    }], ["hubr", "비 오는 시간으로 밀었을 때", () => {
      o("hub");
      G17.G.s = 230;
      hdraw();
    }], ["hubo", "하나를 눌러 고칠 때", () => {
      o("hub");
      A.g17o(lft()[0].u);
    }]);
  }
})();
