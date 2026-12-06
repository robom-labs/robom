"use client";
// 화면을 그리다 멈췄을 때(오류 쪽). 막다른 길이 되지 않게 "다시 시도"와 갈 곳, 문의 메일을 둔다.
import { useEffect } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { IconInfo } from "@/components/icons";
import { A } from "@/components/ui";
import { SUPPORT_EMAIL } from "@/lib/site";
import "@/components/states/states.css";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { document.title = "화면을 못 그렸어요 | 로봄"; }, []);
  // 고칠 수 있게 개발자 도구에는 원인을 남긴다.
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main id="main" className="st-page">
      <section className="st-box" aria-labelledby="st-title">
        <A href="/" aria-label="로봄 첫 화면"><Wordmark width={104} title={null} /></A>
        <span className="st-ic" aria-hidden="true"><IconInfo size={26} /></span>
        <h1 id="st-title">화면을 못 그렸어요</h1>
        <p>잠깐 문제가 생겼어요 · 다시 시도해 주세요</p>
        <div className="st-go">
          <button type="button" className="ui-btn ui-btn--primary" onClick={reset}>다시 시도</button>
          <A className="ui-btn ui-btn--secondary" href="/today/">오늘로 가기</A>
          <A className="ui-btn ui-btn--secondary" href="/races/">대회</A>
        </div>
        <p className="st-mail">계속 안 되면 <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("화면 오류")}`}>{SUPPORT_EMAIL}</a></p>
      </section>
    </main>
  );
}
