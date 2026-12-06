// 러닝 이모티콘(톡방 전용, 24판 §15-14). 1단계 4세트 × 16개. 그림은 public/stickers/<set>/<nn>.svg
// (디자인 보드 stickers/index.json 에서 옮김, 글자는 선으로 바뀐 SVG). 파일이 없을 때를 위해 자리표시 그림도 남겨 둔다.
export type StickerGlyph = "shoe" | "sun" | "cloud" | "rain" | "snow" | "wind" | "dust" | "bib" | "medal" | "flag" | "cup" | "wave" | "clock" | "pin" | "heart" | "check" | "star" | "run";
export type Sticker = { set: StickerSetId; n: number; glyph: StickerGlyph; text?: string; name: string };
export type StickerSetId = "shoe" | "weather" | "race" | "meetup";

export const STICKER_SETS: { id: StickerSetId; name: string; color: string; items: Sticker[] }[] = [
  { id: "shoe", name: "러닝화 친구", color: "#f35f46", items: [
    { set: "shoe", n: 1, glyph: "shoe", name: "화이팅", text: "화이팅" },
    { set: "shoe", n: 2, glyph: "shoe", name: "신남" },
    { set: "shoe", n: 3, glyph: "shoe", name: "지침" },
    { set: "shoe", n: 4, glyph: "shoe", name: "땀" },
    { set: "shoe", n: 5, glyph: "shoe", name: "최고", text: "최고" },
    { set: "shoe", n: 6, glyph: "shoe", name: "놀람" },
    { set: "shoe", n: 7, glyph: "shoe", name: "졸림" },
    { set: "shoe", n: 8, glyph: "shoe", name: "고마워", text: "고마워" },
    { set: "shoe", n: 9, glyph: "shoe", name: "미안", text: "미안" },
    { set: "shoe", n: 10, glyph: "shoe", name: "축하", text: "축하" },
    { set: "shoe", n: 11, glyph: "shoe", name: "출발", text: "출발" },
    { set: "shoe", n: 12, glyph: "shoe", name: "기다려", text: "기다려" },
    { set: "shoe", n: 13, glyph: "shoe", name: "하트" },
    { set: "shoe", n: 14, glyph: "shoe", name: "엄지" },
    { set: "shoe", n: 15, glyph: "shoe", name: "아파" },
    { set: "shoe", n: 16, glyph: "shoe", name: "쉬는 날", text: "쉬는 날" },
  ] },
  { id: "weather", name: "날씨 친구", color: "#5b8dff", items: [
    { set: "weather", n: 1, glyph: "sun", name: "맑음 최고", text: "맑음 최고" },
    { set: "weather", n: 2, glyph: "sun", name: "비와도 런", text: "비와도 런" },
    { set: "weather", n: 3, glyph: "sun", name: "너무 더워", text: "너무 더워" },
    { set: "weather", n: 4, glyph: "sun", name: "꽁꽁", text: "꽁꽁" },
    { set: "weather", n: 5, glyph: "sun", name: "바람 조심", text: "바람 조심" },
    { set: "weather", n: 6, glyph: "sun", name: "먼지 나쁨", text: "먼지 나쁨" },
    { set: "weather", n: 7, glyph: "sun", name: "새벽 런", text: "새벽 런" },
    { set: "weather", n: 8, glyph: "sun", name: "밤 런", text: "밤 런" },
    { set: "weather", n: 9, glyph: "sun", name: "해 신남" },
    { set: "weather", n: 10, glyph: "sun", name: "비 와서 울음" },
    { set: "weather", n: 11, glyph: "sun", name: "눈 신남" },
    { set: "weather", n: 12, glyph: "sun", name: "바람 윙크" },
    { set: "weather", n: 13, glyph: "sun", name: "먼지 콜록" },
    { set: "weather", n: 14, glyph: "sun", name: "달 잠" },
    { set: "weather", n: 15, glyph: "sun", name: "구름 뒤 해" },
    { set: "weather", n: 16, glyph: "sun", name: "무지개" },
  ] },
  { id: "race", name: "대회 날", color: "#8b5cf6", items: [
    { set: "race", n: 1, glyph: "medal", name: "완주!", text: "완주!" },
    { set: "race", n: 2, glyph: "medal", name: "PB!", text: "PB!" },
    { set: "race", n: 3, glyph: "medal", name: "번호표!", text: "번호표!" },
    { set: "race", n: 4, glyph: "medal", name: "물 마셔", text: "물 마셔" },
    { set: "race", n: 5, glyph: "medal", name: "결승선", text: "결승선" },
    { set: "race", n: 6, glyph: "medal", name: "1km 남음", text: "1km 남음" },
    { set: "race", n: 7, glyph: "medal", name: "메달 자랑", text: "메달 자랑" },
    { set: "race", n: 8, glyph: "medal", name: "준비 완료", text: "준비 완료" },
    { set: "race", n: 9, glyph: "medal", name: "메달 사랑" },
    { set: "race", n: 10, glyph: "medal", name: "트로피 반짝" },
    { set: "race", n: 11, glyph: "medal", name: "시계 허둥지둥" },
    { set: "race", n: 12, glyph: "medal", name: "물컵 건배" },
    { set: "race", n: 13, glyph: "medal", name: "번호표 인사" },
    { set: "race", n: 14, glyph: "medal", name: "결승 축하" },
    { set: "race", n: 15, glyph: "medal", name: "트로피 감동" },
    { set: "race", n: 16, glyph: "medal", name: "빈 컵 지침" },
  ] },
  { id: "meetup", name: "정모 인사", color: "#1fbf75", items: [
    { set: "meetup", n: 1, glyph: "wave", name: "출석!", text: "출석!" },
    { set: "meetup", n: 2, glyph: "wave", name: "늦어요", text: "늦어요" },
    { set: "meetup", n: 3, glyph: "wave", name: "도착", text: "도착" },
    { set: "meetup", n: 4, glyph: "wave", name: "먼저 가요", text: "먼저 가요" },
    { set: "meetup", n: 5, glyph: "wave", name: "수고!", text: "수고!" },
    { set: "meetup", n: 6, glyph: "wave", name: "같이 뛰자", text: "같이 뛰자" },
    { set: "meetup", n: 7, glyph: "wave", name: "어디예요?", text: "어디예요?" },
    { set: "meetup", n: 8, glyph: "wave", name: "사진 찍자", text: "사진 찍자" },
    { set: "meetup", n: 9, glyph: "wave", name: "손 인사" },
    { set: "meetup", n: 10, glyph: "wave", name: "하이파이브" },
    { set: "meetup", n: 11, glyph: "wave", name: "크루 셋" },
    { set: "meetup", n: 12, glyph: "wave", name: "스트레칭" },
    { set: "meetup", n: 13, glyph: "wave", name: "물 챙기기" },
    { set: "meetup", n: 14, glyph: "wave", name: "꾸벅 인사" },
    { set: "meetup", n: 15, glyph: "wave", name: "박수" },
    { set: "meetup", n: 16, glyph: "wave", name: "녹초" },
  ] },
];

export const findSticker = (set: StickerSetId, n: number) => STICKER_SETS.find((item) => item.id === set)?.items.find((item) => item.n === n);
/** 연속으로 보낼 수 있는 이모티콘 수(도배 막기). */
export const STICKER_STREAK_MAX = 3;
/** 보낼 때 크기 · 고르는 판 미리 보기 크기. */
export const STICKER_SIZE = 120;
export const STICKER_THUMB = 64;
/** 그림 파일이 준비되면 true 로 바꾸고 public/stickers/<set>/<nn>.svg 를 쓴다. */
export const STICKER_FILES_READY = true;
export const stickerSrc = (sticker: Pick<Sticker, "set" | "n">) => `/stickers/${sticker.set}/${String(sticker.n).padStart(2, "0")}.svg`;
