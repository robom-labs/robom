"use client";
// 화면에서 쓰는 작은 훅: 서버 렌더와 첫 브라우저 렌더가 같게(하이드레이션 어긋남 없이) 시작하고, 붙은 뒤 진짜 값으로 바뀐다.
import { useSyncExternalStore } from "react";
import { AUTH_CONFIGURED, authAvailable } from "@/lib/auth";

const never = () => () => {};

/** 이 브라우저에서 로그인 창구가 붙나(가짜 포함). 서버에서는 빌드 값. */
export function useAuthAvailable() {
  return useSyncExternalStore(never, authAvailable, () => AUTH_CONFIGURED);
}

/** 주소의 ?이름=값. 서버에서는 null. */
export function useQueryParam(name: string) {
  return useSyncExternalStore(never, () => new URLSearchParams(window.location.search).get(name), () => null);
}

/** 앱 안 브라우저(카카오톡·인스타그램·네이버 앱 등). 구글은 여기서 로그인을 막는다. */
export function useInAppBrowser() {
  return useSyncExternalStore(never, () => /KAKAOTALK|Instagram|FBAN|FBAV|NAVER\(|Line\/|DaumApps|everytimeApp/i.test(navigator.userAgent), () => false);
}

/** 안드로이드의 앱 안 브라우저에서 지금 쪽을 Chrome 으로 여는 주소(Chrome 이 없으면 기본 브라우저). 안드로이드가 아니면 빈 글. */
export function useChromeLink() {
  return useSyncExternalStore(never, () => {
    if (!/Android/i.test(navigator.userAgent)) return "";
    const here = `${window.location.host}${window.location.pathname}${window.location.search}`;
    return `intent://${here}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(`https://${here}`)};end`;
  }, () => "");
}

/** 넓은 화면(PC·태블릿 가로)인가. */
export function useWide(query = "(min-width: 1024px)") {
  return useSyncExternalStore(
    (onChange) => { const media = window.matchMedia(query); media.addEventListener("change", onChange); return () => media.removeEventListener("change", onChange); },
    () => window.matchMedia(query).matches,
    () => true,
  );
}
