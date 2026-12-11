// 톡방 여러 창(MASTER_PLAN_V2 ⑱-19 · 판 Talk) — 화면 없이 계산만 하는 층(단위 시험이 빌드 없이 바로 읽음).
// ① 기기 나누기 · 창 배치(펼친 창 · 접힌 띠 · "＋N" 묶음) — 겹침 0 은 여기서 보장한다(쓸 수 있는 폭 안에서만 놓음).
// ② 창 모양 상태(열린 방 · 접힘 · 마지막으로 본 때 · 크게 · 분할 수)를 바꾸는 순수 함수와 저장 모양 검사.
// ③ 새 글 띠(안 읽은 수 · @ 내 이름) 계산.
// 창 모양은 기기마다 따로 기억(이 브라우저 localStorage, 서버에 맞추지 않음 · ⑱-19). 저장은 talk-store.ts 가 한다.

export type TalkDevice = "phone" | "tabletPortrait" | "tabletLandscape" | "pc";

/** ⑱-19 표의 숫자(px). */
export const TALK_SIZE = {
  /** PC 1440+: 펼친 창 너비 · 접힌 띠 너비. */
  pcOpen: 260,
  pcBar: 150,
  /** PC · 태블릿 가로 1024~1439: 펼친 창 너비. */
  wideOpen: 280,
  wideBar: 150,
  /** 창 사이 · "＋N" 묶음 칩 너비. */
  gap: 8,
  more: 56,
} as const;

/** 한 번에 여는 창(펼침 + 접힘). 넘치면 "＋N". */
export const TALK_MAX = { pc: 5, tabletLandscape: 4, tabletPortrait: 2, phone: 1 } as const;
/** 기억하는 창 수(넘치면 가장 오래 안 본 창부터 닫힘). */
export const TALK_REMEMBER = 8;

/** 화면 너비 → 기기. 768 아래 폰 · 1024 아래 태블릿 세로 · 1440 아래 태블릿 가로(PC 1024~1280 포함) · 그 위 PC. */
export function talkDevice(width: number): TalkDevice {
  if (width < 768) return "phone";
  if (width < 1024) return "tabletPortrait";
  if (width < 1440) return "tabletLandscape";
  return "pc";
}

export type TalkWin = {
  roomId: string;
  /** 사용자가 접었나(이름 띠만). */
  collapsed: boolean;
  /** 마지막으로 펼치거나 누른 때(ms). 자리가 모자라면 오래된 창부터 접히고 묶임. */
  focusAt: number;
  /** 마지막으로 펼친 채 본 때(ms) — 이 뒤에 받은 안 읽은 수만 띠에 보인다. */
  seenAt: number;
};

export type TalkDockState = {
  /** 화면 왼쪽 → 오른쪽 순서(새 창은 오른쪽 끝). */
  wins: TalkWin[];
  /** "크게" = 톡 전체 화면(왼쪽 방 목록 + 오른쪽 분할). */
  big: boolean;
  /** 크게일 때 나눌 수(PC 1~4 · 태블릿 1~2). */
  split: number;
};

export const EMPTY_DOCK: TalkDockState = { wins: [], big: false, split: 2 };

export type PlacedWin = { roomId: string; shape: "open" | "bar"; /** 자리가 모자라 저절로 접힘(사용자가 접은 것 아님). */ forced: boolean; width: number };
export type DockLayout = {
  device: TalkDevice;
  /** 화면 순서대로 놓인 창. 폰은 지금 방 하나. */
  placed: PlacedWin[];
  /** "＋N" 묶음에 들어간 방(화면 순서). */
  overflow: string[];
  /** 놓인 것 전체 너비(＋N 칩 포함). 쓸 수 있는 폭을 넘지 않는다. */
  used: number;
  /** 폰: 위 칩 줄에 보일 방(열린 방 전부, 화면 순서). */
  chips: string[];
};

const byFocus = (a: TalkWin, b: TalkWin) => b.focusAt - a.focusAt;

