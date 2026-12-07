// 러닝 이모티콘(톡방 전용, 24판 §15-14). 12세트 × 16개 = 192개. 그림은 public/stickers/<set>/<nn>.svg
// (디자인 보드 stickers/index.json 에서 옮김, 글자는 선으로 바뀐 SVG). 파일이 없을 때를 위해 자리표시 그림도 남겨 둔다.
import raw from "./meet-stickers.json";

export type StickerGlyph = "shoe" | "sun" | "cloud" | "rain" | "snow" | "wind" | "dust" | "bib" | "medal" | "flag" | "cup" | "wave" | "clock" | "pin" | "heart" | "check" | "star" | "run";
export type Sticker = { set: StickerSetId; n: number; glyph: StickerGlyph; text?: string; name: string };
export type StickerSetId = "shoe" | "weather" | "race" | "meetup" | "sweaty" | "react" | "excuse" | "lace" | "watch" | "gel" | "pigeon" | "roller";

type IndexFile = { sets: { set: StickerSetId; name: string }[]; stickers: { set: StickerSetId; file: string; label: string; hasText: boolean }[] };
const index = raw as IndexFile;
const GLYPH: Record<StickerSetId, StickerGlyph> = { shoe: "shoe", weather: "sun", race: "medal", meetup: "wave", sweaty: "run", react: "heart", excuse: "clock", lace: "shoe", watch: "clock", gel: "cup", pigeon: "wave", roller: "run" };
const COLOR: Record<StickerSetId, string> = { shoe: "#f35f46", weather: "#5b8dff", race: "#8b5cf6", meetup: "#1fbf75", sweaty: "#ffb21a", react: "#ff6b9a", excuse: "#a0703c", lace: "#5c6b80", watch: "#2c5bd6", gel: "#0a6a3c", pigeon: "#7a5226", roller: "#6a3fd0" };

/** 세트 탭 12개(러닝화 친구 … 폼롤러 씨). 순서·이름(탭 제목)·그림 이름(alt)은 index.json 그대로. */
export const STICKER_SETS: { id: StickerSetId; name: string; color: string; items: Sticker[] }[] = index.sets.map(({ set, name }) => ({
  id: set,
  name,
  color: COLOR[set],
  items: index.stickers.filter((item) => item.set === set).map((item) => ({
    set,
    n: Number(item.file.split("/")[1].slice(0, 2)),
    glyph: GLYPH[set],
    name: item.label,
    text: item.hasText ? item.label : undefined,
  })),
}));

export const findSticker = (set: StickerSetId, n: number) => STICKER_SETS.find((item) => item.id === set)?.items.find((item) => item.n === n);
/** 연속으로 보낼 수 있는 이모티콘 수(도배 막기). */
export const STICKER_STREAK_MAX = 3;
/** 크기(24판 §15-14): 보낸 이모티콘 PC 160px · 휴대폰 140px(CSS), 고르는 판 칸 88px(4×4), 최근 줄 72px. */
export const STICKER_SIZE = 160;
export const STICKER_CELL = 88;
export const STICKER_RECENT = 72;
/** 그림 파일이 준비되면 true 로 바꾸고 public/stickers/<set>/<nn>.svg 를 쓴다. */
export const STICKER_FILES_READY = true;
export const stickerSrc = (sticker: Pick<Sticker, "set" | "n">) => `/stickers/${sticker.set}/${String(sticker.n).padStart(2, "0")}.svg`;
