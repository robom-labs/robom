// 로그인·가입 한 화면(PLAN_543): 앱의 여는 화면과 같은 출발선 장면. 휴대폰은 장면 위에, 넓은 화면은 장면 오른쪽에 로그인 단추.
// 빌드에 로그인 값이 없으면 버튼을 잠그고 "로그인 준비 중"을 그대로 알린다(LoginPanel).
import type { Metadata } from "next";
import { LoginPanel } from "@/components/auth/LoginPanel";
import { StartPicture } from "@/components/auth/StartPicture";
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
      <StartPicture />
      <section className="lgi-side" aria-labelledby="lgi-title">
        <LoginPanel facts={FACTS} />
      </section>
    </PublicLayout>
  );
}
