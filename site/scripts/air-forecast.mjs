// 대기질(에어코리아)과 자외선 지수(기상청)를 배포할 때 받아 정적 파일 하나(public/weather-data/air.json)로 만든다.
// 열쇠는 kma-forecast.mjs 와 같은 DATA_GO_KR_SERVICE_KEY(공공데이터포털 Decoding 키)이고, 값은 어디에도 찍지 않는다.
//   node --experimental-strip-types scripts/air-forecast.mjs   (받는 곳: AIR_OUT, 기본 public/weather-data/air.json)
// 날씨와 따로 돈다: 무엇이 실패해도 0으로 끝나고, 받은 것만 넣는다(못 받은 것은 빈 채로 → 화면은 그 칸을 숨긴다).
// 호출 수(한 번에): 측정 1~2 + 예보통보 1~2 = 에어코리아 많아야 4번(다시 해도 12번), 자외선 4~8번.
//   하루 한도(개발 계정): 에어코리아 500번, 생활기상지수 10,000번. 3시간마다 = 에어코리아 하루 32번(다 실패해 되풀이해도 96번).
// 출처: 한국환경공단 에어코리아(공공누리 제3유형: 출처 표시 · 변경 금지 → 값과 등급을 받은 그대로 쓴다), 기상청 생활기상지수.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { toOutlook, toStations, toUv } from "../lib/weather/air.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = resolve(root, process.env.AIR_OUT ?? "public/weather-data/air.json");
const KEY = process.env.DATA_GO_KR_SERVICE_KEY ?? "";
const AIR = "https://apis.data.go.kr/B552584/ArpltnInforInqireSvc";
const UV = "https://apis.data.go.kr/1360000/LivingWthrIdxServiceV5/getUVIdxV5";
// 2026-07 에 바뀐 시 · 군 · 구: 생활기상지수가 아직 옛 코드로 줄 수 있어 새 코드 다음에 찾아본다.
const OLD_CODES = {
  "인천 제물포구": ["28140", "28110"], "인천 영종구": ["28110"], "인천 서해구": ["28260"], "인천 검단구": ["28260"],
  "전남광주 동구": ["29110"], "전남광주 서구": ["29140"], "전남광주 남구": ["29155"], "전남광주 북구": ["29170"], "전남광주 광산구": ["29200"],
  ...Object.fromEntries(Object.entries({ 목포시: 110, 여수시: 130, 순천시: 150, 나주시: 170, 광양시: 230, 담양군: 710, 곡성군: 720, 구례군: 730, 고흥군: 770, 보성군: 780, 화순군: 790, 장흥군: 800, 강진군: 810, 해남군: 820, 영암군: 830, 무안군: 840, 함평군: 860, 영광군: 870, 장성군: 880, 완도군: 890, 진도군: 900, 신안군: 910 }).map(([name, n]) => [`전남광주 ${name}`, [`46${n}`]])),
};
const calls = { air: 0, uv: 0 };
const hide = (s) => String(s).replace(/serviceKey=[^&\s]+/gi, "serviceKey=***").replaceAll(KEY, "***").replaceAll(encodeURIComponent(KEY), "***").slice(0, 160);

/** 답의 body. 자료 없음(03)은 null. 열쇠 · 한도 오류는 XML 로 와서 JSON 읽기에서 실패한다. */
async function ask(kind, url, params) {
  const q = new URLSearchParams({ serviceKey: KEY, ...params });
  for (let attempt = 1; ; attempt += 1) {
    calls[kind] += 1;
    try {
      const response = await fetch(`${url}?${q}`, { signal: AbortSignal.timeout(30_000) });
      const { response: r } = JSON.parse(await response.text());
      const code = r?.header?.resultCode;
      if (code === "03") return null;
      if (code !== "00") throw new Error(`resultCode ${code} ${r?.header?.resultMsg ?? ""}`);
      return r.body;
    } catch (error) {
      if (attempt === 3) throw new Error(hide(error?.message ?? error));
      await new Promise((done) => setTimeout(done, Number(process.env.AIR_RETRY_MS ?? 1500) * attempt));
    }
  }
}
/** items 가 배열이거나 { item: [] } 이거나 하나일 때 모두. */
const list = (body) => { const items = body?.items?.item ?? body?.items ?? []; return Array.isArray(items) ? items : items ? [items] : []; };
async function pages(kind, url, params, size, most) {
  const rows = [];
  for (let page = 1; page <= most; page += 1) {
    const body = await ask(kind, url, { ...params, pageNo: String(page), numOfRows: String(size) });
    const got = list(body);
    rows.push(...got);
    if (!got.length || rows.length >= Number(body?.totalCount ?? 0)) break;
  }
  return rows;
}

