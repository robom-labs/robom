// /welcome/quiz/ — 가입 ③ 질문 3개. "대회" 목표의 가까운 대회 칩을 위해 다가오는 대회 몇 개만 넘긴다(전체 목록은 싣지 않음).
import { WelcomeFlow } from "@/components/welcome/WelcomeFlow";
import { welcomeMeta } from "@/components/welcome/meta";
import { RACE_ROWS, RACES_AS_OF, upcomingRaces } from "@/data/races";
import "@/components/auth/auth.css";
import "@/components/welcome/welcome.css";

export const metadata = welcomeMeta("quiz");

export default function WelcomeQuizPage() {
  const races = upcomingRaces(RACE_ROWS, RACES_AS_OF)
    .filter((race) => race.date)
    .sort((a, b) => a.date!.localeCompare(b.date!))
    .slice(0, 60)
    .map((race) => ({ id: race.id, name: race.name, date: race.date!, sido: race.sido }));
  return <WelcomeFlow step="quiz" races={races} />;
}
