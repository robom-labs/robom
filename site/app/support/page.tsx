// 예전부터 있던 지원 주소(/support/ — Play 등록 정보 등 바깥에 적힌 주소라 살린다). 대개편 11a "고객센터 한 곳":
// 따로 있던 "고객 지원" 한 줄 화면을 없애고 /help/ 와 같은 고객센터 화면(HelpScreen)을 그린다 — 글이 두 곳에서 따로 놀지 않는다.
// 정적 배포라 서버 넘김(301)이 없고, 이 주소는 아직 사이트맵(site-routes 의 legacyRoutes, 0-C 몫)에 있어 대표 주소는 자기 자신으로 둔다.
// 사이트맵에서 빠지면 canonical 을 /help/ 로 바꾼다(REQUESTS 11a → 0-C).
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { HelpScreen } from "../help/HelpScreen";

export const metadata: Metadata = pageMeta({
  title: "고객 지원 · 문의 메일",
  // ㉒ 22-W1: open 단계 검색 설명에는 환불 말이 없다(paid 는 옛 글 그대로).
  description: PREMIUM_VISIBLE
    ? "로봄 고객 지원 · 오류·틀린 대회 정보·광고·제휴 문의는 hello.robom@gmail.com 한곳 · 자주 묻는 질문과 환불 안내도 여기서 · 평일 2일 안 답변."
    : "로봄 고객 지원 · 오류·틀린 대회 정보·광고·제휴 문의는 hello.robom@gmail.com 한곳 · 자주 묻는 질문도 여기서 · 평일 2일 안 답변.",
  path: "/support/",
});

export default function SupportPage() {
  return <HelpScreen path="/support/" />;
}