/**
 * 창 놓기. avail = 창 줄이 쓸 수 있는 폭(옆 메뉴를 뺀 화면 폭 − 양옆 여백).
 * 최근에 본 창부터 자리를 받는다: 펼친 창 → (자리 없으면) 접힌 띠 → (그래도 없으면) "＋N".
 */
/** 창 줄 양옆 여백. */
export const TALK_EDGE = 8;
/**
 * 창 줄이 쓸 수 있는 폭 = 화면 폭 − 본문 왼쪽(옆 메뉴) − 오른쪽 곁칸(`--frame-right`, 예: 플랜 화면 폰 미리보기) − 양옆 여백.
 * ⑱-19 창 수(1440 펼친 3 + 접힌 2 · 1680 펼친 4)는 이 폭 안에서 센다 — 모자라면 layoutDock 이 펼친 창을 접힌 띠 · ＋N 으로.
 */
export function dockAvail(vw: number, left: number, frameRight = 0): number {
  return Math.max(0, vw - left - Math.max(0, frameRight) - 2 * TALK_EDGE);
}

export function layoutDock(device: TalkDevice, avail: number, wins: readonly TalkWin[]): DockLayout {
  const all = wins.map((win) => win.roomId);
  if (device === "phone") {
    const now = [...wins].sort(byFocus)[0];
    if (!now) return { device, placed: [], overflow: [], used: 0, chips: [] };
    const width = Math.max(0, avail);
    return { device, placed: [{ roomId: now.roomId, shape: now.collapsed ? "bar" : "open", forced: false, width }], overflow: [], used: width, chips: all };
  }
  const { gap, more } = TALK_SIZE;
  let openW: number, barW: number, maxOpen: number;
  const maxAll = TALK_MAX[device];
  if (device === "tabletPortrait") {
    // 아래에 반반: 두 칸이 폭을 나눠 가짐(접힌 띠도 같은 너비, 높이만 낮음).
    const room = wins.length > 2 ? avail - 2 * gap - more : avail - gap;
    openW = barW = Math.max(0, Math.floor(room / 2));
    maxOpen = 2;
  } else if (device === "tabletLandscape") {
    openW = TALK_SIZE.wideOpen;
    barW = TALK_SIZE.wideBar;
    maxOpen = avail >= 4 * openW + 3 * gap ? 4 : 3;
  } else {
    openW = TALK_SIZE.pcOpen;
    barW = TALK_SIZE.pcBar;
    // 1440(옆 메뉴 빼면 1,192): 펼친 3 + 접힌 2. 1680(1,432)부터 펼친 4.
    maxOpen = avail >= 4 * openW + barW + 4 * gap ? 4 : 3;
  }
  const shape = new Map<string, PlacedWin>();
  let used = 0;
  let opens = 0;
  const sum = () => [...shape.values()].reduce((total, win, index) => total + (index ? gap : 0) + win.width, 0);
  const order = [...wins].sort(byFocus);
  for (const win of order) {
    if (shape.size >= maxAll) break;
    const lead = shape.size ? gap : 0;
    if (!win.collapsed && opens < maxOpen && used + lead + openW <= avail) {
      shape.set(win.roomId, { roomId: win.roomId, shape: "open", forced: false, width: openW });
      used += lead + openW;
      opens += 1;
    } else if (used + lead + barW <= avail) {
      shape.set(win.roomId, { roomId: win.roomId, shape: "bar", forced: !win.collapsed, width: barW });
      used += lead + barW;
    }
  }
  // 넘친 창이 있으면 ＋N 칩 자리를 만든다: 가장 오래 안 본 접힌 띠부터 묶음으로 → 띠가 없으면 오래된 펼친 창을 접고 → 그래도 모자라면 묶음으로.
  while (wins.length > shape.size && shape.size > 0 && used + gap + more > avail) {
    const old = order.filter((win) => shape.has(win.roomId)).reverse();
    const bar = old.find((win) => shape.get(win.roomId)!.shape === "bar");
    const opensNow = old.filter((win) => shape.get(win.roomId)!.shape === "open");
    if (bar) shape.delete(bar.roomId);
    else if (barW < openW && opensNow.length > 1) shape.set(opensNow[0].roomId, { roomId: opensNow[0].roomId, shape: "bar", forced: true, width: barW });
    else shape.delete(old[0].roomId);
    used = sum();
  }
  const overflow = all.filter((id) => !shape.has(id));
  if (overflow.length) used += (shape.size ? gap : 0) + more;
  const placed = wins.filter((win) => shape.has(win.roomId)).map((win) => shape.get(win.roomId)!);
  return { device, placed, overflow, used: Math.max(0, used), chips: [] };
}

