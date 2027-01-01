// 정모 자리의 이름: 우리 지도 자료가 아는 곳(아파트와 동, 건물, 공원, 역, 코스. ui-src/meet-near.js)이면 그대로 두고, 「○○동, ○○역 근처」뿐일 때만 네이버의 건물 이름을, 그것도 없으면 그 자리의 짧은 주소를 쓴다(말씀 530).
// 네이버에 묻는 것은 live.naverName(lib/site.ts 의 MEET_NAVER_NAME_ON)이 켜진 뒤, 사람이 지도에서 직접 고른 자리만. 내 위치는 묻지 않는다.
import { addressOf } from "./meet-addr.js";

/** 우리 자료의 이름이 「어디 근처」나 동 이름뿐인지. */
export const vague = (name) => !name || / 근처$|에서 [\d.]+k?m$|^(지도에서 고른 곳|고른 자리)$|^[가-힣\d.·,]+(동|읍|면|리|가)$/.test(name);
/** 집이나 숙소의 이름. 그 안이 아니라 「앞」에서 모인다(약관 제14조). */
export const homeLike = (name) => /아파트|빌라|맨션|주택|오피스텔|원룸|고시원|기숙사|생활관|호텔|모텔|펜션|여관|여인숙|민박|게스트하우스|리조트|콘도|타운하우스|마을$|단지$|\d+동$|래미안|힐스테이트|자이$|푸르지오|캐슬|편한세상|더샵|아이파크|센트레빌|팰리스|레지던스/.test(name);
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos((a[0] * Math.PI) / 180));
const call = (service, name, options) => new Promise((done) => service[name](options, (status, answer) => done(status === service.Status.OK || status === 200 ? answer?.v2 : null)));

/** 주소 찾기(Service)는 지도보다 조금 늦게 실린다. 올 때까지 잠깐 기다린다. */
export const withService = async (maps) => { for (let n = 0; n < 14 && !maps.Service; n++) await new Promise((done) => setTimeout(done, 100)); return maps; };

/** 그 자리 건물의 이름. 없거나 60m 밖의 건물이면 짧은 주소(「연무장길 12 앞」), 집이나 숙소면 「○○ 앞」. 넓은 땅은 멀리 있는 건물의 이름이 와서 거리를 한 번 더 본다. */
export async function buildingName(maps, at) {
  const service = maps?.Service;
  if (!service) return "";
  const spot = at.map((v) => +v.toFixed(4)); // 약 10m 로 줄인 자리만 보낸다
  const found = await call(service, "reverseGeocode", { coords: new maps.LatLng(spot[0], spot[1]), orders: "roadaddr,addr" });
  const addr = addressOf(found), road = (found?.results || []).find((r) => r.name === "roadaddr"), land = road?.land, name = (land?.addition0?.value || "").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 30) return addr;
  const { area1, area2, area3 } = road.region, town = /[읍면]$/.test(area3?.name || "") ? area3.name : "";
  const where = await call(service, "geocode", { query: [area1?.name, area2?.name, town, land.name, land.number1 + (land.number2 ? `-${land.number2}` : "")].filter(Boolean).join(" ") });
  const hit = where?.addresses?.[0];
  return hit && km(spot, [+hit.y, +hit.x]) <= 0.06 ? name + (homeLike(name) ? " 앞" : "") : addr;
}

/** 핀이 0.6초 멈추면 한 번 묻는다. 1.5초 안에 못 받았거나 그사이 핀이나 이름이 바뀌었으면 버린다. */
export function nameAsker({ load, wait = 600, limit = 1500, most = 30 }) {
  let timer = 0, turn = 0, used = 0, last = null;
  const stop = () => { clearTimeout(timer); turn += 1; };
  const ask = (at, put) => {
    stop();
    if (last && km(last.at, at) < 0.01) { if (last.name) put(last.name); return; }
    if (used >= most) return;
    const mine = turn;
    timer = setTimeout(async () => {
      used += 1;
      let late;
      const name = await Promise.race([load().then((maps) => buildingName(maps, at)).catch(() => ""), new Promise((done) => { late = setTimeout(done, limit, null); })]);
      clearTimeout(late);
      if (name === null || mine !== turn) return;
      last = { at: at.slice(), name };
      if (name) put(name);
    }, wait);
  };
  return { ask, stop };
}
