"use client";
// 고른 훈련의 설명: 큰 구조 그림 → 구간 표 → 시간 조절 → 피리의 예시 페이스 → 왜·주의 → 비슷한 훈련 → 주 버튼.
// PC(1200 이상)는 오른쪽에 붙어 따라오는 칸, 태블릿·휴대폰은 시트 안에 같은 내용을 그린다.
import { IconCheck, IconClock, IconClose, IconInfo, IconLock, IconPhone, IconPin, IconStar } from "@/components/icons";
import { NoticeButton, OverlayButton } from "@/components/shell";
import { buttonClass } from "@/components/ui";
import { useMemberView } from "@/components/auth/member";
import { compose, durationLabel, minutesLabel, quickMinutes } from "@/data/train-compose";
import { EFFORT_LABEL, FEEL, PLACES, adviceOf, runnerBasis, type Recommendation, type Workout } from "@/data/train-library";
import { PREMIUM_NOTIFY, PREMIUM_NOTIFY_MESSAGE, PREMIUM_STATUS, TASTE_LIMIT, tasteTryLabel } from "@/lib/site";
import { BigChart, MiniChart } from "./WorkoutChart";
import { Dots, Heart, PurposeChip, ReasonIcon, fmt } from "./bits";

/** 구간 시간: 10분 · 6분 15초 · 45초 */
const stepTime = (sec: number) => (sec % 60 === 0 ? minutesLabel(sec / 60) : sec < 60 ? durationLabel(sec) : `${Math.floor(sec / 60)}분 ${sec % 60}초`);

export type DetailProps = {
  workout: Workout;
  title: string;
  minutes: number;
  setMinutes: (value: number) => void;
  rec: { no: number; rec: Recommendation } | null;
  locked: boolean;
  tasted: boolean;
  tasteLeft: number;
  onTaste: () => void;
  likes: number;
  liked: boolean;
  onLike: () => void;
  saved: boolean;
  onSave: () => void;
  similar: { workout: Workout; locked: boolean; likes: number }[];
  onPick: (id: string) => void;
  headingId: string;
  onClose?: () => void;
};