// ── 상태 바꾸기(순수) ──────────────────────────────────────────────────────────────────────────────

/** 방 열기(이미 있으면 펼치고 앞으로). 새 창은 오른쪽 끝. 기억 수를 넘으면 가장 오래 안 본 창을 닫는다. */
export function openWin(state: TalkDockState, roomId: string, now: number): TalkDockState {
  if (!roomId) return state;
  const have = state.wins.find((win) => win.roomId === roomId);
  if (have) return focusWin(state, roomId, now);
  let wins = [...state.wins, { roomId, collapsed: false, focusAt: now, seenAt: now }];
  while (wins.length > TALK_REMEMBER) {
    const oldest = [...wins].sort(byFocus).at(-1)!;
    wins = wins.filter((win) => win !== oldest);
  }
  return { ...state, wins };
}
/** 누름 · 펼치기: 펼치고 지금 본 것으로. */
export function focusWin(state: TalkDockState, roomId: string, now: number): TalkDockState {
  return { ...state, wins: state.wins.map((win) => (win.roomId === roomId ? { ...win, collapsed: false, focusAt: now, seenAt: now } : win)) };
}
/** 접기(이름 띠만). 접은 때까지 본 것으로 친다. */
export function collapseWin(state: TalkDockState, roomId: string, now: number): TalkDockState {
  return { ...state, wins: state.wins.map((win) => (win.roomId === roomId ? { ...win, collapsed: true, seenAt: now } : win)) };
}
/** 펼친 채 보고 있는 창들은 계속 "본 것"(새 말이 와도 띠 숫자가 되지 않게). */
export function markSeen(state: TalkDockState, roomIds: readonly string[], now: number): TalkDockState {
  if (!roomIds.length) return state;
  const set = new Set(roomIds);
  return { ...state, wins: state.wins.map((win) => (set.has(win.roomId) ? { ...win, seenAt: now } : win)) };
}
export function closeWin(state: TalkDockState, roomId: string): TalkDockState {
  const wins = state.wins.filter((win) => win.roomId !== roomId);
  return { ...state, wins, big: wins.length ? state.big : false };
}
/** 창 순서 옮기기(⋯ 메뉴 왼쪽으로 · 오른쪽으로). 끌기 부품이 들어오면 같은 함수를 부른다(moveWinTo). */
export function moveWin(state: TalkDockState, roomId: string, dir: -1 | 1): TalkDockState {
  const from = state.wins.findIndex((win) => win.roomId === roomId);
  return from < 0 ? state : moveWinTo(state, roomId, from + dir);
}
export function moveWinTo(state: TalkDockState, roomId: string, to: number): TalkDockState {
  const from = state.wins.findIndex((win) => win.roomId === roomId);
  if (from < 0) return state;
  const target = Math.max(0, Math.min(state.wins.length - 1, to));
  if (target === from) return state;
  const wins = [...state.wins];
  const [win] = wins.splice(from, 1);
  wins.splice(target, 0, win);
  return { ...state, wins };
}

