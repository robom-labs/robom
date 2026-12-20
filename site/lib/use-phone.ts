"use client";
// 휴대폰인지. 타이머와 [시작]은 휴대폰에서만 나와요(12/20): 태블릿 · PC 는 훈련을 짜고 보는 화면.
// 좁은 화면이거나, 손가락으로 쓰는 낮은 화면(눕힌 휴대폰)이면 휴대폰으로 봐요.
import { useSyncExternalStore } from "react";

const PHONE = "(max-width: 767px), (max-height: 500px) and (pointer: coarse)";
const subscribe = (callback: () => void) => { const query = window.matchMedia(PHONE); query.addEventListener("change", callback); return () => query.removeEventListener("change", callback); };

export const isPhone = () => window.matchMedia(PHONE).matches;
/** 서버 그림과 첫 그림에서는 false(단추가 나왔다가 사라지지 않게). */
export const usePhone = () => useSyncExternalStore(subscribe, isPhone, () => false);
