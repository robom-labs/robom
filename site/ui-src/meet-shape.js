// 서버의 정모, 톡방, 톡, 글, 댓글을 새 휴대폰 화면(ui/js/mt207.js, mo5.js)이 읽는 꼴로 바꾼다. 바꿈은 모두 여기 한 곳에서.
// 화면 이름을 부르지 않는 순수한 셈만 둔다(tests/new-ui-meet-shape.test.mjs). 서버에 없는 값은 지어내지 않고 비운다.

/** 정모의 지역과 자리. 찾기는 시도(sd)와 시군구(gu), 거리는 ll 로 셈한다. 핀이 없으면 그 시군구 가운데(지도 핀은 그리지 않게 at 은 비워 둔다). */
export const meetSpot = (m, here) => ({ sd: m.sd || "", gu: m.gu || "", ll: m.at || m.mid || here });

/** 찾기에 나올 톡방 한 줄: [이름, 갈래, 시도, 시군구, 인원, 마지막 말에서 몇 분, 마지막 말, 방 id]. 말이 없던 방의 시각은 null. */
const KIND = { dong: "동네", race: "대회" };
export const findRow = (r, safe, now) => [safe(r.title) || "톡방", KIND[r.kind] || "", r.sd || "", r.gu || "", r.count, r.at ? Math.max(0, Math.floor((now - r.at) / 6e4)) : null, safe(r.last), r.id];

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
