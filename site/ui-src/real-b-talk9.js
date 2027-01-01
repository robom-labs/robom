// 휴대폰 새 화면: 톡의 답장, 사진, 투표, 위치와 정모 고치기, 자리 알림, 친구. 켜진 것만 단추가 나온다(문 NEW_UI_MORE_ON, 그다음 서버 스위치 하나하나).
// 그림은 화면 원본의 것을 그대로 쓰고, 여기서는 누르는 일만 서버에 잇는다. 위치는 지도에서 고른 장소만 보낸다.
import { extraRow, meetPatch } from "./meet-shape.js";

/** 사진을 긴 변 1280, 200KB 안쪽의 webp 로(webp 를 못 만드는 기기는 jpg). 안 들어가면 더 작게. 다시 그리므로 사진 속 찍은 자리와 때(EXIF)는 남지 않는다. */
export const shrink = async (file, side = 1280, cap = 204800) => {
  const im = await createImageBitmap(file, { imageOrientation: "from-image" }), c = document.createElement("canvas");
  const save = (type, q) => new Promise((f) => c.toBlob(f, type, q));
  try {
    for (const s of [side, 1024, 800]) {
      const k = Math.min(1, s / Math.max(im.width, im.height));
      c.width = Math.max(1, Math.round(im.width * k));
      c.height = Math.max(1, Math.round(im.height * k));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      for (const q of [0.8, 0.65, 0.5]) {
        let b = await save("image/webp", q);
        if (b?.type !== "image/webp") b = await save("image/jpeg", q);
        if (b && b.size <= cap) return { file: b, w: c.width, h: c.height };
      }
    }
    return null;
  } finally { im.close?.(); }
};

