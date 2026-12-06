"use client";
// 훈련 › 헬스 (보드 PcTrain 헬스·Exercise, 간단하게): 오늘의 헬스 → 운동 사전(부위·도구) → 고른 동작의 사진 묶음.
// 사진 묶음은 "자세 순서 3장 · 잘된 자세 | 실수" 짝. 아직 찍지 않은 사진은 "사진 준비 중" 자리로 둔다.
/* eslint-disable @next/next/no-img-element -- 정적 배포라 이미지 최적화 런타임이 없다. 미리 줄여 둔 webp 를 그대로 쓴다. */
import { useState } from "react";
import { IconPhone } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { buttonClass, toast } from "@/components/ui";
import { BODY_PARTS, MOVES, MOVE_LEVEL, PROGRAM, PROGRAMS, SQUAT_PHOTOS, TODAY_GYM, TOOLS, coachOf, type BodyPart, type Move, type Tool } from "@/data/train-gym";
import { TASTE_LIMIT } from "@/lib/site";

const TIMES = [10, 20, 30, 45, 60];

function Placeholder({ label }: { label: string }) {
  return (
    <div className="tr-ph" role="img" aria-label={`${label} · 사진 준비 중`}>
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="6" width="17" height="13" rx="3" /><path d="M8.5 6l1.3-2h4.4l1.3 2" /><circle cx="12" cy="12.5" r="3.3" /></svg>
      <span>사진 준비 중</span>
    </div>
  );
}

