// scripts/air-forecast.mjs 시험용: fetch 를 공공데이터포털 문서의 답 모양으로 바꾼다. AIR_STUB = ok | noair | nouv | keyerr | dawn
const mode = process.env.AIR_STUB;
const kst = (ms) => new Date(Date.now() + 9 * 3_600_000 + ms).toISOString();
const stamp = (h) => `${kst(-h * 3_600_000).slice(0, 10)} ${kst(-h * 3_600_000).slice(11, 13)}:00`;
const day = (n) => kst(n * 86_400_000).slice(0, 10);
const ZONES = ["서울", "제주", "전남", "전북", "광주", "경남", "경북", "울산", "대구", "부산", "충남", "충북", "세종", "대전", "영동", "영서", "경기남부", "경기북부", "인천"];
const body = (b) => new Response(JSON.stringify({ response: { header: { resultCode: "00", resultMsg: "NORMAL_CODE" }, body: b } }));
const row = (stationName, sidoName, pm10Value, pm25Value, h = 0, extra = {}) => ({ stationName, sidoName, mangName: "도시대기", dataTime: stamp(h), pm10Value, pm25Value, pm10Flag: null, pm25Flag: null, ...extra });
globalThis.fetch = async (input) => {
  const url = new URL(input), q = url.searchParams;
  console.log(`CALL ${url.pathname.split("/").pop()} ${q.get("searchDate") ?? q.get("time") ?? q.get("sidoName")} ${q.get("pageNo")}`);
  if (!q.get("serviceKey")) throw new Error("열쇠 없음");
  if (mode === "keyerr") return new Response(`<OpenAPI_ServiceResponse><cmmMsgHeader><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR serviceKey=${q.get("serviceKey")}</returnAuthMsg></cmmMsgHeader></OpenAPI_ServiceResponse>`);
  if (url.pathname.endsWith("getCtprvnRltmMesureDnsty")) {
    if (mode === "noair") throw new Error(`연결 끊김 ${url}`);
    return body({ totalCount: 5, items: [row("강남구", "서울", "42", "19"), row("서초구", "서울", "-", "-", 0, { pm10Flag: "점검및교정", pm25Flag: "점검및교정" }), row("송파구", "서울", "88", "37", 5), row("북한산", "서울", "10", "5"), row("건국동", "광주", "12", "9")] });
  }
  if (url.pathname.endsWith("getMinuDustFrcstDspth")) {
    if (mode === "noair") throw new Error(`연결 끊김 ${url}`);
    if (mode === "dawn" && q.get("searchDate") === day(0)) return body({ totalCount: 0, items: [] });
    const f = (informCode, at, grade, hour = "05") => ({ informCode, informData: day(at), dataTime: `${q.get("searchDate")} ${hour}시 발표`, informGrade: ZONES.map((z) => `${z} : ${grade}`).join(",") });
    return body({ totalCount: 5, items: [f("PM25", 0, "나쁨", "11"), f("PM10", 0, "보통"), f("PM25", 0, "보통"), f("PM10", 1, "좋음"), f("PM25", 1, "매우나쁨"), f("O3", 0, "나쁨")] });
  }
  if (mode === "nouv") return new Response(JSON.stringify({ response: { header: { resultCode: "03", resultMsg: "NO_DATA" } } }));
  const h = Object.fromEntries(Array.from({ length: 26 }, (_, i) => [`h${i * 3}`, i % 8 === 2 ? "3" : i > 20 ? "" : "0"]));
  return body({ dataType: "JSON", totalCount: 2, items: { item: [{ code: "A07_2", areaNo: "1168000000", date: q.get("time"), ...h }, { code: "A07_2", areaNo: "2600000000", date: q.get("time"), ...h }] } });
};
