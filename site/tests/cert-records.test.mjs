// ⑳ 기록 → 인증 카드(20-P2 · REVISION_v24 §63-3 라 · §63-4 다) 단위 시험 — 빌드 없이 .ts 를 바로 불러온다.
// ① 같은 날 묶기(6개까지 · 합계 = 더한 값 · 짧은 기록 빼기) ② 기록 → 카드 자료(서버와 같은 검사 통과 · 길 0 · 몸 자료 0)
// ③ 글쓰기 초안(자동 제목 · BoardWrite 가 읽는 모양) ④ 오늘 칩 ⑤ 저장 길(PC 내려받기 · 폰 공유 창) ⑥ 기록 상세 → 기록들
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const R = await import("../lib/board/cert-records.ts");
const cert = await import("../lib/board/cert.ts");
const { checkCard } = await import("../lib/runcard/index.ts");
const D = await import("../app/log/[id]/cert-records.ts");
const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const TODAY = "2026-12-12";
const RUN = { id: "a", date: TODAY, kind: "run", label: "템포런", km: 5.21, sec: 1720, cadence: 176, laps: [341, 333, 327, 312, 326, 330], feel: "good" };
const GYM = { id: "b", date: TODAY, kind: "strength", label: "근력", sec: 1800 };
const FORBIDDEN = /lat|lon|lng|gpx|hr|heart|kcal|calor|weight|age|birth|start|place|route/i;
const keysOf = (value, out = []) => {
  if (Array.isArray(value)) value.forEach((v) => keysOf(v, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) { out.push(k); keysOf(v, out); }
  return out;
};

test("같은 날 묶기: 그날 것만 · 짧은 기록(200m · 60초 아래) 빼기 · 6개까지", () => {
  const list = [
    RUN, GYM,
    { id: "c", date: "2026-12-11", kind: "run", km: 3, sec: 1000 },
    { id: "d", date: TODAY, kind: "run", km: 0.01, sec: 600 },
    { id: "e", date: TODAY, kind: "strength", sec: 30 },
    ...Array.from({ length: 6 }, (_, i) => ({ id: `w${i}`, date: TODAY, kind: "walk", km: 1, sec: 700 })),
  ];
  const day = R.sameDayRecords(list, TODAY);
  assert.equal(day.length, 6);
  assert.deepEqual(day.slice(0, 2).map((r) => r.id), ["a", "b"]);
  assert.ok(!day.some((r) => ["c", "d", "e"].includes(r.id)));
  assert.equal(R.isShortRecord({ kind: "run", km: 0.19, sec: 600 }), true);
  assert.equal(R.isShortRecord({ kind: "run", km: 0, sec: 600 }), false, "거리 없는 실내는 시간만");
  assert.equal(R.isShortRecord({ kind: "strength", km: 5, sec: 59 }), true);
});

test("카드 자료: 기록 하나 → 기록 카드(고른 칸 · 길 0 · faces stats · 서버와 같은 검사 통과)", () => {
  const input = R.cardInputOf([RUN]);
  assert.deepEqual(input.items, [{ kind: "run", label: "템포런", km: 5.21, sec: 1720, pace: 330 }]);
  assert.deepEqual(input.total, { km: 5.21, sec: 1720 });
  assert.deepEqual(input.fields, { cadence: 176, laps: [341, 333, 327, 312, 326], bestKm: 312, feel: "good" });
  assert.deepEqual(input.faces, ["stats"]);
  assert.equal(input.route, undefined);
  const checked = checkCard(input, { board: true, today: TODAY });
  assert.equal(checked.ok, true, JSON.stringify(checked));
  assert.deepEqual(keysOf(input).filter((k) => FORBIDDEN.test(k)), [], "좌표 · 몸 자료 · 길 이름 0");
});

test("카드 자료: 같은 날 2개 → 묶음(줄 2개 · 합계 = 더한 값 · 고른 칸 없음)", () => {
  const card = R.certCardOf([RUN, GYM], TODAY);
  assert.ok(card);
  assert.equal(card.items.length, 2);
  assert.deepEqual(card.items[1], { kind: "strength", label: "근력", sec: 1800 });
  assert.deepEqual(card.total, { km: 5.21, sec: 3520 });
  assert.deepEqual(card.fields, {});
  assert.deepEqual(card.faces, ["stats"]);
  // 6줄 묶음도 통과 · 합계 km 는 거리 있는 줄만
  const six = Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, date: TODAY, kind: i % 2 ? "strength" : "run", km: 1.337, sec: 400 + i }));
  const big = R.certCardOf(six, TODAY);
  assert.equal(big.items.length, 6);
  assert.equal(big.total.km, 4.02);
  assert.equal(big.total.sec, six.reduce((s, r) => s + r.sec, 0));
  // 날짜가 섞이면 · 비면 · 7개째는 버림
  assert.equal(R.cardInputOf([RUN, { ...GYM, date: "2026-12-11" }]), null);
  assert.equal(R.cardInputOf([]), null);
  assert.equal(R.cardInputOf([...six, RUN]).items.length, 6);
});

