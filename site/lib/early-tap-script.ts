// 그리기 전 누름 살리기: 정적 쪽은 HTML 이 먼저 보이고 React 가 붙기(hydration)까지 잠깐 걸린다. 그 사이에 누른 단추는
// 아무 일도 안 일어난다(React 는 붙기 전 누름을 다시 보내 주지 않는다 — 느린 폰에서 "공유 단추가 안 먹음").
// 쪽 HTML 의 작은 스크립트(EARLY_TAP_SCRIPT)가 data-early-tap 단추 누름을 적어 두고, 화면이 붙으면(useEarlyTap) 그 단추를 한 번 다시 누른다.
// 여는 단추(같은 일을 두 번 해도 같은 것)에만 쓴다.
// 쪽 HTML(서버 쪽) 에 넣는 스크립트 글. 화면 쪽 짝은 lib/early-tap.ts 의 useEarlyTap.
export const EARLY_TAP_SCRIPT = `(function(){var w=window;if(w.__robomTaps)return;w.__robomTaps=[];document.addEventListener("click",function(e){if(w.__robomTapReady)return;var t=e.target,b=t&&t.closest&&t.closest("[data-early-tap]");if(b&&w.__robomTaps.indexOf(b.getAttribute("data-early-tap"))<0)w.__robomTaps.push(b.getAttribute("data-early-tap"))},true)})()`;
