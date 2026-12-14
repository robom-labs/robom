// 첫 화면 초보 입구(판 Easy ① · MASTER_PLAN_V2 ⑱-2): "어디서 시작할까요?" 그림 버튼 3개 → /start/ 에서 바로 오늘 할 것.
// 가입 없이 시작(기록은 기기에). 아래 한 줄 아이콘 3개: 폰만 있어도 · 시계 없어도 · 무료.
import { RobomMascot } from "@/components/brand/RobomLogo";
import { IconPhone } from "@/components/icons";
import { TrackArt } from "@/components/train/TrackArt";
import { A } from "@/components/ui";
import { PROGRAMS } from "@/components/easy/first-steps";

const PICKS = [
  { id: "walk", name: "걷기부터", line: "처음이에요", steps: PROGRAMS.walk.sessions[0].steps },
  { id: "walkrun", name: "걷다 뛰다", line: "1~5분 달려요", steps: PROGRAMS.walkrun.sessions[0].steps },
  { id: "run30", name: "30분 달리기", line: "10~20분 달려요", steps: PROGRAMS.run30.sessions[0].steps },
] as const;

function IconNoWatch() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <rect x="7" y="6" width="10" height="12" rx="3" />
      <path d="M9 6V3h6v3M9 18v3h6v-3M4 4l16 16" />
    </svg>
  );
}

function IconFree() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 8l2 8 2-6 2 6 2-8M7.5 12h9" />
    </svg>
  );
}

export function StartPicks() {
  return (
    <section className="ld-begin" aria-labelledby="ld-begin-title">
      <h2 id="ld-begin-title">어디서 시작할까요?</h2>
      <ul className="ld-begin-picks">
        {PICKS.map((pick) => (
          <li key={pick.id}>
            <A href={`/start/?from=${pick.id}`} className="ld-begin-pick" data-pick={pick.id}>
              <span className="ld-begin-art" aria-hidden="true">
                <RobomMascot height={44} />
                <TrackArt steps={pick.steps} mode="mini" w={72} mid="" still />
              </span>
              <b>{pick.name}</b>
              <small>{pick.line}</small>
            </A>
          </li>
        ))}
      </ul>
      <ul className="ld-begin-free" aria-label="준비물">
        <li><IconPhone size={18} />폰만 있어도</li>
        <li><IconNoWatch />시계 없어도</li>
        <li><IconFree />무료</li>
      </ul>
    </section>
  );
}
