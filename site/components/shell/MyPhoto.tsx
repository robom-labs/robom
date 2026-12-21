"use client";
// 내 사진 동그라미(시안 2판 FrameA · PcA). 회원 = 내가 올린 사진, 없으면 기본 그림(해 뜰 녘 강변 길 · 사람 없음). 손님 = 사람 그림 동그라미.
// 사진은 이 기기에만(localStorage robom.me.photo, data URL). 서버로 보내지 않는다.
import { useSyncExternalStore } from "react";
import { NavIcon } from "../nav-icons";

export const PHOTO_KEY = "robom.me.photo";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); window.addEventListener("storage", fn); return () => { listeners.delete(fn); window.removeEventListener("storage", fn); }; };
const read = () => { try { return localStorage.getItem(PHOTO_KEY); } catch { return null; } };
export function setMyPhoto(dataUrl: string | null) {
  try { if (dataUrl) localStorage.setItem(PHOTO_KEY, dataUrl); else localStorage.removeItem(PHOTO_KEY); } catch { /* 저장 못 하면 이번만 */ }
  listeners.forEach((fn) => fn());
}
export const useMyPhoto = () => useSyncExternalStore(subscribe, read, () => null);

function Dawn({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" style={{ display: "block" }}>
      <defs><linearGradient id="mp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#27466f" /><stop offset=".62" stopColor="#e98a5b" /><stop offset="1" stopColor="#f6c58a" /></linearGradient></defs>
      <rect width="40" height="40" fill="url(#mp-sky)" />
      <circle cx="27" cy="21" r="5.5" fill="#ffe6bb" />
      <path d="M0 26C6 21 11 23 16 20S26 24 31 22S37 20 40 21V40H0z" fill="#3b5273" opacity=".85" />
      <path d="M0 31C7 27 13 30 21 28S33 27 40 29V40H0z" fill="#1d3250" />
      <path d="M17 40C18 35 21 32.5 23.5 31C25 30 24.5 29 23 28.6" fill="none" stroke="#f3c79a" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** guest = 손님(사람 그림). ring = 코랄 테. */
export function MyPhoto({ size = 40, guest = false, ring = true }: { size?: number; guest?: boolean; ring?: boolean }) {
  const photo = useMyPhoto();
  if (guest) return <span className="mp mp-guest" style={{ width: size, height: size }}><NavIcon name="me" size={Math.round(size * 0.55)} /></span>;
  return (
    <span className="mp" data-ring={ring || undefined} style={{ width: size, height: size }}>
      {photo ? <img src={photo} alt="" width={size} height={size} /> : <Dawn size={size} />}
    </span>
  );
}
