// 새 대회 찾기: 이름만 다른 같은 대회가 두 번 들어가지 않는지, 다른 대회를 같다고 하지 않는지 지킨다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { alreadyNoted, CALENDARS, NEVER_OPEN, cityMap, confirms, dueToday, gather, LISTS, officialLink, placeFrom } from "../../race-factory/factory/find-new.mjs";
import { findSame, ownHosts, sameRace } from "../../race-factory/factory/same.mjs";

const races = JSON.parse(await readFile(new URL("../../race-factory/races-2027.json", import.meta.url), "utf8"));
const hosts = ownHosts(races);

// 같은 날 같은 곳에서 같은 주최가 따로 여는 대회(진짜로 둘). 그 밖의 것이 걸리면 한 대회가 두 번 들어간 것이다:
// race-factory/batches/_fixes.json 의 same_as 로 하나로 합친다. 정말 다른 대회면 자료에 "different_from": ["<다른 대회 id>"] 를 적는다.
const DIFFERENT = new Set([
  // "노을"과 "투데이(토)": 전마협이 2/20 무심천에서 따로 여는 두 대회
  "2027-02-20 전국마라톤협회 청주시",
]);
// 전부터 두 번 들어 있던 것. 하나로 합치면 이 줄도 뺀다.
const OLD_TWINS = new Set(["yeosu-jindallae-trail-race+yeosu-yeongchwisan-azalea-trail-race", "cool-valley-trail-race+jangsu-coolvalley-trail-race"]);

test("우리 자료에 같은 대회가 두 번 들어 있지 않다", () => {
  const twins = [];
  for (let one = 0; one < races.length; one += 1) for (let two = one + 1; two < races.length; two += 1) {
    const [a, b] = [races[one], races[two]];
    if (sameRace(a, b, hosts) !== "same") continue;
    if (OLD_TWINS.has([a.id, b.id].sort().join("+")) || DIFFERENT.has(`${a.date} ${a.organizer} ${a.city}`)) continue;
    if (a.different_from?.includes(b.id) || b.different_from?.includes(a.id)) continue;
    twins.push(`${a.id} = ${b.id}`);
  }
  assert.deepEqual(twins, []);
});

test("우리 대회를 모두 목록 쪽처럼 바꿔 적어도 새 대회로 나오지 않는다", () => {
  const disguise = [
    (name) => `2027 ${name.replace(/^20\d\d\s*/, "")}`,
    (name) => name.replace(/제\s*\d+\s*회\s*/g, "").replace(/마라톤\s*대회|마라톤/g, "런"),
    (name) => `제99회 ${name.replace(/제\s*\d+\s*회\s*/g, "")}`,
    (name) => name.replace(/\s+/g, ""),
    (name) => name.replace(/\([^)]*\)/g, "").replace(/대회$/, "").trim(),
  ];
  const missed = [];
  for (const race of races) for (const [at, change] of disguise.entries()) {
    const listed = { name: change(race.name), date: race.date, sido: race.sido, city: race.city, venue: null, organizer: null, official_url: null };
    if (findSame(listed, races, hosts).verdict === "no") missed.push(`${at} ${race.id}`);
  }
  // 우리 자료에 날짜가 없는데 목록에는 날짜가 나온 대회(공식 주소도 같음)
  for (const race of races.filter((one) => !one.date)) for (const change of [disguise[0], disguise[2], disguise[3]]) {
    if (findSame({ name: change(race.name), date: "2027-10-10", sido: race.sido, city: race.city, official_url: race.official_url }, races, hosts).verdict === "no") missed.push(`날짜 ${race.id}`);
  }
  assert.deepEqual(missed, []);
  // 이름이 아주 달라도 날짜 · 고장 · 주최가 같으면 같은 대회
  const lost = races.filter((race) => race.date && race.organizer && race.city && findSame({ name: "전혀 다른 이름", date: race.date, sido: race.sido, city: race.city, organizer: race.organizer }, races, hosts).verdict === "no").map((race) => race.id);
  assert.deepEqual(lost, []);
});

