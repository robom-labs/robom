// 로그인: 버튼은 보이지만 아직 열리지 않았다는 걸 그대로 알리고, 지금 볼 수 있는 곳으로 안내한다.
import type { Metadata } from "next";
import { Wordmark } from "@/components/brand/Wordmark";
import { IconArrowRight, IconLock } from "@/components/icons";
import { NoticeButton, PublicLayout } from "@/components/shell";
import { A, Button, Chip } from "@/components/ui";
import { PLACES } from "@/data/places";
import { RACES } from "@/data/races";
import { SIDO_NAMES } from "@/data/regions";
import { pageMeta } from "@/lib/seo";
import { LiveScore } from "./LiveScore";
import "./login.css";

export const metadata: Metadata = pageMeta({
  title: "로그인",
  description: "로봄 로그인은 새 앱 출시와 함께 열려요. 지금은 가입 없이 전국 마라톤 대회와 달리기 장소, 회원 화면 미리 보기를 볼 수 있어요.",
  path: "/login/",
});

const NOTICE = "로그인은 새 로봄 앱이 나오면 열려요";
const PROVIDERS = [
  { key: "kakao", mark: "K", label: "카카오로 시작하기" },
  { key: "naver", mark: "N", label: "네이버로 시작하기" },
  { key: "google", mark: "G", label: "Google로 시작하기" },
];
const PROOFS = [
  { value: RACES.length, unit: "개", label: "전국 마라톤 대회" },
  { value: PLACES.length, unit: "곳", label: "달리기 좋은 장소" },
  { value: SIDO_NAMES.length, unit: "개 시·도", label: "지방까지 빠짐없이" },
];

export default function LoginPage() {
  return (
    <PublicLayout current="login" mainClassName="lg">
      <section className="lg-brand" aria-label="로봄">
        <svg className="lg-rings" viewBox="0 0 640 760" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
          {[150, 250, 360, 480].map((radius) => <ellipse key={radius} cx="300" cy="700" rx={radius * 1.3} ry={radius * 0.72} />)}
        </svg>
        <div className="lg-mark"><Wordmark width={132} variant="white" /><span>러닝 코치</span></div>
        <p className="lg-tag">달리는 모든 날의<br />러닝 코치, <em>로봄</em></p>
        <p className="lg-lead">오늘 뛰기 좋은 시간, 내게 맞는 훈련,<br />전국 마라톤 대회까지 한곳에서.</p>
        <LiveScore />
        <ul className="lg-proofs">
          {PROOFS.map((item) => (
            <li key={item.label}><p><span className="num">{item.value}</span><b>{item.unit}</b></p><span>{item.label}</span></li>
          ))}
        </ul>
      </section>

      <section className="lg-side" aria-labelledby="lg-title">
        <div className="lg-card">
          <Chip tone="coral"><IconLock size={13} />새 앱 출시와 함께 열려요</Chip>
          <h1 id="lg-title">로봄 시작하기</h1>
          <div className="lg-sso">
            {PROVIDERS.map((item) => (
              <NoticeButton key={item.key} message={NOTICE} className="lg-sso-btn" aria-disabled="true">
                <span className="lg-dot" data-p={item.key} aria-hidden="true">{item.mark}</span>
                <span>{item.label}</span>
                <IconLock size={16} />
              </NoticeButton>
            ))}
          </div>
          <p className="lg-or"><span>지금 볼 수 있는 곳</span></p>
          <div className="lg-go">
            <Button variant="primary" size="lg" href="/today/">미리 보기 둘러보기<IconArrowRight size={18} /></Button>
            <Button size="lg" href="/races/">대회 보기</Button>
          </div>
          <p className="lg-legal"><A href="/terms/">이용약관</A><A href="/privacy/">개인정보 처리방침</A></p>
        </div>
      </section>
    </PublicLayout>
  );
}
