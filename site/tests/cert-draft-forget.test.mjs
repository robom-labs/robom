// ⑳ 인증 글 쓰던 것(robom:cert-draft): 이 기기에만 · 로그아웃하면 지움(lib/auth/session.ts PERSON_KEYS) · 방침 8번 표에 한 줄.
// (next 의 auth-forget 시험과 같은 꼴 — 합칠 때 그 파일로 옮겨도 됨)
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

class MemoryStorage {
  #map = new Map();
  get length() { return this.#map.size; }
  key(index) { return [...this.#map.keys()][index] ?? null; }
  getItem(key) { return this.#map.has(key) ? this.#map.get(key) : null; }
  setItem(key, value) { this.#map.set(key, String(value)); }
  removeItem(key) { this.#map.delete(key); }
  clear() { this.#map.clear(); }
}

const target = new EventTarget();
globalThis.window = Object.assign(target, {
  localStorage: new MemoryStorage(),
  sessionStorage: new MemoryStorage(),
  location: { origin: "http://localhost", href: "http://localhost/" },
  navigator: { userAgent: "node" },
  __robomAuthMock: { signedIn: true },
  dispatchEvent: target.dispatchEvent.bind(target),
  addEventListener: target.addEventListener.bind(target),
  removeEventListener: target.removeEventListener.bind(target),
});

const { signOut } = await import("../lib/auth/session.ts");
const { CERT_DRAFT_KEY } = await import("../lib/board/cert.ts");
const { PRIVACY } = await import("../data/legal.ts");

test("로그아웃: 인증 글 쓰던 것(robom:cert-draft)을 지우고, 사람과 상관없는 값은 남긴다", async () => {
  assert.equal(CERT_DRAFT_KEY, "robom:cert-draft");
  const local = window.localStorage;
  const kept = ["robom:last-provider", "robom:weather:v3:seoul"];
  for (const key of [CERT_DRAFT_KEY, ...kept]) local.setItem(key, "1");
  await signOut();
  assert.equal(local.getItem(CERT_DRAFT_KEY), null, "로그아웃 뒤 인증 초안 남음");
  for (const key of kept) assert.equal(local.getItem(key), "1", `지우면 안 됨: ${key}`);
});

test("방침 8번 저장 칸 표: robom:cert-draft 한 줄(이 기기에만 · 3일 · 로그아웃 · 사이트 데이터)", () => {
  const text = JSON.stringify(PRIVACY);
  assert.match(text, /"robom:cert-draft","인증 글 쓰던 것\(카드·제목\)","3일 뒤, 로그아웃하거나 사이트 데이터를 지울 때"/);
});