test("목록마다 이름이 다른 같은 대회(진짜 있던 예)를 알아본다", () => {
  const day = (date, name, more) => ({ date, name, ...more });
  const incheon = { sido: "인천" };
  const twins = [
    [day("2027-03-01", "3·1절 108주년 기념 마라톤", incheon), day("2027-03-01", "3.1절 기념 인천마라톤대회 (단축마라톤)", { sido: "인천", city: "연수구" })],
    [day("2027-02-20", "제3회 희망 청춘 런", { sido: "서울", organizer: "중소자영업총연합회" }), day("2027-02-20", "2027 낭만러너마라톤", { organizer: "(사)중소자영업총연합회" })],
    [day("2027-03-28", "제34회 315마라톤", { sido: "경남" }), day("2027-03-28", "제34회 3.15 마라톤", { sido: "경남", city: "창원시" })],
    [day("2027-04-24", "2027 KOREA 50K (동두천DDC)", { sido: "경기", city: "동두천시" }), day("2027-04-24", "KOREA 50K 동두천", { sido: "경기", city: "동두천시" })],
    [day("2027-02-27", "런텐 세종 전국 10K 대회", { sido: "세종" }), day("2027-02-27", "JUST RUN10 세종 상반기", { sido: "세종" })],
    [day("2027-09-02", "제25회 북.도.사.수.불 trailwalker", {}), day("2027-09-05", "북·도·사·수·불 트레일워커 (불수사도북)", { sido: "서울", city: "은평구" })],
    [day("2027-05-22", "2027 금강울트라마라톤", {}), day("2027-05-22", "충청권 4개 시도 순회 2027 금강울트라마라톤", { sido: "세종" })],
    [day("2027-04-09", "2027 파타고니아 제주국제트레일러닝", { sido: "제주" }), day("2027-04-08", "2027 파타고니아 제주국제트레일러닝", { sido: "제주", city: "서귀포시" })],
  ];
  // 우리 자료에는 날짜가 없고 이름도 다르게 적혔던 것
  twins.push([day("2027-04-24", "2027 KOREA 50K (동두천DDC)", { sido: "경기", city: "동두천시", official_url: "http://korea50k.com/" }), day(null, "KOREA 50K 동두천", { sido: "경기", city: "동두천시", official_url: "https://www.korea50k.com/" })]);
  for (const [a, b] of twins) { assert.notEqual(sameRace(a, b), "no", `${a.name} = ${b.name}`); assert.equal(sameRace(a, b), sameRace(b, a), a.name); }
});

test("이름이 비슷하지만 다른 대회는 같다고 하지 않는다", () => {
  const others = [
    [{ name: "2027 아산희망나눔마라톤대회", date: "2027-03-21", sido: "충남", city: "아산시" }, { name: "2027 아산 이봉주 희망나눔 마라톤", date: "2027-05-16", sido: "충남", city: "아산시" }],
    [{ name: "2027 성남 런 페스티벌", date: null, sido: "경기", city: "성남시" }, { name: "성남 트레일 레이스 (SNTR)", date: "2027-04-17", sido: "경기", city: "성남시" }],
    [{ name: "투데이 마라톤대회(토)", date: "2027-02-20", sido: "충북", city: "청주시", organizer: "전국마라톤협회" }, { name: "투데이 마라톤대회(일)", date: "2027-02-21", sido: "충북", city: "청주시", organizer: "전국마라톤협회" }],
    [{ name: "장수트레일레이스 Spring", date: "2027-04-03", sido: "전북", city: "장수군" }, { name: "장수트레일레이스 Fall", date: "2027-09-25", sido: "전북", city: "장수군" }],
    [{ name: "제28회 이천 도자기 마라톤대회", date: "2027-03-14", sido: "경기", city: "이천시" }, { name: "제2회 청춘레이스", date: "2027-03-14", sido: "경기", city: "이천시" }],
    [{ name: "2027 벚꽃 마라톤", date: "2027-04-04", sido: "경남", city: "창원시" }, { name: "2027 벚꽃 마라톤", date: "2027-04-04", sido: "서울", city: "영등포구" }],
    [{ name: "안양천 벚꽃 마라톤", date: "2027-04-11", sido: "서울", city: "영등포구" }, { name: "인천 마라톤", date: "2027-04-11", sido: "인천", city: "서구" }],
  ];
  for (const [a, b] of others) assert.notEqual(sameRace(a, b), "same", `${a.name} / ${b.name}`);
  assert.equal(sameRace(...others[6]), "no");
  assert.equal(findSame({ name: "제1회 하늘고래 별빛런", date: "2027-08-29", sido: "경북", city: "영덕군" }, races, hosts).verdict, "no");
});

