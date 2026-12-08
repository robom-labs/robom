// 정적 HTML 의 '오늘'(서버 렌더와 첫 하이드레이션이 같은 값을 쓴다). 자세한 규칙은 lib/dates.ts pickRenderDay.
// process.env.NEXT_PUBLIC_BUILD_DAY 는 빌드 때 글자 그대로 바뀌어 들어간다(vite.config.ts → vinext define). 서버·브라우저 묶음이 같은 날을 갖는다.
import meta from "@/data/races-meta.json";
import { pickRenderDay } from "./dates";

/** 대회 자료 기준일(공식 페이지를 마지막으로 확인한 날). 화면의 "자료 기준일"에 쓴다. */
export const DATA_AS_OF: string = meta.asOf;

/** 이번 빌드가 그린 날(한국). 날짜로 정해지는 것(접수 중·마감·끝남·다가오는 대회)을 정적 HTML 에서 계산할 때 쓴다. */
export const RENDER_DAY: string = pickRenderDay(process.env.NEXT_PUBLIC_BUILD_DAY, DATA_AS_OF);
