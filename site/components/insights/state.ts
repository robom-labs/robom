// 분석 화면 공용 상태: 계산된 분석 값(useInsights)과 사전 체험으로 연 칸(useInsightTaste).
// 지금은 예시 러너 피리의 미리 보기 자료만 계산한다. 로그인한 사람의 자료는 s4-live 의 자료 층이
// InsightsSource 를 채워 setInsightsSource() 로 넘기면 같은 화면이 그 자료로 다시 그려진다.
import { useSyncExternalStore } from "react";
// 분석 화면 모양은 이 모듈 하나에서만 부른다(여러 곳에서 부르면 CSS 만 든 빈 조각이 생겨 빌드가 없는 파일을 가리킨다).
import "./insights.css";
import { insightsPreview, insightsPreviewFor } from "@/data/insights-preview";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { buildInsights, type Insights } from "@/lib/insights/build";
import type { InsightsSource } from "@/lib/insights/types";
import { TASTE_LIMIT } from "@/lib/site";

// ── 자료 ──
let source: InsightsSource = insightsPreview;
let built: Insights | null = null;
const SOURCE_EVENT = "robom:insights-source";

export function setInsightsSource(next: InsightsSource) {
  source = next;
  built = null;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SOURCE_EVENT));
}
export const getInsightsSource = () => source;
function snapshot() {
  if (!built) built = buildInsights(source);
  return built;
}
const serverSnapshot = (() => { let cached: Insights | null = null; return () => (cached ??= buildInsights(insightsPreview)); })();
function subscribeSource(onChange: () => void) {
  window.addEventListener(SOURCE_EVENT, onChange);
  return () => window.removeEventListener(SOURCE_EVENT, onChange);
}
// 예시 러너 자료면 날짜를 미리 보기 시계(lib/preview-clock)로 민다(서버 렌더·첫 하이드레이션은 이야기 날짜 그대로).
const shiftedBuilt = new Map<number, Insights>();
function previewBuilt(offset: number) {
  let hit = shiftedBuilt.get(offset);
  if (!hit) { hit = buildInsights(insightsPreviewFor(offset)); shiftedBuilt.set(offset, hit); }
  return hit;
}
export function useInsights(): Insights {
  const base = useSyncExternalStore(subscribeSource, snapshot, serverSnapshot);
  const raw = useSyncExternalStore(subscribeSource, getInsightsSource, () => insightsPreview);
  const offset = usePreviewClock().offset;
  return raw === insightsPreview && offset ? previewBuilt(offset) : base;
}
export function useInsightsSource(): InsightsSource {
  const raw = useSyncExternalStore(subscribeSource, getInsightsSource, () => insightsPreview);
  const offset = usePreviewClock().offset;
  return raw === insightsPreview ? insightsPreviewFor(offset) : raw;
}

// ── 사전 체험(분석 칸 3개까지, 이 브라우저에 기억) ──
const TASTE_KEY = "robom:insights:taste:v1";
const TASTE_EVENT = "robom:insights-taste";
let memory: string[] = [];
let cacheRaw: string | null = null;
let cacheList: string[] = [];
const EMPTY: string[] = [];

function readRaw() {
  try { return window.localStorage.getItem(TASTE_KEY); } catch { return null; }
}
function tasteSnapshot(): string[] {
  const raw = readRaw();
  if (raw === null) return memory;
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      const parsed: unknown = JSON.parse(raw);
      cacheList = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, TASTE_LIMIT) : [];
    } catch { cacheList = []; }
  }
  return cacheList;
}
function subscribeTaste(onChange: () => void) {
  window.addEventListener(TASTE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(TASTE_EVENT, onChange); window.removeEventListener("storage", onChange); };
}
export function useInsightTaste() {
  return useSyncExternalStore(subscribeTaste, tasteSnapshot, () => EMPTY);
}
/** 분석 칸 하나를 사전 체험으로 연다. 이미 3개를 열었으면 false. */
export function openInsightTaste(id: string) {
  const now = tasteSnapshot();
  if (now.includes(id)) return true;
  if (now.length >= TASTE_LIMIT) return false;
  const next = [...now, id];
  memory = next;
  try { window.localStorage.setItem(TASTE_KEY, JSON.stringify(next)); } catch { /* 저장이 막힌 브라우저: 이 화면에서만 기억 */ }
  window.dispatchEvent(new Event(TASTE_EVENT));
  return true;
}
