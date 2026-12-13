// 플랜 시작(?step=) 뒤로 · 앞으로: 화면이 popstate 를 직접 막지 않고 틀의 길(lib/query-nav)로 듣는지.
// 왜: Chromium 은 window 에 붙인 듣기를 붙인 순서대로 불러서(capture 여부와 무관), 화면이 나중에 붙인 capture popstate 보다
// 라우터 듣기가 먼저 돈다 → /plan/new.rsc 404 + 쪽 새로 읽기(CI b4f chromium e2e-page-plan "Execution context was destroyed").
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { QUERY_NAV_EVENT, QUERY_NAV_MARK, subscribeQueryNav } from "../lib/query-nav.ts";

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(resolve(SITE, path), "utf8");

test("PlanStart 는 틀의 subscribeQueryNav 로 듣고 popstate 를 직접 듣지 않는다", () => {
  const source = read("components/plan/PlanStart.tsx");
  assert.match(source, /import \{ subscribeQueryNav \} from "@\/lib\/query-nav";/);
  assert.match(source, /useEffect\(\(\) => subscribeQueryNav\(/);
  assert.doesNotMatch(source, /addEventListener\(\s*["']popstate["']/, "화면의 popstate 듣기는 Chromium 에서 라우터보다 늦게 돈다");
  assert.doesNotMatch(source, /stopImmediatePropagation/);
});

test("PlanNew 는 틀이 막은 뒤로 가기도 듣는다(단계 ↔ 맞춤 플랜 갈래)", () => {
  const source = read("app/plan/new/PlanNew.tsx");
  assert.match(source, /addEventListener\(QUERY_NAV_EVENT, callback\)/);
  assert.match(source, /removeEventListener\(QUERY_NAV_EVENT, callback\)/);
});

test("듣는 동안에만 그 경로에 '다룸' 표시가 붙고, 틀의 알림이 화면에 닿는다", () => {
  const listeners = new Map();
  const host = {
    location: { pathname: "/plan/new/" },
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type) => listeners.delete(type),
  };
  const seen = [];
  const stop = subscribeQueryNav((detail) => seen.push(detail.to), host);
  assert.equal(host[QUERY_NAV_MARK]["/plan/new/"], 1);
  listeners.get(QUERY_NAV_EVENT)({ detail: { state: null, from: "/plan/new/?step=3", to: "/plan/new/?step=2&dist=10K" } });
  assert.deepEqual(seen, ["/plan/new/?step=2&dist=10K"]);
  stop();
  assert.equal(host[QUERY_NAV_MARK]["/plan/new/"], undefined, "화면이 내려가면 틀은 새로 읽기로 돌아간다");
});