export function WorkoutDetail(props: DetailProps) {
  const { workout, title, minutes, setMinutes, rec, locked, tasted, tasteLeft, onTaste, likes, liked, onLike, saved, onSave, similar, onPick, headingId, onClose } = props;
  const comp = compose(workout, minutes);
  // 로그인한 회원에게는 예시 러너 이름을 내 것처럼 쓰지 않는다(QA 2). 페이스 숫자는 예시 기준 그대로.
  const member = useMemberView().status === "member";
  const feel = FEEL[comp.mainZone] ?? FEEL.E;
  const advice = adviceOf(workout);
  const quick = quickMinutes(workout);
  const step = (delta: number) => setMinutes(Math.max(workout.min, Math.min(workout.max, Math.round((minutes + delta) / 5) * 5)));
  const chartLabel = `구조: ${comp.rows.map((row) => `${row.name} ${row.rep ? `${row.rep} ` : ""}`.trim()).join(", ")} · 모두 ${minutesLabel(minutes)}`;

  return (
    <div className="tr-detail" data-locked={locked || undefined}>
      <div className="tr-detail-top">
        <div className="tr-chips">
          <PurposeChip purpose={workout.purpose} />
          {rec && <span className="tr-recno">추천 {rec.no}</span>}
          {workout.premium && (tasted ? <span className="tr-tasted">사전 체험으로 열림</span> : <span className="tr-prem"><IconLock size={12} strokeWidth={2.4} />프리미엄</span>)}
        </div>
        {onClose && <button type="button" className="tr-x" onClick={onClose} aria-label="설명 닫기" title="닫기"><IconClose size={20} /></button>}
      </div>
      <h2 className="tr-detail-title" id={headingId}>{title}</h2>
      <p className="tr-detail-desc">{workout.desc}{workout.by && <span className="tr-by"> · {workout.by}</span>}</p>
      <p className="tr-meta">
        <span className="tr-meta-it"><Dots effort={workout.effort} />{EFFORT_LABEL[workout.effort]}</span>
        <span className="tr-meta-it"><IconClock size={15} />{minutesLabel(minutes)}</span>
        <span className="tr-meta-it"><IconPin size={15} />{PLACES[workout.place]}</span>
        <span className="tr-meta-it">느낌 {feel[0]}/10 · {feel[1]}</span>
      </p>
      {rec && <p className="tr-why-line"><ReasonIcon kind={rec.rec.icon} />{rec.rec.reason}</p>}
      <p className="tr-who"><b>이런 분께</b>{workout.who}</p>

      <section className="tr-dsec" aria-labelledby={`${headingId}-how`}>
        <div className="tr-dsec-head"><h3 id={`${headingId}-how`}>하는 법</h3><span className="tr-small">예상 <b className="num">{comp.km.toFixed(1)}</b>km</span></div>
        <BigChart comp={comp} minutes={minutes} label={chartLabel} />
        <ol className="tr-steps">
          {comp.rows.map((row, index) => (
            <li key={index}>
              <span className="tr-step-no" aria-hidden="true">{index + 1}</span>
              <span className="tr-step-t"><b><i className={`tr-lvbg${row.level}`} aria-hidden="true" />{row.name}</b>{locked && row.kind === "m" ? <small><span className="tr-blur-s" aria-hidden="true">{row.sub}</span></small> : <small>{row.sub}</small>}</span>
              <span className="tr-step-v">{row.rep && <em>{row.rep}</em>}<b className="num">{stepTime(row.sec)}</b></span>
            </li>
          ))}
        </ol>
        <div className="tr-time" role="group" aria-label="훈련 시간 조절">
          <span className="tr-time-k">시간</span>
          <button type="button" className="tr-step-btn" onClick={() => step(-5)} disabled={minutes <= workout.min} aria-label="5분 줄이기">−</button>
          <b className="tr-time-v" aria-live="polite"><span className="num">{minutes}</span>분</b>
          <button type="button" className="tr-step-btn" onClick={() => step(5)} disabled={minutes >= workout.max} aria-label="5분 늘리기">+</button>
          <span className="tr-time-quick">
            {quick.map((value) => <button key={value} type="button" aria-pressed={value === minutes} onClick={() => setMinutes(value)}>{minutesLabel(value)}</button>)}
          </span>
        </div>
      </section>

      <section className="tr-dsec" aria-labelledby={`${headingId}-pace`}>
        <div className="tr-dsec-head"><h3 id={`${headingId}-pace`}>{member ? "예시 페이스" : "피리의 예시 페이스"}</h3><span className="tr-small">{member ? "10K 52분 러너 기준 · 내 기록은 첫 달리기 뒤" : runnerBasis()}</span></div>
        <ul className="tr-paces">
          {comp.paces.map((row, index) => (
            <li key={index}>
              <small><i className={`tr-lvbg${row.level}`} aria-hidden="true" />{row.name}</small>
              {locked && row.kind === "m" ? <span className="tr-lockv"><span className="num tr-blur" aria-hidden="true">{row.value}</span></span> : <b><span className="num">{row.value}</span>{row.unit && <span className="tr-u">{row.unit}</span>}</b>}
            </li>
          ))}
        </ul>
      </section>

      <div className="tr-advice">
        <section aria-labelledby={`${headingId}-why`}>
          <h3 id={`${headingId}-why`}>좋은 점</h3>
          <ul>{advice.why.map((text) => <li key={text}><IconCheck size={16} strokeWidth={2.4} />{text}</li>)}</ul>
        </section>
        <section aria-labelledby={`${headingId}-warn`}>
          <h3 id={`${headingId}-warn`}>주의할 점</h3>
          <ul className="tr-warn">{advice.warn.map((text) => <li key={text}><IconInfo size={16} />{text}</li>)}</ul>
        </section>
      </div>

      {similar.length > 0 && (
        <section className="tr-dsec" aria-labelledby={`${headingId}-sim`}>
          <div className="tr-dsec-head"><h3 id={`${headingId}-sim`}>비슷한 훈련</h3></div>
          <ul className="tr-sim">
            {similar.map((item) => (
              <li key={item.workout.id}>
                <button type="button" onClick={() => onPick(item.workout.id)}>
                  <span className="tr-sim-t"><b>{item.workout.name}</b><small><Dots effort={item.workout.effort} />{minutesLabel(item.workout.minutes)} · {PLACES[item.workout.place]}{item.locked && <> · <IconLock size={12} />프리미엄</>}</small></span>
                  <span className="tr-sim-chart"><MiniChart comp={compose(item.workout)} /></span>
                  <span className="tr-sim-like"><Heart on={false} size={13} />{fmt(item.likes)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="tr-detail-acts">
        <div className="tr-detail-row">
          <button type="button" className="tr-like" aria-pressed={liked} onClick={onLike} aria-label={`좋아요 ${fmt(likes)} · 미리 보기 숫자`}><Heart on={liked} />좋아요 <span className="num">{fmt(likes)}</span></button>
          <button type="button" className="tr-save" aria-pressed={saved} onClick={onSave}>{saved ? <IconCheck size={16} strokeWidth={2.4} /> : <IconStar size={16} />}{saved ? "담음" : "내 훈련에 담기"}</button>
        </div>
        {locked ? (
          tasteLeft > 0
            ? <button type="button" className={buttonClass({ variant: "primary", size: "lg", block: true })} onClick={onTaste}>{tasteTryLabel(tasteLeft)}</button>
            : <NoticeButton className={buttonClass({ variant: "primary", size: "lg", block: true })} message={PREMIUM_NOTIFY_MESSAGE}>{PREMIUM_NOTIFY}</NoticeButton>
        ) : (
          <OverlayButton overlay="phone" className={buttonClass({ variant: "primary", size: "lg", block: true })}><IconPhone size={18} />휴대폰으로 보내기</OverlayButton>
        )}
        <p className="tr-detail-note">{locked ? (tasteLeft > 0 ? `${PREMIUM_STATUS} · 프리미엄 훈련 ${TASTE_LIMIT}개` : `사전 체험 ${TASTE_LIMIT}개를 다 썼어요`) : "타이머·목소리 코치: 앱"}</p>
      </div>
    </div>
  );
}
