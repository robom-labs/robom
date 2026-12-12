// 로그인·가입 한 화면(R5 §4-2): 왼쪽은 브랜드와 지금 러닝 점수, 오른쪽은 카카오 · 네이버 · Google 버튼.
// 빌드에 로그인 값이 없으면 버튼을 잠그고 "로그인 준비 중"을 그대로 알린다(LoginPanel).
import type { Metadata } from "next";
import { RobomLogo } from "@/components/brand/RobomLogo";
import { LoginPanel } from "@/components/auth/LoginPanel";
import { PROVIDER_NAMES } from "@/lib/auth/providers";
import "@/components/auth/auth.css";
import { PublicLayout } from "@/components/shell";
import { PLACES } from "@/data/places";
import { RACES } from "@/data/races";
import { SIDO_NAMES } from "@/data/regions";
import { pageMeta } from "@/lib/seo";
import { LiveScore } from "./LiveScore";
import "./login.css";

export const metadata: Metadata = pageMeta({
  title: "로그인",
  description: `${PROVIDER_NAMES}로 로봄을 시작해요. 휴대폰 앱과 같은 계정이고, 가입 없이도 전국 마라톤 대회와 러닝 코스를 볼 수 있어요.`,
  path: "/login/",
});

const PROOFS = [
  { value: RACES.length, unit: "개", label: "전국 마라톤 대회" },
  { value: PLACES.length, unit: "곳", label: "전국 러닝 코스" },
  { value: SIDO_NAMES.length, unit: "개 시·도", label: "지방까지 빠짐없이" },
];

export default function LoginPage() {
  return (
    <PublicLayout current="login" mainClassName="lgi">
      <section className="lgi-brand" aria-label="로봄">
        <svg className="lgi-rings" viewBox="0 0 640 760" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
          {[150, 250, 360, 480].map((radius) => <ellipse key={radius} cx="300" cy="700" rx={radius * 1.3} ry={radius * 0.72} />)}
        </svg>
        <div className="lgi-mark"><RobomLogo width={124} variant="white" /><span>러닝 코치</span></div>
        <p className="lgi-tag">달리는 모든 날의<br />러닝 코치, <em>로봄</em></p>
        <p className="lgi-lead">오늘 뛰기 좋은 시간, 내게 맞는 훈련,<br />전국 마라톤 대회까지 한곳에서.</p>
        <LiveScore />
        <ul className="lgi-proofs">
          {PROOFS.map((item) => (
            <li key={item.label}><p><span className="num">{item.value}</span><b>{item.unit}</b></p><span>{item.label}</span></li>
          ))}
        </ul>
      </section>

      <section className="lgi-side" aria-labelledby="lgi-title">
        <LoginPanel />
      </section>
    </PublicLayout>
  );
}
