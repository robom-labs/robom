// 내 사진이 놓이는 자리(이 기기에만. 옛 화면과 같은 이름).
export const PHOTO_KEY = "robom.me.photo";

/** 이 기기에 넣어 둔 내 사진. 그림이 아닌 글이면 없는 것으로. */
export function readPhoto(): string | null {
  try {
    const value = window.localStorage.getItem(PHOTO_KEY);
    return value && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ? value : null;
  } catch { return null; }
}