test("공식 쪽 확인은 이름과 날짜가 함께 있을 때만", () => {
  const race = { name: "2027 서천 마라톤대회", date: "2027-04-24" };
  assert.equal(confirms("2027 서천 마라톤대회 일시 2027년 4월 24일(토) 08:30", race), true);
  assert.equal(confirms("2026 서천 마라톤대회 일시 2026년 4월 25일(토)", race), false);
  assert.equal(confirms("한빛 마라톤 2027년 4월 24일(토)", race), false);
  // 일정표처럼 대회가 많은 쪽: 이름은 있어도 그 날짜 가까이가 아니면 아니다
  const many = Array.from({ length: 10 }, (_, at) => `다른 대회 ${at} 2027년 5월 ${at + 1}일 ${"안내 ".repeat(90)}`).join("");
  assert.equal(confirms(`서천 마라톤 추후 공지 ${many} 한빛런 2027년 4월 24일`, race), false);
  assert.equal(confirms(`${many} 서천 마라톤 2027년 4월 24일`, race), true);
});

test("사람이 이미 까닭을 적고 비워 둔 날짜는 다시 채우라고 하지 않는다", () => {
  const race = { verify: "요강에는 2027년 4월 10일(토) 예정이라고 남아 있지만 하루를 나중에 정한다고 함" };
  assert.equal(alreadyNoted(race, "2027-04-10"), true);
  assert.equal(alreadyNoted(race, "2027-04-01"), false);
  assert.equal(alreadyNoted({ verify: null }, "2027-04-10"), false);
});

test("목록 · 블로그는 공식 주소로 치지 않고, 쓰지 않기로 한 곳은 열지 않는다", () => {
  const page = "https://run-pick.com/races/x";
  assert.equal(officialLink('<a href="https://myrun.co.kr/a">공식 홈페이지</a><a href="https://blog.naver.com/a">신청</a>', page), null);
  assert.equal(officialLink('<a href="https://ad.example.com">광고</a><a href="https://race.example.kr/2027">공식 홈페이지</a>', page), "https://race.example.kr/2027");
  for (const host of ["mara1080.com", "tjrace.net", "mtrailrun.kr"]) assert.ok(NEVER_OPEN.includes(host), host);
  assert.ok(CALENDARS.includes("roadrun.co.kr"));
});

test("목록을 읽고 여러 목록의 같은 대회를 하나로 모은다", () => {
  const roadrun = LISTS.roadrun.read(`<hr><tr><td>2027<br><b><font>4/24</font></b></td><td><a href="javascript:open_window('win', 'view.php?no=7', 0)">2027 서천 마라톤대회</a><br>하프</td><td>서천종합운동장</td><td>서천군체육회<br> ☎041-000-0000 <a href="http://race.example.kr"><img src="image/home.gif"></a></td></tr><hr>`, 2027);
  assert.deepEqual(roadrun, [{ name: "2027 서천 마라톤대회", date: "2027-04-24", where: "서천종합운동장", organizer: "서천군체육회", home: "http://race.example.kr", page: "http://www.roadrun.co.kr/schedule/view.php?no=7" }]);
  const myrun = LISTS.myrun.read(`<section><h2>2027년 4월</h2><ul><li><a href="/races/a"><span class="date"><b>4.24</b>토</span><span class="row-main"><span class="row-title">서천 마라톤</span><span class="row-sub"><span class="cut">서천종합운동장 · 하프</span></span></span></a></li></ul>`);
  assert.equal(myrun[0].date, "2027-04-24");
  const cities = cityMap([{ city: "서천군", sido: "충남" }, { city: "광주시", sido: "경기" }, { city: "제주시", sido: "제주" }]);
  const rows = [["roadrun", roadrun[0]], ["myrun", myrun[0]]].map(([from, row]) => ({ ...row, from, venue: row.where, ...placeFrom(`${row.where} ${row.name}`, cities) }));
  const all = gather(rows);
  assert.equal(all.length, 1);
  assert.deepEqual(all[0].seen, ["roadrun", "myrun"]);
  assert.deepEqual(placeFrom("서천종합경기장", cities), { sido: "충남", city: "서천군" });
  assert.deepEqual(placeFrom("경기 광주시 곤지암", cities), { sido: "경기", city: "광주시" });
  assert.deepEqual(placeFrom("우이천 다목적광장", cityMap([{ city: "이천시", sido: "경기" }])), { sido: null, city: null });
  assert.deepEqual(placeFrom("제주 어딘가", cities), { sido: "제주", city: null });
});

test("주 1회, 12월과 1월은 주 2회 찾는다", () => {
  assert.equal(dueToday("2027-03-01", "2027-02-28"), true); // 월
  assert.equal(dueToday("2027-03-04", "2027-03-01"), false); // 목
  assert.equal(dueToday("2027-01-07", "2027-01-04"), true); // 1월 목
  assert.equal(dueToday("2027-03-06", "2027-02-26"), true); // 이레 넘게 못 돎
  assert.equal(dueToday("2027-03-06", undefined), true);
});
