// 날짜를 그림에만 적는 공식 쪽(서울봄꽃레이스, 울릉도전국마라톤): 새로 올라온 큰 그림이 있으면 사람이 보게 남긴다.
import assert from "node:assert/strict";
import test from "node:test";
import { newPictures } from "../../race-factory/factory/lines.mjs";

const race = { id: "a", year: 2027, date: null, sources: [{ url: "http://a.kr/", checked: "2026-12-10" }, { url: "http://a.kr/x", checked: "2026-11-01" }] };
const html = `<img src="/images/main.png"><img alt="x" src="images/old.jpg"><img src="/images/icon.png"><img src="/hidden/main2.png"><img src="/hidden/2027_main.png"><img src="https://other.com/ad.png"><img src="/a.gif">`;
const files = { "/images/main.png": ["2026-12-16", 900_000], "/images/old.jpg": ["2026-11-02", 900_000], "/images/icon.png": ["2026-12-20", 4_000], "/hidden/main2.png": ["2026-12-20", 900_000] };

test("마지막 확인 뒤에 올라온 큰 그림만, robots 가 막은 그림은 묻지 않고 파일 이름만 본다", async () => {
  const asked = [];
  const head = async (url) => { const path = new URL(url).pathname; asked.push(path); const [day, size] = files[path]; return { ok: true, headers: new Headers({ "last-modified": new Date(`${day}T03:00:00Z`).toUTCString(), "content-length": String(size) }) }; };
  const allows = (path) => !path.startsWith("/hidden");
  assert.deepEqual(await newPictures(race, "http://a.kr/", html, { head, allows, wait: 0 }), ["http://a.kr/images/main.png", "http://a.kr/hidden/2027_main.png"]);
  assert.deepEqual(asked, ["/images/main.png", "/images/old.jpg", "/images/icon.png"]);
});

test("날짜가 있는 대회는 묻지 않고, 못 연 곳은 한 번에 그친다", async () => {
  let count = 0;
  const head = async () => { count += 1; throw new Error("closed"); };
  assert.deepEqual(await newPictures({ ...race, date: "2027-03-20" }, "http://a.kr/", html, { head, wait: 0 }), []);
  assert.equal(count, 0);
  assert.deepEqual(await newPictures(race, "http://a.kr/", html, { head, wait: 0 }), []);
  assert.equal(count, 1);
});
