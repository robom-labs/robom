// 방 목록 숫자(안 읽은 수 · 마지막 말) 가볍게 받기를 한 줄로 모음(⑱-19 무게): 톡방 목록 · 접힌 톡 창 · 폰 칩이
// 같은 화면에 함께 있어도 서버 부름은 60초에 한 번(list_room_groups 하나), 화면이 보일 때만(pollWhileVisible).
import { pollWhileVisible } from "@/lib/live/meet-v2";

/** 같은 목록 숫자를 쓰는 곳들이 함께 쓰는 시계. 처음 켤 때는 이미 받은 숫자가 있으니 건너뛰고, 다시 보일 때는 바로 한 번. */
export function createRoomsPoll(start: (tick: () => void) => () => void) {
  const users = new Map<symbol, () => void>();
  let stop: (() => void) | null = null;
  let first = true;
  const tick = () => {
    if (first) { first = false; return; }
    const run = [...users.values()].at(-1);
    run?.();
  };
  return (run: () => void): (() => void) => {
    const me = Symbol("user");
    users.set(me, run);
    if (!stop) { first = true; stop = start(tick); }
    return () => {
      users.delete(me);
      if (!users.size && stop) { stop(); stop = null; }
    };
  };
}

/** 60초. */
export const ROOMS_EVERY = 60_000;

let hub: ((run: () => void) => () => void) | null = null;
/** 브라우저에서 하나: 방 목록 숫자를 60초마다(보일 때만). 끄는 함수를 돌려줌. */
export function pollRooms(run: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  hub ??= createRoomsPoll((tick) => pollWhileVisible(document, tick, ROOMS_EVERY));
  return hub(run);
}