function PhotoSet({ move }: { move: Move }) {
  const [glow, setGlow] = useState(false);
  const photos = move.photos ? SQUAT_PHOTOS : null;
  const steps = photos ? photos.map((photo) => ({ name: photo.name, cue: photo.cue })) : [{ name: "시작 자세", cue: "" }, { name: "가장 힘든 순간", cue: "" }, { name: "돌아오기", cue: "" }];
  const pairs = move.pairs ?? [{ good: "잘된 자세", bad: "실수 1" }, { good: "잘된 자세", bad: "실수 2" }];
  return (
    <div className="tr-photos">
      <div className="tr-dsec-head">
        <h4>자세 순서 <small>3장</small></h4>
        {photos && <button type="button" className="tr-glow-btn" aria-pressed={glow} onClick={() => setGlow(!glow)}>힘 들어가는 곳 보기</button>}
      </div>
      <ol className="tr-seq">
        {steps.map((step, index) => (
          <li key={step.name}>
            {photos ? (
              <span className="tr-shot">
                <img src={photos[index].src} alt={`${move.name} ${index + 1}번 · ${step.name}`} width={240} height={240} loading="lazy" decoding="async" />
                {glow && <img className="tr-shot-glow" src={photos[index].glow} alt="" width={240} height={240} loading="lazy" decoding="async" />}
              </span>
            ) : <Placeholder label={`${move.name} ${index + 1}번`} />}
            <span className="tr-seq-cap"><b className="num">{index + 1}</b>{step.name}</span>
          </li>
        ))}
      </ol>
      <h4 className="tr-pairs-title">잘된 자세 · 실수하는 자세</h4>
      <ul className="tr-pairs">
        {pairs.map((pair, index) => (
          <li key={index}>
            <figure>
              {photos ? <span className="tr-shot"><img src={photos[index === 0 ? 2 : 1].src} alt={`${move.name} 잘된 자세 · ${pair.good}`} width={240} height={240} loading="lazy" decoding="async" /></span> : <Placeholder label="잘된 자세" />}
              <figcaption className="tr-good">잘된 자세 · {pair.good}</figcaption>
            </figure>
            <figure>
              <Placeholder label={`실수 · ${pair.bad}`} />
              <figcaption className="tr-bad">실수 · {pair.bad}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <p className="tr-small">시범 코치 · {coachOf(move)}</p>
    </div>
  );
}

export function GymTab() {
  const [gymMinutes, setGymMinutes] = useState(30);
  const [part, setPart] = useState<BodyPart>("thigh");
  const [tool, setTool] = useState<"all" | Tool>("all");
  const [moveId, setMoveId] = useState("squat");
  const [added, setAdded] = useState<Record<string, boolean>>({});

  const [nMoves, sets, rest] = TODAY_GYM.times[gymMinutes];
  const inPart = MOVES.filter((move) => move.part === part);
  const list = inPart.filter((move) => tool === "all" || move.tool === tool);
  const move = MOVES.find((item) => item.id === moveId) ?? list[0] ?? MOVES[0];
  const partInfo = BODY_PARTS.find((item) => item.key === part)!;

  return (
    <div className="tr-gym">
      <div className="tr-gym-main">
        <section className="ui-card tr-gtoday" aria-labelledby="tr-gtoday-title">
          <div className="tr-dsec-head">
            <h2 id="tr-gtoday-title" className="tr-h">오늘의 헬스 · {TODAY_GYM.when} <em>{TODAY_GYM.title} {gymMinutes === 60 ? "1시간" : `${gymMinutes}분`}</em></h2>
          </div>
          <div className="tr-time-quick" role="group" aria-label="헬스 시간">
            {TIMES.map((value) => <button key={value} type="button" aria-pressed={value === gymMinutes} onClick={() => setGymMinutes(value)}>{value === 60 ? "1시간" : `${value}분`}</button>)}
          </div>
          <p className="tr-gstats"><span>동작 <b className="num">{nMoves}</b>개</span><span><b className="num">{sets}</b>세트씩</span><span>세트 사이 쉼 <b>{rest}</b></span></p>
          <ol className="tr-gmoves">
            {TODAY_GYM.moves.slice(0, nMoves).map(([name, reps], index) => <li key={name}><span className="tr-step-no" aria-hidden="true">{index + 1}</span><b>{name}</b><span>{sets} × {reps}</span></li>)}
          </ol>
        </section>

        <section className="ui-card tr-dict" aria-labelledby="tr-dict-title">
          <div className="tr-dsec-head"><h2 id="tr-dict-title" className="tr-h">운동 사전</h2><span className="tr-small">{partInfo.label} {list.length}개 · {partInfo.muscles}</span></div>
          <div className="tr-frow" role="group" aria-label="몸 부위">
            {BODY_PARTS.map((item) => <button key={item.key} type="button" className="ui-chip" aria-pressed={part === item.key} onClick={() => { setPart(item.key); const first = MOVES.find((m) => m.part === item.key && (tool === "all" || m.tool === tool)); if (first) setMoveId(first.id); }}>{item.label} <small className="num">{MOVES.filter((m) => m.part === item.key).length}</small></button>)}
          </div>
          <div className="tr-frow" role="group" aria-label="도구">
            {(["all", ...TOOLS] as const).map((item) => <button key={item} type="button" className="ui-chip" aria-pressed={tool === item} onClick={() => setTool(item)}>{item === "all" ? "도구 전체" : item}</button>)}
          </div>
          {list.length ? (
            <ul className="tr-movelist">
              {list.map((item) => (
                <li key={item.id}>
                  <button type="button" aria-pressed={item.id === move.id} onClick={() => setMoveId(item.id)}>
                    <b>{item.name}</b><small>{item.main.split(" · ")[0]} · {MOVE_LEVEL[item.level]} · {item.tool}</small><span className="tr-mv-reps">{item.reps}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="tr-empty-line">이 도구로 하는 동작이 없어요 <button type="button" className="tr-clear" onClick={() => setTool("all")}>도구 전체 보기</button></p>}
        </section>

        <section className="ui-card tr-prog" aria-labelledby="tr-prog-title">
          <div className="tr-dsec-head"><h2 id="tr-prog-title" className="tr-h">{PROGRAM.name} <em>{PROGRAM.week}주차 · 진행 중</em></h2><span className="tr-small">주 {PROGRAM.perWeek}회 · 다음 {PROGRAM.week + 1}주차 {PROGRAM.next}</span></div>
          <ol className="tr-stages">
            {PROGRAM.stages.map((stage, index) => <li key={index} data-s={index + 1 < PROGRAM.week ? "done" : index + 1 === PROGRAM.week ? "now" : undefined}><b>{index + 1}주</b><span>{stage}</span></li>)}
          </ol>
          <h3 className="tr-h3">러너 헬스 프로그램 <small>기본 {PROGRAMS.length}개 · 사전 체험으로 {TASTE_LIMIT}개 더</small></h3>
          <ul className="tr-progs">
            {PROGRAMS.map((item) => <li key={item.name}><b>{item.name}</b><small>{item.meta} · {item.level} · {item.part}</small>{item.tag && <span className="tr-tasted">{item.tag}</span>}</li>)}
          </ul>
        </section>
      </div>

      <aside className="ui-card tr-move" aria-labelledby="tr-move-title">
        <div className="tr-chips"><span className="tr-pur" data-p="base">{BODY_PARTS.find((item) => item.key === move.part)!.label}</span><span className="tr-src">{move.tool}</span><span className="tr-src">{MOVE_LEVEL[move.level]}</span></div>
        <h2 id="tr-move-title" className="tr-detail-title">{move.name}</h2>
        <p className="tr-detail-desc">{move.cue}</p>
        <PhotoSet key={move.id} move={move} />
        <dl className="ui-dl tr-move-dl">
          <dt>주로</dt><dd>{move.main}</dd>
          <dt>돕는</dt><dd>{move.helper}</dd>
          <dt>달릴 때</dt><dd>{move.forRun}</dd>
          <dt>기본</dt><dd>{move.reps} × 3세트 · 세트 사이 45초</dd>
        </dl>
        {move.steps && (
          <>
            <h3 className="tr-h3">순서</h3>
            <ol className="tr-plain-steps">{move.steps.map((text) => <li key={text}>{text}</li>)}</ol>
          </>
        )}
        <div className="tr-detail-acts">
          <button type="button" className="tr-save" aria-pressed={Boolean(added[move.id])} onClick={() => { const on = !added[move.id]; setAdded({ ...added, [move.id]: on }); toast(on ? `${move.name} · 오늘의 헬스에 넣었어요` : `${move.name} · 오늘의 헬스에서 뺐어요`); }}>{added[move.id] ? "넣었어요" : "오늘의 헬스에 넣기"}</button>
          <OverlayButton overlay="phone" className={buttonClass({ variant: "primary", size: "lg", block: true })}><IconPhone size={18} />휴대폰으로 보내기</OverlayButton>
          <p className="tr-detail-note">따라 하기 타이머는 앱에서</p>
        </div>
      </aside>
    </div>
  );
}
