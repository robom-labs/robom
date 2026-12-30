// 로그인·가입 한 화면(R5 §4-2): 왼쪽은 고른 테마의 그림과 큰 글, 오른쪽은 로그인 단추(378: 새 화면과 같은 모습).
// 빌드에 로그인 값이 없으면 버튼을 잠그고 "로그인 준비 중"을 그대로 알린다(LoginPanel).
import type { Metadata } from "next";
import { LoginPanel } from "@/components/auth/LoginPanel";
import { PROVIDER_NAMES } from "@/lib/auth/providers";
import "@/components/auth/auth.css";
import { PublicLayout } from "@/components/shell";
import { PLACES } from "@/data/places";
import { RACES, RACES_TODAY } from "@/data/races";
import { pageMeta } from "@/lib/seo";
import "./login.css";

export const metadata: Metadata = pageMeta({
  title: "로그인",
  description: `${PROVIDER_NAMES}로 로봄을 시작해요. 훈련 계획, 전국 마라톤 대회, 러닝 코스를 한곳에서 봐요.`,
  path: "/login/",
});

/** 진짜 수만: 다가오는 대회와 전국 코스. */
const FACTS = [
  { value: RACES.filter((race) => !race.date || race.date >= RACES_TODAY).length, unit: "개", label: "마라톤 대회" },
  { value: PLACES.length, unit: "곳", label: "러닝 코스" },
];

export default function LoginPage() {
  return (
    <PublicLayout mainClassName="lgi">
      <section className="lgi-brand" aria-label="로봄">
        <p className="lgi-tag">달리는<br />모든 날</p>
        <ul className="lgi-facts">
          {FACTS.map((item) => <li key={item.label}><span>{item.label}</span><p><span className="num">{item.value}</span><b>{item.unit}</b></p></li>)}
        </ul>
      </section>
      <section className="lgi-side" aria-labelledby="lgi-title">
        <LoginPanel />
      </section>
    </PublicLayout>
  );
}
