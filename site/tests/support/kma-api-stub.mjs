// scripts/kma-forecast.mjs 시험용: 시계를 STUB_NOW 로 돌리고 fetch 를 기상청 답 모양으로 바꾼다.
// 단기: 02~14시 발표는 +3일, 17~23시 발표는 +4일까지(마지막 하루는 3시간 간격 · 등급 번호). 중기: 18시 발표만, +5 ~ +10일, 최근 24시간 것만.
// STUB_MODE: ok | nolive(지난 파일 못 읽음) | denied(기온 승인 안 됨) | midlate(오늘 18시 발표가 아직 없음) | shortlate(최근 단기 발표가 비어 있음). STUB_LIVE = 지금 사이트의 kma-mid 폴더.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
const NOW = Date.parse(process.env.STUB_NOW), mode = process.env.STUB_MODE;
Date.now = () => NOW;
const day = (ymd, n) => new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8) + n)).toISOString().slice(0, 10).replace(/-/g, "");
const reply = (item) => new Response(JSON.stringify({ response: { header: { resultCode: item ? "00" : "03", resultMsg: item ? "NORMAL_SERVICE" : "NO_DATA" }, body: item ? { items: { item } } : undefined } }));
globalThis.fetch = async (input) => {
  const url = new URL(input), q = url.searchParams, op = url.pathname.split("/").pop();
  appendFileSync(process.env.STUB_LOG, `${url.hostname === "robom.kr" ? "live" : op} ${q.get("regId") ?? ""} ${q.get("tmFc") ?? ""}\n`);
  if (url.hostname === "robom.kr") {
    if (mode === "nolive") throw new Error("연결 끊김");
    const file = join(process.env.STUB_LIVE, op);
    return existsSync(file) ? new Response(readFileSync(file)) : new Response("", { status: 404 });
  }
  if (op === "getVilageFcst") {
    const date = q.get("base_date"), h0 = Number(q.get("base_time").slice(0, 2)), yesterday = day(new Date(NOW + 9 * 3_600_000).toISOString().slice(0, 10).replace(/-/g, ""), -1);
    if (mode === "shortlate" && !(date === yesterday && h0 === 23)) return reply(null);
    const last = h0 >= 17 ? 4 : 3, items = [];
    for (let n = 0; n <= last + 1; n += 1) for (let h = 0; h < 24; h += 1) {
      if ((n === 0 && h <= h0) || (n === last && h % 3) || (n > last && h)) continue;
      const far = n > last || (n === last && h > 0);
      for (const [category, fcstValue] of [["TMP", "3"], ["REH", "50"], ["WSD", far ? "2" : "4.2"], ["POP", "20"], ["PCP", far ? "2" : "강수없음"], ["SNO", "적설없음"], ["SKY", "1"], ["PTY", "0"]]) items.push({ fcstDate: day(date, n), fcstTime: `${String(h).padStart(2, "0")}00`, category, fcstValue });
    }
    return reply(items);
  }
  const tmFc = q.get("tmFc"), at = Date.parse(`${tmFc.slice(0, 4)}-${tmFc.slice(4, 6)}-${tmFc.slice(6, 8)}T${tmFc.slice(8, 10)}:00:00+09:00`);
  if (op === "getMidTa" && mode === "denied") return new Response(`<OpenAPI_ServiceResponse><cmmMsgHeader><returnAuthMsg>SERVICE_ACCESS_DENIED_ERROR ${url}</returnAuthMsg><returnReasonCode>20</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>`);
  if (!tmFc.endsWith("1800") || at > NOW || NOW - at > 24 * 3_600_000 || (mode === "midlate" && NOW - at < 4 * 3_600_000)) return reply(null);
  const item = { regId: q.get("regId") };
  for (let n = 5; n <= 10; n += 1) {
    if (op === "getMidTa") Object.assign(item, { [`taMin${n}`]: -n, [`taMax${n}`]: n });
    else if (n < 8) Object.assign(item, { [`rnSt${n}Am`]: 10, [`rnSt${n}Pm`]: 30, [`wf${n}Am`]: "맑음", [`wf${n}Pm`]: "흐림" });
    else Object.assign(item, { [`rnSt${n}`]: 40, [`wf${n}`]: "구름많음" });
  }
  return reply([item]);
};