const now = Date.now();
/** 한국 날짜 "YYYY-MM-DD"(n일 뒤) */
const day = (n) => new Date(now + 9 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);

async function stations() {
  const places = JSON.parse(await readFile(resolve(root, "data/air-stations.json"), "utf8")).s;
  const rows = await pages("air", `${AIR}/getCtprvnRltmMesureDnsty`, { returnType: "json", sidoName: "전국", ver: "1.3" }, 1000, 2);
  const known = new Set(places.map((p) => p[0]));
  const got = toStations(rows, places, now);
  console.log(`air-forecast: 측정소 ${rows.length}곳 받음 → 값이 있고 자리를 아는 ${got.length}곳(표에 없는 이름 ${rows.filter((r) => !known.has(r.stationName)).length}곳)`);
  if (rows.length && !got.length) throw new Error("쓸 수 있는 측정값이 하나도 없음");
  return got;
}
async function outlook() {
  const days = [day(0), day(1)];
  const read = async (searchDate) => list(await ask("air", `${AIR}/getMinuDustFrcstDspth`, { returnType: "json", searchDate, numOfRows: "100", pageNo: "1" }));
  // 하루 네 번(05 · 11 · 17 · 23시) 발표. 새벽에는 오늘 발표가 아직 없으니 어제 것도 본다.
  const today = await read(day(0));
  const got = toOutlook(today, days);
  const all = days.every((d) => Object.values(got[d] ?? {}).some(([a, b]) => a !== null && b !== null)) ? got : toOutlook([...(await read(day(-1))), ...today], days);
  if (!Object.keys(all).length) throw new Error("오늘 · 내일 예보 등급이 없음");
  return all;
}
async function uv() {
  const { sgg } = JSON.parse(await readFile(resolve(root, "public/geo/dongs-v1.json"), "utf8"));
  const areas = {};
  for (const [key, , code] of sgg) (areas[key] ??= []).push(code);
  // 새 코드 → 그 코드가 든 시(구가 있는 시) → 옛 코드
  for (const [key, codes] of Object.entries(areas)) areas[key] = [...new Set([...codes, ...codes.map((c) => `${c.slice(0, 4)}0`), ...(OLD_CODES[key] ?? [])])];
  // 06시 · 18시 발표. 막 바뀐 때는 자료가 없을 수 있어 바로 앞 발표도 본다.
  const kst = new Date(now + 9 * 3_600_000 - 30 * 60_000), hour = kst.getUTCHours();
  const base = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), hour >= 18 ? 18 : hour >= 6 ? 6 : -6);
  for (const back of [0, 12]) {
    const time = new Date(base - back * 3_600_000).toISOString().slice(0, 13).replace(/[-T]/g, "");
    const table = toUv(await pages("uv", UV, { dataType: "JSON", areaNo: "", time }, 1000, 6), areas);
    if (table) return table;
  }
  throw new Error("자외선 자료가 없음");
}

if (!KEY) {
  console.log("air-forecast: DATA_GO_KR_SERVICE_KEY 없음 → 대기질 파일을 만들지 않음(화면은 그 칸을 숨김).");
} else {
  // 하나가 오래 걸려도 나머지는 넣는다(배포 단계의 시간 한도 6분 안).
  const within = (job) => Promise.race([job, new Promise((_, no) => setTimeout(() => no(new Error("시간 넘김")), 180_000).unref())]);
  const [s, o, u] = (await Promise.allSettled([stations(), outlook(), uv()].map(within))).map((r, i) => {
    if (r.status === "fulfilled") return r.value;
    console.log(`::warning::air-forecast: ${["측정값", "예보 등급", "자외선"][i]} 못 받음 — ${hide(r.reason?.message ?? r.reason)}`);
    return null;
  });
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify({ v: 1, fetchedAt: now, stations: s ?? [], outlook: o ?? {}, uv: u }));
  console.log(`air-forecast: 측정소 ${s?.length ?? 0}곳 · 예보 ${Object.keys(o ?? {}).join(", ") || "없음"} · 자외선 동네 ${Object.keys(u?.at ?? {}).length}곳, 호출 에어코리아 ${calls.air}번 · 자외선 ${calls.uv}번`);
  process.exit(0); // 시간을 넘긴 받기가 남아 있어도 끝낸다
}