/** 크게일 때 나눌 수 고르기(기기마다). */
export function splitChoices(device: TalkDevice): number[] {
  return device === "pc" ? [1, 2, 3, 4] : device === "tabletLandscape" ? [1, 2, 3] : device === "tabletPortrait" ? [1, 2] : [1];
}
export function setBig(state: TalkDockState, big: boolean): TalkDockState {
  return { ...state, big: big && state.wins.length > 0 };
}
export function setSplit(state: TalkDockState, split: number): TalkDockState {
  return { ...state, split: Math.max(1, Math.min(4, Math.trunc(split) || 1)) };
}
/** 크게에서 칸에 보일 방: 최근에 본 창부터 split 개(화면 순서). */
export function bigPanes(state: TalkDockState, device: TalkDevice): string[] {
  const n = Math.min(state.split, Math.max(...splitChoices(device)));
  const pick = new Set([...state.wins].sort(byFocus).slice(0, n).map((win) => win.roomId));
  return state.wins.filter((win) => pick.has(win.roomId)).map((win) => win.roomId);
}

/** 지금 실시간으로 받는 방: 펼쳐 보이는 창만(접힌 띠 · ＋N 은 받지 않음). 크게면 칸에 보이는 방. */
export function liveRooms(state: TalkDockState, layout: DockLayout): string[] {
  if (state.big) return bigPanes(state, layout.device);
  return layout.placed.filter((win) => win.shape === "open").map((win) => win.roomId);
}

// ── 저장 모양 ──────────────────────────────────────────────────────────────────────────────────────

const ROOM_ID = /^[A-Za-z0-9_-]{1,80}$/;
/** 저장된 값 → 상태. 모양이 틀리면 빈 상태(오래된 값 · 손댄 값). */
export function parseDock(raw: unknown): TalkDockState {
  if (!raw || typeof raw !== "object") return EMPTY_DOCK;
  const value = raw as Record<string, unknown>;
  const list = Array.isArray(value.wins) ? value.wins : [];
  const seen = new Set<string>();
  const wins: TalkWin[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const w = item as Record<string, unknown>;
    const roomId = typeof w.roomId === "string" ? w.roomId : "";
    if (!ROOM_ID.test(roomId) || seen.has(roomId)) continue;
    seen.add(roomId);
    const focusAt = Number.isFinite(Number(w.focusAt)) ? Number(w.focusAt) : 0;
    const seenAt = Number.isFinite(Number(w.seenAt)) ? Number(w.seenAt) : 0;
    wins.push({ roomId, collapsed: w.collapsed === true, focusAt, seenAt });
    if (wins.length >= TALK_REMEMBER) break;
  }
  const split = Number(value.split);
  return { wins, big: value.big === true && wins.length > 0, split: Number.isInteger(split) && split >= 1 && split <= 4 ? split : 2 };
}

// ── 새 글 띠 ──────────────────────────────────────────────────────────────────────────────────────

const WORD = /[0-9A-Za-z가-힣_]/;
/** 글에 "@내이름" 이 있나(뒤에 이름 글자가 더 붙으면 다른 사람). */
export function mentions(body: string, nickname: string): boolean {
  if (!nickname) return false;
  const needle = `@${nickname}`;
  let at = body.indexOf(needle);
  while (at >= 0) {
    const after = body[at + needle.length];
    if (!after || !WORD.test(after)) return true;
    at = body.indexOf(needle, at + 1);
  }
  return false;
}

export type BarBadge = { count: number; mention: boolean };
/**
 * 접힌 띠 · ＋N · 폰 칩의 새 글 표시. 서버 숫자(60초마다 한 번)는 마지막으로 본 뒤에 받은 것만 믿는다
 * (펼쳐 읽은 뒤 접으면, 다음 숫자가 올 때까지 0).
 */
export function barBadge(input: { unread: number | null | undefined; lastBody: string | null | undefined; nickname: string; seenAt: number; countsAt: number }): BarBadge {
  const fresh = input.countsAt > input.seenAt;
  const count = fresh ? Math.max(0, Math.min(99, Math.trunc(input.unread ?? 0))) : 0;
  return { count, mention: count > 0 && mentions(input.lastBody ?? "", input.nickname) };
}
