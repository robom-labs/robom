// 대개편 v2 — 알림 서버 창구(20261211100100_v2s_web_push.sql): 웹 푸시 + 안드로이드 앱(FCM). 보내기는 아직 없음(바탕만).
// 하는 일: 브라우저 구독 저장 · 끊기 · 앱 기기(FCM 토큰) 등록 · 해지 · 알림 고르기(웹 · 앱 같은 표 · 설정 "알림" 칸 · 프리미엄 [오픈 알림 받기]).
// 서버 비밀키(VAPID private · FCM 서비스 계정)는 여기 · 저장소 어디에도 없음. 화면이 쓰는 공개키는 배포 설정 값(NEXT_PUBLIC_VAPID_PUBLIC_KEY)으로만 받음.
// 서버 이름은 api.ts 의 LIVE_RPC 한곳. 범위 · 오류 코드는 서버와 같게(tests/notify-v2.test.mjs 가 migration 과 맞춰 봄).
import type { DbResult, LiveDb } from "./db";
import { toLiveError, type LiveError } from "./errors";
import { LIVE_RPC } from "./api";
import type { LiveResult } from "./types";

type Row = Record<string, unknown>;
const fail = (code: string, text: string): { ok: false; error: LiveError } => ({ ok: false, error: { code, text } });
function done<T, R>(result: DbResult<T>, map: (data: T) => R): LiveResult<R> {
  if (result.error) return { ok: false, error: toLiveError(result.error)! };
  return { ok: true, data: map(result.data as T) };
}

/** 알림 5가지(서버 notify_prefs 칸 이름 그대로). */
export const NOTIFY_TOPICS = ["good_time", "race_open", "meetup_eve", "dong_meetup", "premium_open"] as const;
export type NotifyTopic = (typeof NOTIFY_TOPICS)[number];
/** 손님(로그인 안 함)이 받을 수 있는 알림 — 프리미엄 오픈만(나머지는 동네 · 내 대회 · 내 정모 같은 계정 자료가 필요). */
export const GUEST_TOPICS: readonly NotifyTopic[] = ["premium_open"];
export const NOTIFY_LABEL: Record<NotifyTopic, string> = {
  good_time: "달리기 좋은 시간",
  race_open: "대회 접수 시작",
  meetup_eve: "정모 전날",
  dong_meetup: "우리 동네 새 정모",
  premium_open: "프리미엄 오픈",
};
export const NOTIFY_TEXT = {
  PUSH_INVALID: "알림 구독 정보 확인",
  PUSH_TOPIC: "알림 종류 확인",
  GUEST_TOPIC: "손님은 프리미엄 오픈 알림만",
  PUSH_RATE_LIMIT: "잠시 뒤 다시",
  PUSH_LIMIT: "알림 받는 기기는 10개까지",
  APP_PUSH_INVALID: "앱 알림 등록 정보 확인",
  HOUR: "알림 시각 5~21시",
  UNSUPPORTED: "이 브라우저는 알림 없음",
  IOS_HOME: "홈 화면에 추가한 뒤 알림",
} as const;
export const NOTIFY_LIMITS = { devicesMax: 10, hourMin: 5, hourMax: 21, hourDefault: 7 } as const;

// ── 브라우저 구독 → 서버로 보낼 세 값 ─────────────────────────────────────────────────────────────

/** 서버 push_endpoint_ok 와 같은 규칙: 알려진 푸시 서비스(https)만. */
const ENDPOINT = /^https:\/\/(fcm\.googleapis\.com|android\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)\/\S+$/;
const P256DH = /^[A-Za-z0-9_-]{80,100}={0,2}$/;
const AUTH = /^[A-Za-z0-9_-]{16,32}={0,2}$/;
export function pushEndpointOk(endpoint: string): boolean {
  return typeof endpoint === "string" && endpoint.length >= 30 && endpoint.length <= 1000 && ENDPOINT.test(endpoint);
}

export type PushKeys = { endpoint: string; p256dh: string; auth: string };
/** PushSubscription.toJSON() 모양 → 세 값. 틀리면 null. */
export function pushKeysOf(json: { endpoint?: string | null; keys?: Record<string, string | undefined> | null } | null | undefined): PushKeys | null {
  const endpoint = String(json?.endpoint ?? ""), p256dh = String(json?.keys?.p256dh ?? ""), auth = String(json?.keys?.auth ?? "");
  return pushEndpointOk(endpoint) && P256DH.test(p256dh) && AUTH.test(auth) ? { endpoint, p256dh, auth } : null;
}