test("카드 자료: 이름 20자 · 빈 이름 = 종류 이름 · 근력은 거리 없음 · 미래 날짜는 카드 없음", () => {
  const card = R.certCardOf([{ id: "x", date: TODAY, kind: "strength", label: "", km: 3, sec: 1800 }], TODAY);
  assert.deepEqual(card.items[0], { kind: "strength", label: "근력", sec: 1800 });
  assert.equal(card.total.km, undefined);
  const long = R.certCardOf([{ ...RUN, label: "가".repeat(30) }], TODAY);
  assert.equal([...long.items[0].label].length, 20);
  assert.equal(R.certCardOf([{ ...RUN, date: "2026-12-20" }], TODAY), null, "오늘 + 1일 넘는 날 = 서버가 거절 → 카드 없음");
});

test("글쓰기 초안: BoardWrite 가 읽는 모양 · 자동 제목(§63-4 표) · 저장 → 다시 읽기", () => {
  const one = R.certDraftOf([RUN], TODAY);
  assert.equal(one.title, "12/12 토 · 템포런 5.2km");
  assert.equal(one.autoTitle, one.title);
  assert.equal(one.day, TODAY);
  assert.deepEqual(one.kinds, ["run"]);
  const two = R.certDraftOf([{ ...RUN, label: "러닝" }, GYM], TODAY);
  assert.equal(two.title, "12/12 토 · 러닝 5.2km + 근력 30분");
  assert.deepEqual(two.kinds, ["run", "strength"]);
  // 같은 저장 칸(robom:cert-draft) · 같은 읽기(readCertDraft) — 새 저장 칸 없음
  const map = new Map();
  const store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
  assert.equal(cert.saveCertDraft(store, two, Date.UTC(2026, 11, 12, 3)), true);
  assert.deepEqual([...map.keys()], [cert.CERT_DRAFT_KEY]);
  const back = cert.readCertDraft(store, Date.UTC(2026, 11, 12, 4), TODAY);
  assert.equal(back.cards.length, 1);
  assert.equal(back.title, two.title);
  const posted = cert.postCard(back.cards);
  assert.deepEqual(posted.faces, ["stats"]);
  assert.equal(posted.route, undefined);
  assert.equal(cert.facesProblem(posted), null);
  assert.doesNotMatch(map.get(cert.CERT_DRAFT_KEY), /"(lat|lon|lng|hr|kcal|weight|route|start)"/);
});

test("오늘 칩: 오늘 기록만 · ✕ 한 날은 없음 · 다음 날은 다시(밤 12시까지)", () => {
  const list = [RUN, GYM, { id: "y", date: "2026-12-11", kind: "run", km: 5, sec: 1700 }];
  assert.deepEqual(R.todayCertRecords(list, TODAY, null).map((r) => r.id), ["a", "b"]);
  assert.deepEqual(R.todayCertRecords(list, TODAY, TODAY), []);
  assert.deepEqual(R.todayCertRecords(list, "2026-12-13", TODAY), [], "다음 날엔 오늘 기록이 없어 칩 없음");
  assert.deepEqual(R.todayCertRecords([{ ...RUN, km: 0.01 }], TODAY, null), [], "짧은 기록만 있으면 칩 없음");
});

test("칩 고르기 · 칩 글", () => {
  assert.deepEqual(R.pickRecords([RUN, GYM], new Set(["b"])).map((r) => r.id), ["a"]);
  assert.equal(R.recordChipText({ ...RUN, label: "러닝" }), "러닝 5.2km");
  assert.equal(R.recordChipText(GYM), "근력 30분");
});

test("기기 기록 → 카드용 기록: 심박 · 오르막 · 지문은 옮기지 않음 · 느낌 이름 바꿈", () => {
  const rec = R.fromDeviceRun({ id: "d1", date: TODAY, km: 5.21, sec: 1720, from: "fit", at: 1, hrAvg: 150, hrMax: 180, cadence: 176, elevGainM: 30, hash: "h", splits: [{ sec: 330, elev: 1 }], feeling: "right", workout: { id: "w", title: "템포런", blocks: [] } });
  assert.deepEqual(rec, { id: "d1", date: TODAY, kind: "run", label: "템포런", km: 5.21, sec: 1720, cadence: 176, laps: [330], feel: "good" });
  assert.equal(R.fromDeviceRun({ id: "g", date: TODAY, km: 0, sec: 1800, from: "timer", at: 1, kind: "strength" }).km, null);
});

