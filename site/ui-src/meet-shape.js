// 서버의 정모, 톡방, 톡, 글, 댓글을 새 휴대폰 화면(ui/js/mt207.js, mo5.js)이 읽는 꼴로 바꾼다. 바꿈은 모두 여기 한 곳에서.
// 화면 이름을 부르지 않는 순수한 셈만 둔다(tests/new-ui-meet-shape.test.mjs). 서버에 없는 값은 지어내지 않고 비운다.

/** 정모의 지역과 자리. 찾기는 시도(sd)와 시군구(gu), 거리는 ll 로 셈한다. 핀이 없으면 그 시군구 가운데(지도 핀은 그리지 않게 at 은 비워 둔다). */
export const meetSpot = (m, here) => ({ sd: m.sd || "", gu: m.gu || "", ll: m.at || m.mid || here });

/** 찾기에 나올 톡방 한 줄: [이름, 갈래, 시도, 시군구, 인원, 마지막 말에서 몇 분, 마지막 말, 방 id]. 말이 없던 방의 시각은 null. */
const KIND = { dong: "동네", race: "대회", crew: "크루" };
export const findRow = (r, safe, now) => [safe(r.title) || "톡방", KIND[r.kind] || "", r.sd || "", r.gu || "", r.count, r.at ? Math.max(0, Math.floor((now - r.at) / 6e4)) : null, safe(r.last), r.id];

/** 정모의 가장 적은 인원과 정원(약관 제14조). */
export const MEET_MIN = 3;
export const meetCap = (n) => Math.max(4, Math.min(30, Math.round(+n) || 4));

/** 고른 자리에서 가까운 로봄 장소 [이름, 위도, 경도, 번호, km]. 정모는 이 목록의 공공장소에서만 모인다(약관 제14조). */
export const nearSpots = (list, at, n = 5) => list.filter((s) => s[3]).map((s) => [s[0], s[1], s[2], s[3], Math.hypot((s[1] - at[0]) * 111.2, (s[2] - at[1]) * 111.2 * Math.cos((at[0] * Math.PI) / 180))]).sort((p, q) => p[4] - q[4]).slice(0, n);
/** 고른 자리가 목록의 장소면 그 장소(120m 안, 이름이 같은 곳 먼저), 아니면 null. */
export const spotAt = (list, at, name) => { const near = nearSpots(list, at).filter((s) => s[4] <= 0.12); return near.find((s) => s[0] === name) || near[0] || null; };

/** 핀이 그 장소에 있는지(30m 안). 아니면 말없이 바꾸지 않고 핀을 먼저 그곳으로 옮긴다(569). */
export const onSpot = (s) => !!s && s[4] <= 0.03;
/** 「석촌호수로」, 「한강공원으로」. 한글로 안 끝나면 「로」. */
export const toward = (n) => { const c = n.charCodeAt(n.length - 1) - 44032, j = c >= 0 && c < 11172 ? c % 28 : 0; return n + (j && j !== 8 ? "으로" : "로"); };
/** 아무 곳이나 되는 날(약관의 MEET_PLACE_NOTICE) 전에만 이름 아래에 나온다. */
export const PIN_SOON = "1월 5일부터 찍은 곳에서 그대로 모여요";

/** 톡 한 줄 [누구, 글, 때, 그림]. 다섯째 칸은 새 화면에서 답장 자리라 비우고, 글 번호는 mid 에 둔다. */
export const talkRow = (row) => { const x = row.slice(0, 4); x.mid = row[4]; x.at = row.at; x.src = row.src; return x; };

/** 댓글 [누구, 글, 답글들]. 서버에는 답글과 댓글 좋아요가 없다. */
export const commentRow = (c) => { const x = [c[0], c[1], []]; x.id = c[2]; return x; };

/** 응원 수: 화면이 내 응원을 따로 더하므로 뺀 수를 준다. */
export const othersCheer = (total, mine) => Math.max(0, total - (mine ? 1 : 0));

/** 거리를 안 정한 정모("자유"). 화면은 수로 여겨 뒤에 km 를 붙인다. */
export const freeKm = (h) => h.replace(/<b>자유km<\/b>거리/g, "<b>자유</b>거리").replace(/(?:NaN|자유)km/g, "거리 자유");

/** 톡 한 줄에 덧붙은 것(답장, 사진, 투표, 위치)을 화면의 꼴로. 투표 수는 화면이 내 것을 따로 더하므로 뺀 수를 준다. who 는 회원 번호를 화면의 사람으로. */
export const extraRow = (x, e, who, url) => {
  if (!e) return x;
  if (e.poll) {
    const my = e.poll.me.length ? e.poll.me[0] - 1 : null, v = ["vote", { q: e.poll.q, o: e.poll.o.map((t, i) => [t, (e.poll.n[i] || 0) - (i === my ? 1 : 0)]), my, me: x[0] === "me" ? 1 : 0, off: e.poll.closed }];
    return Object.assign(v, { mid: x.mid, at: x.at, src: x.src });
  }
  if (e.reply) x[4] = [e.reply.user_id ? who(e.reply.user_id) : "", e.reply.body];
  if (e.place) x[3] = { at: [e.place.lat, e.place.lon], n: e.place.label };
  if (e.photo) { if (e.photo.held) x[1] = "신고를 받아 가린 사진"; else if (e.photo.gone) x[1] = "90일이 지나 지운 사진"; else if (url) x[3] = { im: url, ph: 1 }; }
  return x;
};

/** 고친 정모에서 바뀐 칸만. was 와 now 는 { title, startsAt, km, paces, max, at, place, hint }. */
export const meetPatch = (was, now) => {
  const p = {}, same = (k) => JSON.stringify(was[k]) === JSON.stringify(now[k]);
  if (!same("title")) p.title = now.title;
  if (!same("startsAt")) p.starts_at = now.startsAt;
  if (!same("km")) p.distance_m = Math.round(now.km * 1000);
  if (!same("paces")) p.pace_groups = now.paces;
  if (!same("max")) p.capacity = now.max;
  if (!same("at") || !same("place") || !same("hint")) p.pin = { lat: now.at[0], lon: now.at[1], label: now.place, hint: now.hint || null };
  return p;
};

/** 정모 지도의 첫 자리: 화면 원본은 내 위치(here)에서 연다. 안 움직이고 정하면 그 자리가 모두에게 보이므로 동네 가운데(mid)에서 연다. */
export const openAt = (at, here, mid) => (mid && at[0] === here[0] && at[1] === here[1] ? mid : at).slice();