/** 공개키(base64url) → applicationServerKey 바이트. 65바이트(0x04 로 시작)가 아니면 null. */
export function vapidKeyBytes(publicKey: string | null | undefined): Uint8Array | null {
  const text = String(publicKey ?? "").trim();
  if (!/^[A-Za-z0-9_-]{80,100}={0,2}$/.test(text)) return null;
  const b64 = text.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return bytes.length === 65 && bytes[0] === 4 ? bytes : null;
}

export type PushSupport = "ok" | "ios_home_screen" | "unsupported";
/** 이 브라우저에서 웹 알림이 되는지. 아이폰 · 아이패드는 홈 화면에 추가한(standalone) 때만. */
export function pushSupport(env: { serviceWorker: boolean; pushManager: boolean; notification: boolean; ios: boolean; standalone: boolean }): PushSupport {
  if (env.ios && !env.standalone) return "ios_home_screen";
  return env.serviceWorker && env.pushManager && env.notification ? "ok" : "unsupported";
}

const topicsOf = (raw: unknown): NotifyTopic[] =>
  (Array.isArray(raw) ? raw : []).filter((t): t is NotifyTopic => (NOTIFY_TOPICS as readonly string[]).includes(String(t))).sort();

// ── 서버 부르기 ────────────────────────────────────────────────────────────────────────────────────

/**
 * 구독 저장(손님 · 회원). 회원이 topics 를 주면 그 알림만 켬(나머지 끔), 안 주면 고르기 그대로.
 * 손님은 topics 를 비우면 프리미엄 오픈. 같은 브라우저는 다시 불러도 한 줄.
 */
export async function pushSubscribe(db: LiveDb, keys: PushKeys, options: { guest?: boolean; topics?: readonly NotifyTopic[] | null; userAgent?: string | null } = {}): Promise<LiveResult<{ guest: boolean; topics: NotifyTopic[] }>> {
  if (!pushKeysOf({ endpoint: keys.endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } })) return fail("PUSH_INVALID", NOTIFY_TEXT.PUSH_INVALID);
  const topics = options.topics ?? null;
  if (topics && topics.some((t) => !(NOTIFY_TOPICS as readonly string[]).includes(t))) return fail("PUSH_TOPIC", NOTIFY_TEXT.PUSH_TOPIC);
  if (options.guest && topics && (topics.length === 0 || topics.some((t) => !GUEST_TOPICS.includes(t)))) return fail("GUEST_TOPIC", NOTIFY_TEXT.GUEST_TOPIC);
  return done(await db.rpc<Row>(LIVE_RPC.pushSubscribe, {
    p_endpoint: keys.endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth,
    p_topics: topics ? [...new Set(topics)] : null,
    p_user_agent: options.userAgent ? options.userAgent.slice(0, 120) : null,
  }), (raw) => ({ guest: raw?.guest === true, topics: topicsOf(raw?.topics) }));
}

/** 이 브라우저 구독 끊기(같은 브라우저 키 · 또는 로그인한 내 구독). 지웠으면 true. */
export async function pushUnsubscribe(db: LiveDb, keys: Pick<PushKeys, "endpoint" | "auth">): Promise<LiveResult<boolean>> {
  if (!keys.endpoint || keys.endpoint.length > 1000) return fail("PUSH_INVALID", NOTIFY_TEXT.PUSH_INVALID);
  return done(await db.rpc<boolean>(LIVE_RPC.pushUnsubscribe, { p_endpoint: keys.endpoint, p_auth: keys.auth || null }), (raw) => raw === true);
}

export type NotifyPrefs = Record<NotifyTopic, boolean> & { goodTimeHour: number | null };
export type NotifyState = { prefs: NotifyPrefs; devices: number; thisDevice: boolean; appDevices: number; switchOn: boolean; appSwitchOn: boolean };
export function toNotifyPrefs(raw: Row | null | undefined): NotifyPrefs {
  const hour = raw?.good_time_hour;
  return {
    good_time: raw?.good_time === true, race_open: raw?.race_open === true, meetup_eve: raw?.meetup_eve === true,
    dong_meetup: raw?.dong_meetup === true, premium_open: raw?.premium_open === true,
    goodTimeHour: hour === null || hour === undefined || hour === "" || Number.isNaN(Number(hour)) ? null : Number(hour),
  };
}
/** 내 알림 고르기(회원). endpoint 를 주면 이 브라우저가 내 구독인지도. */
export async function getNotifyPrefs(db: LiveDb, endpoint?: string | null): Promise<LiveResult<NotifyState>> {
  return done(await db.rpc<Row>(LIVE_RPC.notifyPrefs, { p_endpoint: endpoint ?? null }), (raw) => ({
    prefs: toNotifyPrefs(raw?.prefs as Row), devices: Number(raw?.devices ?? 0) || 0, thisDevice: raw?.this_device === true,
    appDevices: Number(raw?.app_devices ?? 0) || 0, switchOn: raw?.switch_on === true, appSwitchOn: raw?.app_switch_on === true,
  }));
}

