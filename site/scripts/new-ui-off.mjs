// 새 화면을 끈 배포(NEXT_PUBLIC_NEW_UI=off)의 /m/ 첫 화면: 옛 화면의 같은 자리로 넘긴다.
// 로봄 앱은 /m/ 을 바로 열므로, 이것이 있어야 새 앱 판 없이 앱까지 함께 되돌아간다. 다시 켜서 배포하면 원래 /m/ 로 돌아온다.
export const OLD_PLACE = { today: "/today/", train: "/train/", race: "/races/", course: "/places/", meet: "/meet/", me: "/me/" };
const GO = `var r=${JSON.stringify(OLD_PLACE)},h=location.hash.slice(1),m=/^room=([\\w-]{1,80})$/.exec(h);location.replace(m?"/meet/chat/room/?room="+m[1]:/^meetup=/.test(h)?"/meet/":Object.prototype.hasOwnProperty.call(r,h)?r[h]:"/today/")`;
export const offPage = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>로봄</title><meta name="robots" content="noindex, follow"><meta name="robom-new-ui" content="off">
<script>(function(){${GO}})()</script>
<noscript><meta http-equiv="refresh" content="0;url=/today/"></noscript></head><body><a href="/today/">로봄 열기</a></body></html>
`;
/** PC 와 태블릿은 아직 안 연 배포의 /m/: 휴대폰이 아니면 옛 화면으로. 로봄 앱 안과 시험(window.__robomStay)은 그대로 둔다. */
export function phoneOnly(html) {
  const at = "</script>\n<meta name=\"robots\"";
  if (html.split(at).length !== 2) throw new Error("/m/ 첫 화면의 KIND 줄을 못 찾음");
  return html.replace(at, () => `;if(KIND!=="phone"&&!window.ReactNativeWebView&&!window.__robomStay)(function(){${GO}})()${at}`);
}
