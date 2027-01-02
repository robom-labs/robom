// 헬스 점검(515): 같은 이름은 어디서나 같은 운동, 한 운동은 어디서 했든 기록에, 하던 것은 안 잃는다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("부위의 「기본」은 휴대폰 목록, 시작 화면, PC가 한 곳(R9.bs)에서 가져온다", () => {
  assert.match(src("ui/js/r90.js"), /const bs = \(c, m, any\) => sid\(ST\.find/);
  assert.match(src("ui/js/st222.js"), /const id = R9\.bs\(p, m\)/);
  assert.match(src("ui-pc/js/pc241_gym.js"), /gyMake:\(p,m,rot\)=>rot\?[^:]+:[^:]*:?[^:]*R9\.bs\(p,m\)/);
});

test("PC의 QR 번호 910~916과 휴대폰이 읽는 차례가 같다", () => {
  const order = '["all","low","glu","clf","cor","up","saf"]';
  assert.ok(src("ui-pc/js/pc241_send.js").replaceAll("'", '"').includes(`GBP=${order}`));
  const read = src("ui/js/w1_read.js");
  assert.ok(read.replace(/, /g, ",").includes(`R9.bs(${order}[no-910]`) || read.replace(/, /g, ",").includes(`R9.bs(${order}[no - 910]`));
  assert.match(read, /no >= 910 && no < 917/);
});

test("PC에 수준이 없는 사람의 QR도 휴대폰이 읽는다", () => {
  const read = src("ui/js/w1_read.js");
  assert.match(read, /if \(!nv && !dist\) \{/);
  assert.match(read, /if \(z\.lv\.no\) return 0;/);
  assert.match(read, /if \(!plan\(\)\) R\.train\(\{ t: "prog" \}\);/);
  assert.match(src("ui-src/real-a.js"), /window\.W1R = h\.slice\(0, 600\)/);
});

test("PC와 태블릿의 따라 하기도 기록에 남고, 1분 미만은 안 남는다", () => {
  const b = src("ui-src/real-b.js");
  assert.match(b, /A\.gylg = [\s\S]{0,60}if \(!\(sec >= 60\)\) return;/);
  assert.match(b, /kind: "strength", strength: \{ moves, sets \}, blockId: u/);
  // 571: 나눠 한 헬스는 기록 하나로. 이번 것만이 아니라 한 것 모두(q)와 합칠 앞 기록(was)을 넘긴다
  assert.match(src("ui-src/real-pc.js"), /api\.gyLog = .*A\.gylg\(u, q\.s, q\.c, q\.rd, q\.was\)/);
  // 571: 정해 둔 세트(x.rd)가 아니라 실제로 한 세트를 적는다. 한 세트만 해도 3세트로 남던 것을 이 시험이 지키고 있었다
  assert.match(src("ui/js/w90.js"), /A\.gylg && A\.gylg\(z\.u, sec, dm\.size, window\.GS\.did\(rn\)\)/);
  assert.match(src("ui/js/fin207.js"), /p\.s < 60 && !p\.add \? "1분 미만, 기록 안 됨" : "기록 저장됨"/);
});

test("기록 화면에 헬스가 있고, 러닝의 목록과는 안 섞인다", () => {
  assert.match(src("ui-src/real-b.js"), /B\.log\.read\(\)\.filter\(\(r\) => B\.log\.kind\(r\) !== "strength"\)/);
  assert.match(src("ui-src/real-b.js"), /RGY\.splice\(0, RGY\.length/);
  // 564: 목록 밑에 붙이던 헬스는 기록 위의 「헬스」 탭으로(new-ui-rec-gym-564). 헬스만 한 사람도 기록 화면을 연다
  assert.match(src("ui-src/real-b-more.js"), /RC\.length \|\| RGY\.length \? f\(p\) :/);
  assert.match(src("ui-pc/js/pc257_rec.js"), /list:\{body:s=>runs\(s\)\+gyms\(s\)\}/);
});

test("태블릿의 최고 기록은 진짜로 뛴 기록에서만 센다", () => {
  const w = src("ui/js/w90.js"), at = w.indexOf("const BST = "), fn = w.slice(at, w.indexOf("gyb = ", at));
  assert.ok(at > 0);
  assert.match(fn, /RC\.map/);
  assert.doesNotMatch(fn, /줄임|10-18|T9\.me9/);
});

test("헬스를 하다가 새로 고쳐도 하던 세트에서 이어지고, 오늘 세 시간 안의 것만 되살린다", () => {
  const s = src("ui/js/p246_sa.js");
  assert.match(s, /GK = "robom:ui:gym:v1"/);
  assert.match(s, /w\.d !== TODAY \|\| Date\.now\(\) - w\.at > 108e5/);
  assert.match(src("ui/js/w90.js"), /GK8 = "robom:ui:gym:v1"/);
  assert.match(src("ui-src/real-a.js"), /robom:ui:gym:v1/);
});

test("주소 #gym 은 헬스를 연다", () => {
  const s = src("ui-src/real-a.js");
  assert.match(s, /tab: \(h\) => \["train", "gym"/);
  assert.match(s, /REAL\.str\(1\) \? "gym"/);
});

test("태블릿의 따라 하기도 화면에 그린 숫자를 센다: 같은 켬 값, 멈추거나 닫으면 그침", () => {
  const s = src("ui/js/w90.js"), draw = s.slice(s.indexOf("fnm = () => {"), s.indexOf("const fhf = "));
  assert.match(draw, /if \(!S\.snoff\) GC\.tell\(F\.gc, \{/);
  assert.match(draw, /run: !F\.ps/);
  assert.match(s, /F\.ps && GC\.stop\(\);/);
  assert.match(s, /clearInterval\(F\.tm\);\n\s+GC\.stop\(\);/);
  assert.match(s, /data-w="n8fv" aria-label="구령" aria-pressed/);
  assert.match(s, /S\.snoff = S\.snoff \? 0 : 1;\n\s+save\(\);/);
});
