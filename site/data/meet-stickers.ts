// 러닝 이모티콘(톡방 전용, 24판 §15-14). 1단계 4세트 × 16개. 그림(SVG)이 오면 public/stickers/<set>/<nn>.svg 로 바꾼다.
// 그 전까지는 같은 자리에 자리표시 그림(components/meet/Sticker.tsx)을 그린다. 절반은 짧은 한글 말이 붙는다.
export type StickerGlyph = "shoe" | "sun" | "cloud" | "rain" | "snow" | "wind" | "dust" | "bib" | "medal" | "flag" | "cup" | "wave" | "clock" | "pin" | "heart" | "check" | "star" | "run";
export type Sticker = { set: StickerSetId; n: number; glyph: StickerGlyph; text?: string; name: string };
export type StickerSetId = "shoe" | "weather" | "race" | "meet";

const make = (set: StickerSetId, list: [StickerGlyph, string, string?][]): Sticker[] => list.map(([glyph, name, text], index) => ({ set, n: index + 1, glyph, name, text }));

export const STICKER_SETS: { id: StickerSetId; name: string; color: string; items: Sticker[] }[] = [
  { id: "shoe", name: "러닝화 친구", color: "#f35f46", items: make("shoe", [
    ["shoe", "안녕 러닝화", "안녕"], ["shoe", "웃는 러닝화"], ["run", "달리는 러닝화", "출발!"], ["heart", "러닝화 하트"],
    ["star", "반짝 러닝화", "최고"], ["shoe", "졸린 러닝화"], ["check", "끈 묶기 끝", "준비 끝"], ["shoe", "놀란 러닝화"],
    ["run", "전력 질주", "가자!"], ["heart", "고마워 러닝화", "고마워"], ["shoe", "쉬는 러닝화"], ["star", "빛나는 기록"],
    ["shoe", "새 러닝화", "새 신발"], ["run", "가볍게 조깅"], ["check", "완주 러닝화", "완주"], ["heart", "응원 러닝화", "화이팅"],
  ]) },
  { id: "weather", name: "날씨 친구", color: "#5b8dff", items: make("weather", [
    ["sun", "맑음", "맑음"], ["sun", "웃는 해"], ["cloud", "구름"], ["cloud", "흐림", "흐림"],
    ["rain", "비", "비 와요"], ["rain", "우산"], ["snow", "눈"], ["snow", "추워요", "추워요"],
    ["wind", "바람"], ["wind", "강풍", "바람 세요"], ["dust", "미세먼지", "마스크"], ["dust", "뿌연 하늘"],
    ["sun", "더워요", "더워요"], ["cloud", "선선"], ["rain", "그쳤어요", "그쳤다"], ["sun", "좋은 날씨"],
  ]) },
  { id: "race", name: "대회 날", color: "#8b5cf6", items: make("race", [
    ["bib", "번호표", "번호표"], ["bib", "번호표 달기"], ["medal", "메달", "메달!"], ["medal", "반짝 메달"],
    ["flag", "결승선", "결승선"], ["flag", "출발선"], ["cup", "물컵"], ["cup", "급수", "물 주세요"],
    ["clock", "기록 시계", "PB!"], ["clock", "시간 확인"], ["run", "마지막 1km", "힘내"], ["star", "완주 축하"],
    ["medal", "1등", "1등"], ["flag", "반환점"], ["cup", "건배", "수고"], ["star", "대회 끝"],
  ]) },
  { id: "meet", name: "정모 인사", color: "#1fbf75", items: make("meet", [
    ["wave", "안녕하세요", "안녕하세요"], ["check", "출석", "출석"], ["clock", "늦어요", "늦어요"], ["pin", "도착", "도착"],
    ["run", "먼저 가요", "먼저 가요"], ["heart", "수고했어요", "수고"], ["wave", "반가워요"], ["pin", "여기예요"],
    ["clock", "5분 전"], ["check", "참석"], ["star", "좋아요"], ["heart", "고마워요"],
    ["wave", "다음에 봬요", "또 봬요"], ["run", "같이 뛰어요"], ["pin", "모이는 곳"], ["check", "확인"],
  ]) },
];

export const findSticker = (set: StickerSetId, n: number) => STICKER_SETS.find((item) => item.id === set)?.items.find((item) => item.n === n);
/** 연속으로 보낼 수 있는 이모티콘 수(도배 막기). */
export const STICKER_STREAK_MAX = 3;
/** 보낼 때 크기 · 고르는 판 미리 보기 크기. */
export const STICKER_SIZE = 120;
export const STICKER_THUMB = 64;
/** 그림 파일이 준비되면 true 로 바꾸고 public/stickers/<set>/<nn>.svg 를 쓴다. */
export const STICKER_FILES_READY = false;
export const stickerSrc = (sticker: Pick<Sticker, "set" | "n">) => `/stickers/${sticker.set}/${String(sticker.n).padStart(2, "0")}.svg`;
