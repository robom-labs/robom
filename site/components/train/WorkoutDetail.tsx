"use client";
// 고른 훈련 자세히 보기(REVISION §57, 보드 PcTrain26Detail): 크게 여는 창 하나에 같은 내용을 그린다.
// 머리(목적·별·닫기) → 큰 그림(장소 풍경) + 이름·한 줄·요약 4칸 → 예시 세션(흐름 + 큰 훈련 그림 + 시간 고르기)
// → 이렇게 해요(구간·페이스) | 왜 좋아요·조심할 점·이런 분께 → 비슷한 훈련 → 늘 보이는 버튼 줄 [내 플랜에 넣기] [내 훈련에 담기] [휴대폰으로 보내기].
// PC 는 가운데 큰 창(두 줄), 휴대폰은 꽉 찬 화면(한 줄). 프리미엄(대회 속도 훈련 3개)은 본 훈련 페이스 숫자를 화면에 아예 넣지 않는다.
import { useUnits } from "@/lib/prefs/display";
import { IconCheck, IconClose, IconInfo, IconLock, IconPhone } from "@/components/icons";
import { NoticeButton, OverlayButton } from "@/components/shell";
import { buttonClass } from "@/components/ui";
import { useMemberView } from "@/components/auth/member";
import { compose, durationLabel, minutesLabel, quickMinutes, type Composition } from "@/data/train-compose";
import { PLACES, STAR_LABEL, adviceOf, runnerBasis, type Workout } from "@/data/train-library";
import { PREMIUM_NOTIFY_MESSAGE } from "@/lib/site";
import { BigChart, MiniChart } from "./WorkoutChart";
import { PurposeChip, Stars } from "./bits";
import { TrainScene } from "./TrainScene";

/** 구간 시간: 10분 · 6분 15초 · 45초 */
const stepTime = (sec: number) => (sec % 60 === 0 ? minutesLabel(sec / 60) : sec < 60 ? durationLabel(sec) : `${Math.floor(sec / 60)}분 ${sec % 60}초`);

/** 예시 세션 흐름: 워밍업 10분 → 빠르게 2분 + 편하게 2분 × 7 → 쿨다운 5분 */
function flowOf(comp: Composition) {
  return comp.rows.map((row) => ({ name: row.name, rep: row.rep, time: stepTime(row.sec), main: row.kind === "m" || (row.kind === "e" && !comp.rows.some((r) => r.kind === "m")), level: row.level }));
}

export type DetailProps = {
  workout: Workout;
  title: string;
  minutes: number;
  setMinutes: (value: number) => void;
  locked: boolean;
  inPlan: boolean;
  onPlan: () => void;
  saved: boolean;
  onSave: () => void;
  similar: Workout[];
  onPick: (id: string) => void;
  headingId: string;
  onClose?: () => void;
};