test("저장 길: PC = 내려받기 · 폰 + 그림 공유 됨 = 공유 창 · 안 되면 내려받기", () => {
  const file = { name: "robom.png" };
  const nav = { share() {}, canShare: (data) => data.files[0] === file };
  assert.equal(R.cardSaveWay(nav, file, true), "share");
  assert.equal(R.cardSaveWay(nav, file, false), "download", "PC 는 공유가 돼도 내려받기");
  assert.equal(R.cardSaveWay({ share() {}, canShare: () => false }, file, true), "download");
  assert.equal(R.cardSaveWay({ canShare: () => true }, file, true), "download");
  assert.equal(R.cardSaveWay({ share() {}, canShare: () => { throw new Error("막힘"); } }, file, true), "download");
  assert.equal(R.cardSaveWay(null, file, true), "download");
  assert.equal(R.cardFileName(TODAY), "robom-2026-12-12.png");
  assert.equal(R.cardFileName("x"), "robom.png");
});

test("기록 상세 → 기록들: 이 기록 + 같은 날 근력 · 시작 순 · 날짜는 화면 날 · 심박 0", () => {
  const types = { easy: "이지런", tempo: "템포런·빌드업", long: "롱런", recovery: "회복런", test: "기록 측정" };
  const run = { kind: "run", id: "r1", date: "2026-12-12", start: "07:10", name: "템포런 30분", type: "tempo", km: 5.21, time: "28:40", pace: "5:30", hr: 158, cad: 176 };
  const gym = { kind: "gym", id: "g1", date: "2026-11-28", start: "19:00", name: "하체", minutes: 30, program: "p", exercises: [] };
  const early = { kind: "gym", id: "g0", date: "2026-11-28", start: "06:00", name: "코어", minutes: 20, program: "p", exercises: [] };
  const other = { kind: "gym", id: "g2", date: "2026-11-27", start: "08:00", name: "코어", minutes: 20, program: "p", exercises: [] };
  const splits = [{ from: 0, to: 1, sec: 341 }, { from: 1, to: 2, sec: 333 }, { from: 5, to: 5.21, sec: 70 }];
  const list = D.detailCertRecords(run, splits, "2026-11-28", [run, gym, early, other], types);
  assert.deepEqual(list.map((r) => r.id), ["g0", "r1", "g1"]);
  assert.ok(list.every((r) => r.date === "2026-12-12"));
  assert.deepEqual(list[1], { id: "r1", date: "2026-12-12", kind: "run", label: "템포런", km: 5.21, sec: 1720, cadence: 176, laps: [341, 333] });
  assert.deepEqual(keysOf(list).filter((k) => FORBIDDEN.test(k)), []);
  assert.equal(D.clockSec("1:02:30"), 3750);
  assert.equal(D.clockSec("x"), 0);
});

test("화면 글 · 규칙: [인증]은 인증 스위치 · [저장]은 진짜 그림(SVG → canvas → PNG) · 새 저장 칸 0", () => {
  const box = src("components/board/CertBox.tsx");
  assert.match(box, /certAllowed && <Button[^>]*data-cert-go/, "[인증]은 인증이 켜져 있을 때만");
  assert.match(box, /mode === "today" && !certAllowed\)\) return null/, "오늘 칩도 인증이 꺼져 있으면 없음");
  assert.match(box, /saveCertDraft\(store\(\)/, "초안은 BoardWrite 가 읽는 저장 칸 그대로");
  assert.match(box, /\/board\/write\/\?tag=cert"/);
  const img = src("components/board/card-image.ts");
  assert.match(img, /XMLSerializer/);
  assert.match(img, /toBlob\(done, "image\/png"\)/);
  assert.match(img, /navigator\.share\(\{ files: \[file\] \}\)/);
  const code = img.replace(/^\s*\/\/.*$/gm, ""); // 주석 빼고
  assert.doesNotMatch(code, /exif|setItem|fetch\(\s*["'`]https?:/i, "사진 정보 · 저장 칸 · 다른 곳 주소 0");
  assert.match(code, /abs\.origin !== window\.location\.origin\) return null/, "이 사이트 파일만 읽음");
  for (const file of ["components/board/CertBox.tsx", "components/board/TodayCertChip.tsx", "lib/board/cert-records.ts"]) {
    assert.doesNotMatch(src(file), /localStorage\.setItem|sessionStorage/, `${file}: 새 저장 칸 없음`);
  }
});
