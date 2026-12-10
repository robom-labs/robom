// 홈 화면에 두기·끊겨도 보기(대개편 결정 2). 2단계(1월)에 켠다. 꺼져 있으면 예전 서비스워커·캐시를 치우기만 한다.
// 켤 때: 이 값을 true 로 → public/sw-offline.js 가 등록된다. 먼저 /offline/ 쪽과 manifest 바로 가기를 확인할 것.
export const PWA_OFFLINE_ON = false;
export const PWA_WORKER = "/sw-offline.js";