export function WorkoutDetail(props: DetailProps) {
  const units = useUnits();
  const { workout, title, minutes, setMinutes, locked, inPlan, onPlan, saved, onSave, similar, onPick, headingId, onClose } = props;
  const comp = compose(workout, minutes);
  // 로그인한 회원에게는 예시 러너 이름을 내 것처럼 쓰지 않는다(QA 2). 페이스 숫자는 예시 기준 그대로.
  const member = useMemberView().status === "member";
  const advice = adviceOf(workout);
  const quick = quickMinutes(workout);
  const flow = flowOf(comp);
  const fast = workout.stars >= 3 && workout.purpose !== "endu";
  const chartLabel = `훈련 그림: ${comp.rows.map((row) => `${row.name} ${row.rep ? `${row.rep} ` : ""}`.trim()).join(", ")} · 모두 ${minutesLabel(minutes)}`;

  return (
    <div className="tr-detail" data-locked={locked || undefined}>
      <div className="tr-detail-top">
        <div className="tr-chips">
          <PurposeChip purpose={workout.purpose} />
          <Stars n={workout.stars} size="lg" />
          <span className="tr-star-t">{STAR_LABEL[workout.stars]}</span>
          {locked && <span className="tr-lock"><IconLock size={13} strokeWidth={2.4} />프리미엄</span>}
        </div>
        {onClose && <button type="button" className="tr-x" onClick={onClose} aria-label="설명 닫기" title="닫기"><IconClose size={22} /></button>}
      </div>
      <header className="tr-dhero">
        <div className="tr-dhero-grid">
          <div className="tr-dhero-t">
            <h2 className="tr-detail-title" id={headingId}>{title}</h2>
            <p className="tr-detail-desc">{workout.desc}{workout.by && <span className="tr-by"> · {workout.by}</span>}</p>
            <dl className="tr-sum">
              <div><dt>시간</dt><dd className="num">{minutesLabel(minutes)}</dd></div>
              <div><dt>거리</dt><dd><span className="num">{units.km(comp.km).value}</span>{units.km(comp.km).unit}</dd></div>
              <div><dt>장소</dt><dd className="tr-sum-t">{PLACES[workout.place]}</dd></div>
              <div><dt>난이도</dt><dd className="tr-sum-t">별 {workout.stars}개</dd></div>
            </dl>
          </div>
          <TrainScene place={workout.place} purpose={workout.purpose} fast={fast} />
        </div>
      </header>

      <div className="tr-dbody">
        <div className="tr-dmain">
          <section className="tr-dsec" aria-labelledby={`${headingId}-sample`}>
            <h3 id={`${headingId}-sample`}>예시 세션 · {minutesLabel(minutes)}</h3>
            <ol className="tr-flow">
              {flow.map((step, index) => (
                <li key={index} data-main={step.main || undefined}>
                  <b>{step.name}</b>
                  <span className="tr-flow-v">{step.rep ? <em className="num">{step.rep}</em> : null}<small className="num">{step.time}</small></span>
                </li>
              ))}
            </ol>
            <div className="tr-chartbox">
              <BigChart comp={comp} minutes={minutes} label={chartLabel} />
              <div className="tr-time-quick" role="group" aria-label="훈련 시간 고르기">
                <span className="tr-tq-k" aria-hidden="true">시간 바꾸기</span>
                {quick.map((value) => <button key={value} type="button" aria-pressed={value === minutes} onClick={() => setMinutes(value)}>{minutesLabel(value)}</button>)}
              </div>
            </div>
          </section>

          <section className="tr-dsec" aria-labelledby={`${headingId}-how`}>
            <h3 id={`${headingId}-how`}>이렇게 해요</h3>
            <ol className="tr-steps">
              {comp.rows.map((row, index) => (
                <li key={index}>
                  <span className="tr-step-no" aria-hidden="true">{index + 1}</span>
                  <span className="tr-step-t"><b><i className={`tr-lvbg${row.level}`} aria-hidden="true" />{row.name}</b>{locked && row.kind === "m" ? <small className="tr-locked-t">내 대회 목표 속도 · 프리미엄</small> : <small>{row.sub}</small>}</span>
                  <span className="tr-step-v">{row.rep && <em>{row.rep}</em>}<b className="num">{stepTime(row.sec)}</b></span>
                </li>
              ))}
            </ol>
            <p className="tr-pace-note">{member ? "페이스는 10K 52분 러너 예시예요 · 첫 달리기 뒤 내 페이스로 바뀌어요" : `페이스는 예시 러너 피리의 ${runnerBasis()} · 로그인하면 내 페이스로 바뀌어요`}</p>
          </section>
        </div>

        <div className="tr-dside">
          <section className="tr-dbox tr-advice-one" aria-labelledby={`${headingId}-why`}>
            <h3 id={`${headingId}-why`}>왜 좋아요</h3>
            <ul>{advice.why.map((text) => <li key={text}><IconCheck size={16} strokeWidth={2.4} />{text}</li>)}</ul>
          </section>
          <section className="tr-dbox tr-advice-one" aria-labelledby={`${headingId}-warn`}>
            <h3 id={`${headingId}-warn`}>조심할 점</h3>
            <ul className="tr-warn">{advice.warn.map((text) => <li key={text}><IconInfo size={16} />{text}</li>)}</ul>
          </section>
          <section className="tr-dbox" aria-labelledby={`${headingId}-who`}>
            <h3 id={`${headingId}-who`}>이런 분께</h3>
            <p className="tr-who">{workout.who}</p>
          </section>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="tr-dsec tr-dsim" aria-labelledby={`${headingId}-sim`}>
          <h3 id={`${headingId}-sim`}>비슷한 훈련</h3>
          <ul className="tr-sim">
            {similar.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onPick(item.id)}>
                  <span className="tr-sim-t"><b>{item.name}</b><Stars n={item.stars} /><small>{minutesLabel(item.minutes)}</small></span>
                  <MiniChart comp={compose(item)} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="tr-detail-acts">
        {locked
          ? <NoticeButton className={buttonClass({ variant: "primary", size: "lg" })} message={PREMIUM_NOTIFY_MESSAGE}><IconLock size={16} strokeWidth={2.4} />내 대회 페이스로 열기 · 프리미엄</NoticeButton>
          : <button type="button" className={buttonClass({ variant: "primary", size: "lg" })} aria-pressed={inPlan} onClick={onPlan}>{inPlan ? <><IconCheck size={18} strokeWidth={2.4} />내 플랜에 넣음</> : "내 플랜에 넣기"}</button>}
        <button type="button" className="tr-save" aria-pressed={saved} onClick={onSave}>{saved && <IconCheck size={16} strokeWidth={2.4} />}{saved ? "내 훈련에 담음" : "내 훈련에 담기"}</button>
        <OverlayButton overlay="phone" className="tr-save"><IconPhone size={16} />휴대폰으로 보내기</OverlayButton>
      </div>
    </div>
  );
}
