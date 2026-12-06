// 톡방 연락처 가리기(data/meet-mask.ts) 단위 시험. `node --experimental-strip-types --test` 로 돈다.
import assert from "node:assert/strict";
import test from "node:test";
import { maskContacts, maskedText, maskWarning } from "../data/meet-mask.ts";

const kindsOf = (text) => maskContacts(text).kinds;

test("휴대폰·전화번호를 여러 모양으로 가린다", () => {
  for (const text of ["010-2345-6789", "010 2345 6789", "01023456789", "010.2345.6789", "+82 10-2345-6789", "02-123-4567", "031)234-5678"]) {
    assert.deepEqual(kindsOf(`늦으면 ${text} 로 연락 주세요`), ["phone"], text);
    assert.doesNotMatch(maskedText(text), /2345|6789|4567|5678/, text);
  }
  assert.equal(maskedText("010-2345-6789"), "010-****-****");
  assert.equal(maskedText("+82 10-2345-6789"), "010-****-****");
});

test("이메일·계좌번호·링크·메신저 아이디를 가린다", () => {
  assert.deepEqual(kindsOf("메일은 runner.kim@example.com 이에요"), ["email"]);
  assert.deepEqual(kindsOf("runner @ example.co.kr"), ["email"]);
  assert.deepEqual(kindsOf("회비는 3333-01-1234567 로 보내 주세요"), ["account"]);
  assert.deepEqual(kindsOf("110-123-456789 국민"), ["account"]);
  assert.deepEqual(kindsOf("계좌 1002123456789"), ["account"]);
  assert.deepEqual(kindsOf("오픈채팅 https://open.kakao.com/o/gAbC123 으로 와요"), ["link"]);
  assert.deepEqual(kindsOf("open.kakao.com/o/sXyz 들어오세요"), ["link"]);
  assert.deepEqual(kindsOf("텔레그램 t.me/runclub 참고"), ["link"]);
  assert.deepEqual(kindsOf("www.example.com 보세요"), ["link"]);
  assert.deepEqual(kindsOf("카톡 아이디 mapo_runner 추가해 주세요"), ["id"]);
  assert.deepEqual(kindsOf("카카오톡: runner99"), ["id"]);
  assert.deepEqual(kindsOf("텔레그램 @han_river 로"), ["id"]);
  assert.deepEqual(kindsOf("라인 id sunrise.run"), ["id"]);
  assert.deepEqual(kindsOf("인스타 @mapo.runner 팔로우"), ["id"]);
  const mixed = maskContacts("010-1111-2222 아니면 a@b.co 또는 open.kakao.com/o/x1");
  assert.deepEqual(mixed.kinds, ["phone", "email", "link"]);
  assert.equal(maskWarning(mixed.kinds), "연락처는 톡방 안에서만 · 전화번호·이메일·링크 가림");
});

test("보통 대화(시각·페이스·거리·날짜·숫자)는 건드리지 않는다", () => {
  for (const text of [
    "토요일 오전 7:00 망원나들목 앞이에요",
    "6:00 페이스로 10km 가요",
    "2026-12-05 정모 사진 올려요",
    "라인 10km 지나서 물 마셔요",
    "참석 12/20 이에요",
    "하프 1:55:00 목표예요",
    "카카오 10시에 봬요",
  ]) {
    assert.deepEqual(maskContacts(text).kinds, [], text);
    assert.equal(maskedText(text), text, text);
  }
  assert.equal(maskWarning([]), "");
});

test("조각은 원래 순서를 지키고 가린 곳만 바뀐다", () => {
  const { parts } = maskContacts("처음 오시면 010-2345-6789 로 문자 주세요");
  assert.deepEqual(parts, [
    { t: "text", v: "처음 오시면 " },
    { t: "mask", kind: "phone", label: "010-****-****" },
    { t: "text", v: " 로 문자 주세요" },
  ]);
});
