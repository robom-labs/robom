// e2e 공용: 다음 쪽으로 넘어가면서(goto·링크 누름) 브라우저가 스스로 끊은 모듈 불러오기는 실패가 아니다.
// WebKit(사파리)은 떠나는 쪽에서 아직 받던 모듈(라우터가 미리 받는 다음 쪽 코드 등)을 끊을 때
// 콘솔에 "TypeError: Importing a module script failed." 를 남긴다(Chromium 은 남기지 않음). 그 요청은 취소로 끝나
// requestfailed 의 "취소" 거르기(e2e.mjs)와 같은 경우다. 새 쪽이 열린 뒤(framenavigated 뒤)의 모듈 실패는 그대로 잡는다.
const LEAVING = Symbol("robomLeaving");

/** 주 프레임의 문서 이동 요청이 나간 때부터 새 문서가 붙을(framenavigated) 때까지를 "떠나는 중"으로 표시한다. */
export function watchLeaving(page) {
  page[LEAVING] = false;
  page.on("request", (request) => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) page[LEAVING] = true; });
  page.on("framenavigated", (frame) => { if (frame === page.mainFrame()) page[LEAVING] = false; });
  return page;
}

/** 떠나는 중에 나온 WebKit 의 모듈 끊김 콘솔 오류인가. */
export const abortedByLeaving = (page, message) => page[LEAVING] === true && /^TypeError: Importing a module script failed\.?$/.test(message.text());
