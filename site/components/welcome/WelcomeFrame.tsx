"use client";
// 가입 단계 틀(보드 PcWelcome): 윗줄 = 뒤로 · 로봄 · 5칸 진행 막대(이름) · 저장됨 · 나중에 할게요.
// 본문 = 왼쪽 한 단계(폭 560px) + 오른쪽 "미리 보기 · 채워지는 중" 카드(PC만). 폰·태블릿은 한 줄.
import { Wordmark } from "@/components/brand/Wordmark";
import { IconCheck, IconChevronLeft, IconChevronRight, IconLock } from "@/components/icons";
import { A, Button } from "@/components/ui";
import { GOALS, LEVELS, WEEKDAYS, buildPreviewPlan, quizComplete } from "@/data/welcome-plan";
import { findRegion } from "@/data/regions";
import { REQUIRED_STEPS, STEP_LABELS, WELCOME_STEPS, prevStep, stepIndex, stepPath } from "@/lib/auth";
import { useRegion } from "@/lib/region-store";
import { useWelcome } from "./context";

function Progress() {
  const { step } = useWelcome();
  const current = stepIndex(step);
  return (
    <ol className="wc-progress" aria-label={`가입 ${current + 1}/5 단계 · ${STEP_LABELS[step]}`}>
      {WELCOME_STEPS.map((item, index) => (
        <li key={item} data-s={index < current ? "done" : index === current ? "now" : "next"} aria-current={index === current ? "step" : undefined}>
          <span className="wc-bar" aria-hidden="true" />
          <span className="wc-lb">{STEP_LABELS[item]}</span>
        </li>
      ))}
    </ol>
  );
}

export function PreviewCard() {
  const { draft, state, step } = useWelcome();
  const siteRegion = useRegion();
  const region = findRegion(draft.regionKey) ?? siteRegion;
  const nickname = draft.nickname || state?.nickname || "";
  const answers = draft.answers;
  const goal = GOALS.find((item) => item.key === answers.goal);
  const level = LEVELS.find((item) => item.key === answers.level);
  const plan = quizComplete(answers) && stepIndex(step) >= 3 ? buildPreviewPlan(answers) : null;
  const rows = [
    { k: "목표", v: goal ? `${goal.title} · ${goal.sub}` : null, icon: "M5 21V4m0 0h11l-2 4 2 4H5" },
    { k: "지금 실력", v: level ? `${level.title} ${level.sub === "쉬지 않고" ? "달려요" : `· ${level.sub}`}` : null, icon: "M13 4.5a1.5 1.5 0 1 0 0-.01M9 20l2-5 3 2v4m-6-9 3-3 3 2 3 1" },
    { k: "달리는 날", v: answers.days.length >= 2 && stepIndex(step) >= 2 ? `${answers.days.map((day) => WEEKDAYS[day]).join("·")} · 주 ${answers.days.length}회` : null, icon: "M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4" },
  ];
  return (
    <aside className="wc-preview" aria-label="미리 보기">
      <p className="wc-preview-cap">미리 보기 <span><i aria-hidden="true" />{plan ? "다 채웠어요" : "채워지는 중"}</span></p>
      <div className="wc-pcard">
        <div className="wc-pcard-sky" aria-hidden="true">
          <svg viewBox="0 0 400 70" preserveAspectRatio="none"><path d="M0 70V52h18v-9h14v9h20V38h12v14h16v-6h22v6h14V30h10v-8h6v8h10v22h18v-12h16v12h24V44h18v8h14V34h12v18h22v-8h16v8h20V40h14v12h18v-6h20v24z" /></svg>
        </div>
        <p className="wc-pcard-town"><svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="2.2" /><circle cx="12" cy="9.5" r="2.3" fill="currentColor" /></svg>{region.label}</p>
        <div className="wc-pcard-who">
          <span className="wc-ava" data-empty={!nickname || undefined}>{nickname ? nickname.slice(0, 1) : "?"}</span>
          <span className="wc-lv">Lv. 1</span>
        </div>
        <p className="wc-pcard-name">{nickname ? <b>{nickname}</b> : <span className="wc-sk" style={{ width: 96 }} />}<small>{nickname ? `${region.label} 러너` : <span className="wc-sk" style={{ width: 140 }} />}</small></p>
        <ul className="wc-prows">
          {rows.map((row) => (
            <li key={row.k}>
              <span className="wc-prow-ic" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24"><path d={row.icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
              <span><small>{row.k}</small>{row.v ? <b>{row.v}</b> : <span className="wc-sk" style={{ width: 110 }} />}</span>
            </li>
          ))}
        </ul>
        <div className="wc-pplan" data-on={Boolean(plan) || undefined}>
          <small>내 첫 플랜</small>
          {plan ? <><b>{plan.name}</b><span>{plan.weeks}주 · 주 {plan.inputs.days.length}회 · {plan.tier}</span></> : <><span className="wc-sk" style={{ width: 150 }} /><span className="wc-sk" style={{ width: 100 }} /></>}
        </div>
      </div>
      {goal && <p className="wc-coach"><span aria-hidden="true">봄</span>{goal.feedback}</p>}
    </aside>
  );
}

