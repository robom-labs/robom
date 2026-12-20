// 화면 파일(나눠 받는 스크립트 · 모양)을 못 받아서 난 오류인지. 브라우저마다 글이 다르다.
// 크롬 "Failed to fetch dynamically imported module" · 사파리 "Importing a module script failed" · 파이어폭스 "error loading dynamically imported module" · 모양 "Unable to preload CSS".
const MISSING = /dynamically imported module|importing a module script failed|unable to preload css/i;

export function isMissingFile(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return MISSING.test(message);
}

/** 스스로 새로 여는 것은 한 번만: 이미 새로 연 쪽이면 멈춘다. 인터넷이 끊겨 있으면 브라우저 빈 화면이 되므로 그대로 둔다. */
export function shouldReopen(error: unknown, page: { online: boolean; openedBy?: string }): boolean {
  return isMissingFile(error) && page.online && page.openedBy !== "reload";
}