export type NotifyChange = Partial<Record<NotifyTopic, boolean>> & { goodTimeHour?: number | null };
export function notifyHourProblem(hour: number | null | undefined): LiveError | null {
  if (hour === undefined || hour === null) return null;
  return Number.isInteger(hour) && hour >= NOTIFY_LIMITS.hourMin && hour <= NOTIFY_LIMITS.hourMax ? null : { code: "INVALID_INPUT", text: NOTIFY_TEXT.HOUR };
}
/** 알림 고르기 바꾸기(회원 · 설정 "알림" 칸). undefined = 그대로 · goodTimeHour null = 빈 값(07시). */
export async function setNotifyPrefs(db: LiveDb, change: NotifyChange): Promise<LiveResult<NotifyPrefs>> {
  const problem = notifyHourProblem(change.goodTimeHour);
  if (problem) return { ok: false, error: problem };
  return done(await db.rpc<Row>(LIVE_RPC.setNotifyPrefs, {
    p_good_time: change.good_time ?? null, p_race_open: change.race_open ?? null, p_meetup_eve: change.meetup_eve ?? null,
    p_dong_meetup: change.dong_meetup ?? null, p_premium_open: change.premium_open ?? null,
    p_good_time_hour: change.goodTimeHour === undefined ? null : change.goodTimeHour === null ? 0 : change.goodTimeHour,
  }), toNotifyPrefs);
}

// ── 앱 기기(안드로이드 로봄 앱 · FCM 등록 토큰) — 회원만 · 고르기는 위와 같은 표 ──────────────────────────────

/** 서버 app_push_devices 와 같은 규칙: FCM 등록 토큰(기기가 주는 값) 100~4096자 · 영문 · 숫자 · _ : - 만. */
export function fcmTokenOk(token: string | null | undefined): boolean {
  return typeof token === "string" && token.length >= 100 && token.length <= 4096 && /^[A-Za-z0-9_:-]+$/.test(token);
}
const APP_VERSION = /^[0-9A-Za-z.+_-]{1,40}$/;

/** 앱 기기 등록(토큰을 받거나 바뀔 때). topics 를 주면 그 알림만 켬(웹과 같은 고르기) · 안 주면 그대로. */
export async function appPushRegister(db: LiveDb, token: string, options: { appVersion?: string | null; topics?: readonly NotifyTopic[] | null } = {}): Promise<LiveResult<{ topics: NotifyTopic[] }>> {
  if (!fcmTokenOk(token) || (options.appVersion && !APP_VERSION.test(options.appVersion))) return fail("APP_PUSH_INVALID", NOTIFY_TEXT.APP_PUSH_INVALID);
  const topics = options.topics ?? null;
  if (topics && topics.some((t) => !(NOTIFY_TOPICS as readonly string[]).includes(t))) return fail("PUSH_TOPIC", NOTIFY_TEXT.PUSH_TOPIC);
  return done(await db.rpc<Row>(LIVE_RPC.appPushRegister, {
    p_token: token, p_platform: "android", p_app_version: options.appVersion || null, p_topics: topics ? [...new Set(topics)] : null,
  }), (raw) => ({ topics: topicsOf(raw?.topics) }));
}

/** 앱 기기 해지(로그아웃 · 알림 끄기). 내 기기만 · 지웠으면 true. */
export async function appPushUnregister(db: LiveDb, token: string): Promise<LiveResult<boolean>> {
  if (!token || token.length > 4096) return fail("APP_PUSH_INVALID", NOTIFY_TEXT.APP_PUSH_INVALID);
  return done(await db.rpc<boolean>(LIVE_RPC.appPushUnregister, { p_token: token }), (raw) => raw === true);
}
