// 동의 기록 쌓기 창구(lib/auth/consent-events.ts) — 서버 없이 가짜 창구로.
import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const ce = await import("../lib/auth/consent-events.ts");

function fake(reply) {
  const calls = [];
  return { calls, kind: "mock", async rpc(name, args) { calls.push([name, args]); return reply(name, args); } };
}
const row = (patch = {}) => ({ consent_type: "LBS", consent_version: "2026-12-v1", state: "accepted", decided_at: "2026-12-12T03:00:00+00:00", ...patch });

test("이름은 서버 함수와 같고, 인자에 사람 id 가 없다", async () => {
  assert.deepEqual(ce.CONSENT_EVENT_RPC, { record: "record_consent_event", state: "my_consent_state" });
  const backend = fake(() => ({ data: { ...row({ state: "withdrawn" }), recorded: true }, error: null }));
  const result = await ce.recordConsentEvent(backend, "LBS", "2026-12-v1", "withdraw");
  assert.deepEqual(backend.calls, [["record_consent_event", { p_consent_type: "LBS", p_consent_version: "2026-12-v1", p_action: "withdraw" }]]);
  assert.deepEqual(result, { ok: true, recorded: true, state: { consentType: "LBS", consentVersion: "2026-12-v1", state: "withdrawn", decidedAt: "2026-12-12T03:00:00+00:00" } });
});

test("같은 상태를 다시 보내면 recorded=false 로 그대로 받는다", async () => {
  const result = await ce.recordConsentEvent(fake(() => ({ data: { ...row(), recorded: false }, error: null })), "LBS", "2026-12-v1", "accept");
  assert.equal(result.ok, true);
  assert.equal(result.recorded, false);
});

test("서버 오류 이름을 그대로 나눈다 · 함수가 없으면 NOT_READY", async () => {
  const reasons = [
    [{ message: "AUTH_REQUIRED", code: "42501" }, "AUTH_REQUIRED"],
    [{ message: "ACCOUNT_NOT_WRITABLE", code: "42501" }, "ACCOUNT_NOT_WRITABLE"],
    [{ message: "INVALID_CONSENT", code: "P0001" }, "INVALID_CONSENT"],
    [{ message: "RATE_LIMITED", code: "P0001" }, "RATE_LIMITED"],
    [{ message: "Could not find the function public.record_consent_event", code: "PGRST202" }, "NOT_READY"],
    [{ message: "network" }, "ERROR"],
  ];
  for (const [error, reason] of reasons) {
    assert.deepEqual(await ce.recordConsentEvent(fake(() => ({ data: null, error })), "LBS", "2026-12-v1", "accept"), { ok: false, reason }, reason);
  }
  assert.deepEqual(await ce.recordConsentEvent(fake(() => ({ data: { state: "maybe" }, error: null })), "LBS", "2026-12-v1", "accept"), { ok: false, reason: "ERROR" }, "모양이 틀린 답");
});

test("my_consent_state: 종류마다 마지막 상태 · 모양이 틀린 줄은 버림 · isAccepted", async () => {
  const backend = fake(() => ({
    data: [row(), row({ consent_type: "MARKETING_PUSH", state: "withdrawn" }), row({ consent_type: "TERMS" }), { consent_type: "X", state: "??" }],
    error: null,
  }));
  const result = await ce.myConsentState(backend);
  assert.deepEqual(backend.calls, [["my_consent_state", undefined]]);
  assert.equal(result.ok, true);
  assert.deepEqual(result.states.map((s) => `${s.consentType}:${s.state}`), ["LBS:accepted", "MARKETING_PUSH:withdrawn", "TERMS:accepted"]);
  assert.equal(ce.isAccepted(result.states, "LBS"), true);
  assert.equal(ce.isAccepted(result.states, "LBS", "2026-12-v1"), true);
  assert.equal(ce.isAccepted(result.states, "LBS", "2027-01-v2"), false, "판이 다르면 아님");
  assert.equal(ce.isAccepted(result.states, "MARKETING_PUSH"), false, "거둔 것은 아님");
  assert.equal(ce.isAccepted(result.states, "NIGHT_PUSH"), false, "줄이 없으면 아님");
  assert.deepEqual(await ce.myConsentState(fake(() => ({ data: null, error: { message: "AUTH_REQUIRED", code: "42501" } }))), { ok: false, reason: "AUTH_REQUIRED" });
  assert.deepEqual(await ce.myConsentState(fake(() => ({ data: null, error: null }))), { ok: true, states: [] });
});
