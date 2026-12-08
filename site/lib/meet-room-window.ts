// 톡방 방 창(REVISION §55): 카톡처럼 방마다 따로 뜨는 창. PC(768px 이상)는 window.open 으로 작은 창(420×760),
// 방마다 창 이름이 달라 여러 방을 나란히 띄울 수 있다. 폰이나 창이 막힌 브라우저는 같은 탭에서 연다.
export const ROOM_WINDOW = { width: 420, height: 760 } as const;

/** 방 창 주소. 정적 사이트라 방 id 는 주소 뒤 ?room= 으로 받는다. */
export function roomHref(roomId: string) {
  return `/meet/chat/room/?room=${encodeURIComponent(roomId)}`;
}

/** 창 이름(같은 방을 두 번 누르면 새 창 대신 그 창을 앞으로). 영문·숫자만. */
export function roomWindowName(roomId: string) {
  return `robom-room-${roomId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 40) || "x"}`;
}

/** 넓은 화면에서 따로 뜨는 창을 쓸지. */
export function wantsPopup(win: Pick<Window, "matchMedia"> & { innerWidth: number }) {
  return win.innerWidth >= 768 && !win.matchMedia("(pointer: coarse)").matches;
}

/** 방 열기. 따로 뜨는 창이 열리면 true, 같은 탭으로 가면 false. */
export function openRoomWindow(roomId: string): boolean {
  const href = roomHref(roomId);
  if (typeof window === "undefined") return false;
  if (wantsPopup(window)) {
    const { width, height } = ROOM_WINDOW;
    const left = Math.max(0, (window.screenX || 0) + window.outerWidth - width - 40);
    const top = Math.max(0, (window.screenY || 0) + 60);
    const opened = window.open(href, roomWindowName(roomId), `popup=yes,width=${width},height=${height},left=${left},top=${top}`);
    if (opened) { try { opened.focus(); } catch { /* 다른 창 */ } return true; }
  }
  window.location.assign(href);
  return false;
}

/** 방 창 안에서 "목록으로": 따로 뜬 창이면 닫고(목록 창이 뒤에 있음), 아니면 목록으로 간다. */
export function leaveRoomWindow() {
  if (typeof window === "undefined") return;
  if (window.opener && !window.opener.closed) {
    try { window.opener.focus(); } catch { /* 다른 창 */ }
    window.close();
    return;
  }
  window.location.assign("/meet/chat/");
}
