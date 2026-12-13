"use client";
// 화면 위에 뜨는 것(찾기·동네 고르기·휴대폰에서 이어 하기·더보기)을 어디서든 열기 위한 작은 신호 통로.
import type { SearchKind } from "@/data/search-index";

export type OverlayName = "search" | "region" | "phone" | "more" | "menu" | "login";
/** 찾기 칸(components/search/SearchField)이 찾기 창을 열 때 넘기는 것: 먼저 보일 종류 · 이미 친 말. */
export type SearchHint = { kind?: SearchKind; query?: string };
let searchHint: SearchHint | null = null;

const EVENT = "robom:overlay";

export function openOverlay(name: OverlayName) {
  window.dispatchEvent(new CustomEvent<OverlayName>(EVENT, { detail: name }));
}

export function onOverlay(handler: (name: OverlayName) => void) {
  const listener = (event: Event) => handler((event as CustomEvent<OverlayName>).detail);
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** 찾기 창을 그 종류 먼저(대회 화면 → 대회) 연다. ⌘K 로 열면 힌트 없이 전부. */
export function openSearch(hint: SearchHint = {}) {
  searchHint = hint;
  openOverlay("search");
}

/** 찾기 창이 열릴 때 한 번 읽고 비운다. */
export function takeSearchHint(): SearchHint | null {
  const hint = searchHint;
  searchHint = null;
  return hint;
}