export function WelcomeFrame({ children, side, wide = false }: { children: React.ReactNode; side?: React.ReactNode; wide?: boolean }) {
  const { step, phase, saved, go } = useWelcome();
  const back = prevStep(step);
  const optional = !REQUIRED_STEPS.includes(step);
  // 질문·플랜을 건너뛰면 휴대폰 안내로, 휴대폰 안내를 건너뛰면 오늘로(플랜은 오늘 화면 체크리스트로 다시 권한다).
  const skipTo = step === "app" ? "/today/" : stepPath("app");

  return (
    <div className="wc">
      <header className="wc-top">
        <div className="wc-top-in">
          {back && phase === "ready" ? (
            <A className="wc-back" href={stepPath(back)} aria-label={`이전 단계: ${STEP_LABELS[back]}`}><IconChevronLeft size={20} /></A>
          ) : <span className="wc-back-gap" aria-hidden="true" />}
          <A className="wc-brand" href="/" aria-label="로봄 첫 화면"><Wordmark width={84} title={null} /></A>
          <Progress />
          <div className="wc-top-r">
            {saved && <span className="wc-saved" role="status"><IconCheck size={14} strokeWidth={2.6} />저장됨</span>}
            {optional && phase === "ready" && (
              <button type="button" className="wc-skip" onClick={() => go(skipTo)}>나중에 할게요<IconChevronRight size={15} /></button>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="wc-main" data-wide={wide || undefined}>
        {phase === "ready" ? (
          <div className="wc-grid">
            <div className="wc-body">
              <p className="wc-count"><b className="num">{stepIndex(step) + 1}</b><span className="num">/ 5</span></p>
              {children}
            </div>
            {side ?? <PreviewCard />}
          </div>
        ) : phase === "unconfigured" ? (
          <div className="wc-hold">
            <span className="wc-hold-ic" aria-hidden="true"><IconLock size={22} /></span>
            <h1>로그인 준비 중</h1>
            <p>로그인이 열리면 여기서 약관 · 프로필 · 질문 3개 · 첫 플랜 · 휴대폰 순서로 1분 만에 시작해요.</p>
            <div className="wc-hold-go">
              <Button variant="primary" href="/today/">미리 보기 둘러보기</Button>
              <Button href="/races/">대회 보기</Button>
            </div>
          </div>
        ) : phase === "error" ? (
          <div className="wc-hold" role="alert">
            <h1>잠깐 문제가 생겼어요</h1>
            <p>내 가입 상태를 못 불러왔어요. 잠시 뒤 다시 열어 주세요.</p>
            <div className="wc-hold-go"><Button variant="primary" onClick={() => window.location.reload()}>다시 시도</Button></div>
          </div>
        ) : (
          <div className="wc-hold" aria-busy="true"><span className="au-spin au-spin--lg" aria-hidden="true" /><p>확인하는 중</p></div>
        )}
      </main>
    </div>
  );
}
