// 톡 창 한 줄 모양(⑱-19). 방 창(ChatBoard)과 같은 자료(ChatItem: 미리 보기 · 서버 toChatItems)를 작은 창에 맞게 줄인다.
// 화면 없이 계산만(단위 시험이 바로 읽음).
import type { ChatItem } from "@/data/meet-preview";

export type TalkLine =
  | { k: "day"; id: string; text: string }
  | { k: "sys"; id: string; text: string }
  | { k: "msg"; id: string; who: string; text: string; time: string; mine: boolean; masked: boolean; mention: boolean }
  /** 거른 말 · 가린 글: "가려진 글"로만(지운 것이 아님 · ⑱-20). */
  | { k: "hidden"; id: string; who: string; time: string; mine: boolean }
  | { k: "sticker"; id: string; who: string; set: string; n: number; time: string; mine: boolean }
  | { k: "meet"; id: string; who: string; meetId: string; time: string; mine: boolean };

const plain = (parts: Extract<ChatItem, { k: "msg" }>["parts"]) => parts.map((part) => (part.t === "text" ? part.v : part.label)).join("");

/** ChatItem → 톡 창 줄. me = 내 닉네임(내 말 · @ 내 이름). */
export function toTalkLines(items: readonly ChatItem[], me: string, mentionOf: (body: string) => boolean = () => false): TalkLine[] {
  const out: TalkLine[] = [];
  for (const item of items) {
    if (item.k === "date") out.push({ k: "day", id: item.id, text: item.text });
    else if (item.k === "sys") out.push({ k: "sys", id: item.id, text: item.text });
    else if (item.k === "msg") {
      const text = plain(item.parts);
      out.push({ k: "msg", id: item.id, who: item.who, text, time: item.time, mine: item.who === me, masked: item.parts.some((part) => part.t !== "text"), mention: item.who !== me && mentionOf(text) });
    } else if (item.k === "filtered") out.push({ k: "hidden", id: item.id, who: item.who, time: item.time, mine: item.who === me });
    else if (item.k === "sticker") out.push({ k: "sticker", id: item.id, who: item.who, set: item.set, n: item.n, time: item.time, mine: item.who === me });
    else if (item.k === "meet") out.push({ k: "meet", id: item.id, who: item.who, meetId: item.meetId, time: item.time, mine: item.who === me });
  }
  return out;
}

/** 같은 사람이 잇달아 말하면 이름 · 얼굴은 첫 줄에만. */
export function showsHead(lines: readonly TalkLine[], index: number): boolean {
  const line = lines[index];
  if (!("who" in line) || line.mine) return false;
  const prev = lines[index - 1];
  return !prev || !("who" in prev) || prev.who !== line.who;
}
