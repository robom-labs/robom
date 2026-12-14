// 톡 창 상태 한 곳(⑱-19): 어느 화면에서든 openTalk(방 id) 로 창을 연다. 이 브라우저 localStorage 에만 저장(기기마다 따로 · 서버에 맞추지 않음).
// 다른 탭에서 바꾸면 storage 알림으로 같이 바뀐다. 치던 글도 창마다(방마다) 남는다.
import { EMPTY_DOCK, closeWin, collapseWin, focusWin, markSeen, moveWin, moveWinTo, openWin, parseDock, setBig, setSplit, type TalkDockState } from "./dock";

export const DOCK_KEY = "robom.talk.dock.v1";
export const DRAFT_KEY = "robom.talk.drafts.v1";
/** 치던 글 한 방에 남기는 길이(서버 한 말 500자). */
export const DRAFT_MAX = 500;

type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;
type Listener = () => void;

export type TalkStore = {
  get: () => TalkDockState;
  subscribe: (fn: Listener) => () => void;
  open: (roomId: string) => void;
  focus: (roomId: string) => void;
  collapse: (roomId: string) => void;
  close: (roomId: string) => void;
  move: (roomId: string, dir: -1 | 1) => void;
  moveTo: (roomId: string, index: number) => void;
  seen: (roomIds: readonly string[]) => void;
  big: (on: boolean) => void;
  split: (n: number) => void;
  draft: (roomId: string) => string;
  setDraft: (roomId: string, text: string) => void;
  /** 다른 탭에서 저장한 값을 다시 읽음(storage 알림). */
  reload: () => void;
};

function readJson(storage: Storage | null, key: string): unknown {
  if (!storage) return null;
  try { const raw = storage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function writeJson(storage: Storage | null, key: string, value: unknown) {
  if (!storage) return;
  try { storage.setItem(key, JSON.stringify(value)); } catch { /* 꽉 참 · 막힘: 이번 화면에서만 */ }
}
function parseDrafts(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, text] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof text === "string" && text && /^[A-Za-z0-9_-]{1,80}$/.test(id)) out[id] = text.slice(0, DRAFT_MAX);
  }
  return out;
}

const without = (map: Record<string, string>, key: string) => {
  const next = { ...map };
  delete next[key];
  return next;
};

export function createTalkStore(storage: Storage | null, clock: () => number = Date.now): TalkStore {
  let state: TalkDockState = parseDock(readJson(storage, DOCK_KEY));
  let drafts = parseDrafts(readJson(storage, DRAFT_KEY));
  const listeners = new Set<Listener>();
  const emit = () => { for (const fn of listeners) fn(); };
  const set = (next: TalkDockState) => {
    if (next === state) return;
    state = next;
    writeJson(storage, DOCK_KEY, state);
    emit();
  };
  return {
    get: () => state,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    open: (roomId) => set(openWin(state, roomId, clock())),
    focus: (roomId) => set(focusWin(state, roomId, clock())),
    collapse: (roomId) => set(collapseWin(state, roomId, clock())),
    close: (roomId) => {
      set(closeWin(state, roomId));
      if (drafts[roomId] !== undefined) { drafts = without(drafts, roomId); writeJson(storage, DRAFT_KEY, drafts); }
    },
    move: (roomId, dir) => set(moveWin(state, roomId, dir)),
    moveTo: (roomId, index) => set(moveWinTo(state, roomId, index)),
    seen: (roomIds) => set(markSeen(state, roomIds, clock())),
    big: (on) => set(setBig(state, on)),
    split: (n) => set(setSplit(state, n)),
    draft: (roomId) => drafts[roomId] ?? "",
    setDraft: (roomId, text) => {
      const clean = text.slice(0, DRAFT_MAX);
      if ((drafts[roomId] ?? "") === clean) return;
      drafts = clean ? { ...drafts, [roomId]: clean } : without(drafts, roomId);
      writeJson(storage, DRAFT_KEY, drafts);
    },
    reload: () => {
      state = parseDock(readJson(storage, DOCK_KEY));
      drafts = parseDrafts(readJson(storage, DRAFT_KEY));
      emit();
    },
  };
}

let shared: TalkStore | null = null;
/** 브라우저에서 하나(서버 그림에서는 빈 상태 · 저장 없음). */
export function talkStore(): TalkStore {
  if (shared) return shared;
  const storage = typeof window === "undefined" ? null : (() => { try { return window.localStorage; } catch { return null; } })();
  shared = createTalkStore(storage);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (event) => { if (event.key === DOCK_KEY || event.key === DRAFT_KEY) shared?.reload(); });
  }
  return shared;
}
/** 어느 화면에서든: 이 방 톡 창 열기(이미 있으면 펼치고 앞으로). */
export function openTalk(roomId: string) {
  talkStore().open(roomId);
}
export { EMPTY_DOCK };
