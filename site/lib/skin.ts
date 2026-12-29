// 새 화면(/m/)에서 고른 테마를 읽는 쪽에도 그대로(378). 첫 그림 앞에 <html data-th> 를 달고, 포스터 글씨 글꼴을 막지 않게 뒤에서 받는다.
// 운영 화면(/admin/)은 밝은 테마로 고정: 표와 신고 글을 오래 읽는 곳.
import { NEW_UI_THEME_KEY } from "./new-ui";

export const SKINS = ["poster", "neon", "track", "band"] as const;

export const SKIN_SCRIPT = `(function(){var d=document,h=d.documentElement,t="band";try{t=localStorage.getItem("${NEW_UI_THEME_KEY}")||t}catch(e){}t=t==="poster"?"band":t.replace("!","");if(!/^(${SKINS.join("|")})$/.test(t))t="band";if(location.pathname.indexOf("/admin")===0)t="band";h.dataset.th=t;var l=d.createElement("link");l.rel="stylesheet";l.href="/fonts/ui.css";d.head.appendChild(l)})()`;