/** o: { live, OPEN, fill, draw, single, bad, who, nm, redo, cutBtn, meets } (real-b-meet.js 가 준다) */
export const talk9 = (o) => {
  const { OPEN, fill, draw, single, bad, who, nm, redo } = o, M = () => o.live()?.more, oops = () => toast("인터넷 연결을 봐 주세요");
  let F = {}, RQ = null, PL = null, ED = null, SEAT = new Set();
  const on = (k) => !!F[k], talks = () => on("reply") || on("photo") || on("poll") || on("place");
  const T = {
    on,
    /** 들어올 때 한 번: 켜진 것, 친구, 자리 알림. */
    async start() {
      F = {};
      if (!M()) return;
      F = await M().flags().catch(() => ({}));
      if (on("friend")) { const r = await M().friends(); if (r.ok) S.fr7 = r.data.map((p) => who(p.id, p.name)); }
      if (on("seat")) { const r = await M().seats(); if (r.ok) SEAT = new Set(r.data); }
    },
    row: (x, id) => { const k = OPEN.get(id), e = k?.ex?.get(x.mid); return e ? extraRow(x, e, who, k.im?.get(e.photo?.path)) : x; },
    /** 새로 온 말들에 덧붙은 것을 받아 온다. */
    async more(id, again) {
      const k = OPEN.get(id);
      if (!talks() || !k) return;
      k.ex ||= new Map(); k.im ||= new Map(); k.asked ||= new Set();
      const ids = k.list.map((m) => m.id).filter((i) => i && (again ? k.ex.get(i)?.poll : !k.asked.has(i))).slice(-100);
      if (!ids.length) return;
      ids.forEach((i) => k.asked.add(i));
      const r = await M().extras(ids).catch(() => null);
      if (!r?.ok) { if (!again) ids.forEach((i) => k.asked.delete(i)); return; }
      for (const [i, e] of r.data) {
        k.ex.set(i, e);
        if (e.photo?.path && !k.im.has(e.photo.path)) { const u = await M().url(e.photo.path); if (u) k.im.set(e.photo.path, u); }
      }
      if (OPEN.get(id) !== k || !r.data.size) return;
      fill(id);
      draw(id);
    },
    /** 톡방 그림: 더하기 단추, 답장 띠, 그림의 이름. */
    room: (h, id) => {
      if (!on("photo") && !on("poll") && !on("place")) h = o.cutBtn(h, "rplus");
      h = h.replace(/(<img src="\/stickers\/[^"]*") alt="사진"/g, '$1 alt="이모티콘"').replace(/aria-label="내 위치"/g, 'aria-label="장소"');
      return RQ?.id === id ? h.replace(/<div class="mo5y ?">/, () => `<div class="mo5y rq"><span class="r7rq"><span><b>${nm(RQ.w)}</b> ${esc(RQ.t)}</span><button class="ib" aria-label="답장 취소" ${a("r7rx")}>${ic("x", 18)}</button></span>`) : h;
    },
    menu: () => (on("reply") ? `<li><button ${a("r7rp")}><span class="f1"><b>답장</b></span></button></li>` : ""),
    /** 보내기: 답장 중이면 답장으로. */
    send: (id, t) => { const q = RQ?.id === id ? RQ : null; RQ = null; if (!q) return o.live().send(id, t); redo(); return M().reply(id, t, q.mid); },
    /** 정모 화면: 고치기(내 정모), 자리 알림(찬 정모). */
    meet: (h, x, i) => {
      if (!on("edit")) h = o.cutBtn(h, "jed", i);
      return on("seat") && !x.off ? h.replace('<button class="k5go" disabled>정원 마감</button>', () => `<button class="k5go ${SEAT.has(x.id) ? "gh" : ""}" aria-pressed="${SEAT.has(x.id)}" ${a("seat9", i)}>${SEAT.has(x.id) ? "자리 알림 취소" : "자리 알림"}</button>`) : h;
    },
    /** 화면을 떠나면 고르다 만 장소와 고치던 정모를 놓는다. */
    leave: () => { if (PL) { Object.assign(NJ, PL.was); PL = null; } },
    /** 저장: 고치는 중이면 true. */
    save: () => {
      if (NJ.ed == null || !ED) return false;
      const patch = meetPatch(ED.was, now9());
      if (!Object.keys(patch).length) { NJ.ed = null; back(); return true; }
      single("medit", async () => {
        const r = await M().edit(ED.id, patch);
        if (!r.ok) return bad(r);
        NJ.ed = null; ED = null;
        await o.meets();
        back();
        toast(r.data.told ? "고친 것을 참가한 사람에게 알렸어요" : "정모를 고쳤어요");
      });
      return true;
    },
    place: () => !!PL,
    /** 장소 보내기의 「여기」. */
    pin: () => {
      if (!PL) return false;
      const { id, was } = PL, label = (NJ.p || "").trim(), at = NJ.at.slice();
      if (PLC.me && !S.gps8 && Math.hypot((at[0] - PLC.me[0]) * 111195, (at[1] - PLC.me[1]) * 88000) < 1) { toast("지도를 밀어 장소를 골라 주세요"); return true; }
      if (label.length < 2) { toast("장소 이름을 골라 주세요"); return true; }
      Object.assign(NJ, was); PL = null;
      back();
      again(id, () => M().place(id, { lat: at[0], lon: at[1], label: label.slice(0, 40) }));
      return true;
    },
  };
  const again = (id, f) => single("talk9", async () => { const r = await f(); if (!r.ok) return bad(r); await OPEN.get(id)?.get(); await T.more(id); draw(id, 1); });
  const now9 = () => ({ title: (NJ.n.trim() || ED.name).slice(0, 40), startsAt: `${iso(dadd(T0, NJ.d))}T${NJ.t}:00+09:00`, km: NJ.G[0].km, paces: [...new Set(NJ.G.map((g) => g.pc))].sort((p, q) => p - q).map((s) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "walkrun")), max: NJ.mx, at: NJ.at.map((v) => +v.toFixed(4)), place: NJ.p.slice(0, 40), hint: NJ.sp.trim() });

  // 답장
  A.r7rp = () => { const id = cur().p.id, m = (MS[id] || [])[+window.MM7]; closeSheet(); if (!m?.mid) return; RQ = { id, mid: m.mid, w: m[0], t: m[1] }; const v = $("#mi").value; redo(); $("#mi").value = v; $("#mi").focus(); };
  A.r7rx = () => { const v = $("#mi").value; RQ = null; redo(); $("#mi").value = v; };

  // 더하기: 켜진 것만
  A.rplus = () => {
    const L = [["photo", "photo", "사진", a("rph")], ["poll", "check", "투표", a("newv")], ["place", "pin", "장소", a("rpk")]].filter(([k]) => on(k));
    sheet(`<div class="p" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding-top:8px;padding-bottom:10px">${L.map(([, i, n, d]) => `<button class="col" style="align-items:center;gap:8px" ${d}><span style="width:60px;height:60px;border-radius:24px;background:var(--sf);display:grid;place-items:center">${ic(i, 26)}</span><b class="s14">${n}</b></button>`).join("")}</div>`);
  };
  A.rph = () => {
    const id = cur().p.id, f = document.createElement("input");
    f.type = "file";
    f.accept = "image/*";
    f.onchange = () => {
      const file = f.files?.[0];
      closeSheet();
      if (file) again(id, async () => { const p = await shrink(file).catch(() => null); return p ? M().photo(id, p) : { ok: false, code: "PHOTO_TOO_BIG", text: "이 사진은 보낼 수 없어요" }; });
    };
    f.click();
  };
  A.newv = () => {
    const id = cur().p.id, f = (k, p) => `<input id="${k}" aria-label="${p}" placeholder="${p}" maxlength="${k === "vq" ? 60 : 30}" style="width:100%;height:52px;border-radius:min(18px,var(--r));background:var(--sf);padding:0 16px;margin-bottom:8px">`;
    sheet(`<div class="p"><h2 class="h2">투표 만들기</h2>${f("vq", "투표 제목")}<div style="height:8px"></div>${f("v1", "항목 1")}${f("v2", "항목 2")}${f("v3", "항목 3 (선택)")}<button class="btn go" style="margin-top:8px" ${a("newv2", id)}>투표 올리기</button></div>`);
    $("#vq").focus({ preventScroll: true });
  };
  A.newv2 = (id) => {
    const g = (k) => $("#" + k).value.trim();
    for (const k of ["vq", "v1", "v2"]) if (!g(k)) return $("#" + k).focus();
    const q = g("vq"), O = ["v1", "v2", "v3"].map(g).filter(Boolean);
    closeSheet();
    again(id, () => M().poll(id, q, O));
  };
  A.vt = (id, mi, i) => {
    const m = MS[id]?.[mi], k = OPEN.get(id);
    if (!m?.mid || !on("poll")) return;
    if (m[1].off) return toast("끝난 투표예요");
    single("vote", async () => {
      const r = await M().vote(m.mid, m[1].my === +i ? [] : [+i + 1]);
      if (!r.ok) return bad(r);
      k.ex.set(m.mid, { ...k.ex.get(m.mid), poll: r.data });
      fill(id);
      draw(id);
    });
  };
  // 지도는 내 자리에서 열되(점도 내 자리에), 보내는 것은 지도에서 고른 장소뿐이다: 옮기거나 찾아서 고르기 전에는 안 보낸다(약관: 톡으로 보낸 장소는 내 위치가 아님).
  A.rpk = () => { const id = cur().p.id; closeSheet(); PL = { id, was: { p: NJ.p, at: NJ.at, sp: NJ.sp } }; Object.assign(NJ, { p: "", at: HERE.slice(0, 2), sp: "" }); go("pinm", {}, { full: 1, up: 1 }); };

  // 정모 고치기
  A.jed = (i) => {
    const x = JM[i];
    if (!on("edit") || !x?.mine) return;
    Object.assign(NJ, { p: x.p, at: (x.at || HERE).slice(0, 2), sp: x.sp || "", d: x.d, t: x.t, G: (x.P?.length ? x.P : [390]).map((pc) => ({ km: +x.km || 5, pc })), mx: x.mx, n: x.n, ed: +i, gi: 0 });
    ED = { id: x.id, name: x.n };
    ED.was = now9();
    go("mkjm", {}, { full: 1, up: 1 });
  };
  A.seat9 = (i) => single("seat", async () => {
    const x = JM[i], r = await M().seat(x.id, !SEAT.has(x.id));
    if (!r.ok) return bad(r);
    r.data ? SEAT.add(x.id) : SEAT.delete(x.id);
    redo();
    toast(r.data ? "자리가 나면 알려 드려요" : "자리 알림을 취소했어요");
  });

  // 친구
  A.u7f = (w) => single("friend", async () => {
    w = +w;
    const has = S.fr7.includes(w), id = PP[w]?.[2];
    if (!id) return;
    const r = await M().friend(id, !has).catch(() => null);
    if (!r) return oops();
    if (!r.ok) return bad(r);
    S.fr7 = has ? S.fr7.filter((x) => x !== w) : [...S.fr7, w];
    closeSheet();
    toast(has ? "친구에서 삭제했어요" : `${nm(w)}님을 친구로 추가했어요`);
    redo();
  });
  return T;
};
