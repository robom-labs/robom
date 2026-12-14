"use client";
// 훈련 › 근력 (REVISION §50, 보드 PcTrain25Gym): 오늘 플랜의 근력 띠 → 몸 지도(앞·뒤, 점 13개, 누르면 확대·빛, + − 1~2.5배)와 고른 부위의 동작
// → 근력 루틴 만들기([+ 오늘에 넣기] = 블록 줄 저장) → 동작 자세히(모든 동작이 같은 틀) → 러너 근력 프로그램(누르면 주차표, 주차를 누르면 A·B).
// 그림이 없는 동작은 "사진 준비 중" 대신 그 동작의 근육 그림을 크게 보여 준다. 진짜 사람 사진은 쓰지 않는다.
// v2 틀 1차(/train/gym/ 정적 쪽): 설명 글 0 — 동작 자세히는 동작을 눌러야 열리고(처음엔 닫힘), 부위 "달릴 때" · 힘 들어가는 곳은 ⓘ 안.
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) 긴 프로그램 3개 줄은 숨긴다 — 이름뿐이고 주차표가 아직 없어서.
/* eslint-disable @next/next/no-img-element -- 정적 배포라 이미지 최적화 런타임이 없다. 미리 줄여 둔 webp 를 그대로 쓴다. */
import { useState, type MouseEvent } from "react";
import { InfoDot } from "@/components/InfoDot";
import { IconLock, IconPhone } from "@/components/icons";
import { NoticeButton, OverlayButton } from "@/components/shell";
import { buttonClass, toast } from "@/components/ui";
import { useMemberView } from "@/components/auth/member";
import { insertBlock, readDays, writeDays } from "@/lib/blocks/store";
import { useToday } from "@/lib/use-today";
import {
  MOVES, MOVE_STAR_LABEL, MUSCLES, PREMIUM_PROGRAMS, PROGRAMS, ROUTINE_TIMES, SQUAT_PHOTOS, TODAY_GYM,
  easierHarder, moveText, muscleImg, muscleOf, movesFor, programWeek, routineFor, type Move, type Muscle,
} from "@/data/train-gym";
import { PREMIUM_NOTIFY_MESSAGE } from "@/lib/site";
import { LOCKS_ON } from "@/lib/unlock";
import { Stars } from "./bits";
import { useTrainPhone } from "./phone/TrainPhone";

const CREDIT = "근육 그림: BodyParts3D, © DBCLS, CC BY 4.0 · 로봄이 다시 그림";

function BodyMap({ part, onPart }: { part: Muscle; onPart: (key: Muscle) => void }) {
  const [view, setView] = useState<"front" | "back">(muscleOf(part).view);
  const [zoom, setZoom] = useState(false);
  const [scale, setScale] = useState(1);
  const p = muscleOf(part);
  const shown = zoom ? p.view : view;
  const pick = (key: Muscle) => { onPart(key); setZoom(true); setScale(1); setView(muscleOf(key).view); };
  return (
    <section className="ui-card tr-map" aria-labelledby="tr-map-title">
      <div className="tr-dsec-head">
        <h2 id="tr-map-title" className="tr-h">몸 지도</h2>
        <div className="ui-seg tr-view" role="group" aria-label="앞 뒤">
          <button type="button" aria-pressed={shown === "front"} onClick={() => { setView("front"); setZoom(false); }}>앞</button>
          <button type="button" aria-pressed={shown === "back"} onClick={() => { setView("back"); setZoom(false); }}>뒤</button>
        </div>
      </div>
      <div className="tr-stage">
        {!zoom ? (
          <>
            <img className="tr-full" src={muscleImg(view)} alt={view === "front" ? "몸 앞쪽 근육" : "몸 뒤쪽 근육"} width={800} height={800} decoding="async" />
            {MUSCLES.filter((item) => item.view === view).map((item) => (
              <button key={item.key} type="button" className="tr-dot" data-on={item.key === part || undefined} data-side={item.side} style={{ left: `${item.dot[0]}%`, top: `${item.dot[1]}%` }} onClick={() => pick(item.key)} aria-label={`${item.name} 보기`}>
                <i aria-hidden="true" /><b>{item.name}</b>
              </button>
            ))}
          </>
        ) : (
          <div className="tr-zoom">
            <div className="tr-zimg" style={{ transformOrigin: `${p.glow[0]}% ${p.glow[1]}%`, transform: `scale(${scale})` }}>
              <img src={muscleImg(part)} alt={`${p.name} 근육 확대`} width={800} height={800} decoding="async" />
              <span className="tr-glow" style={{ left: `${p.glow[0]}%`, top: `${p.glow[1]}%` }} aria-hidden="true" />
            </div>
            <div className="tr-zc">
              <button type="button" onClick={() => setScale(Math.min(2.5, scale + 0.5))} disabled={scale >= 2.5} aria-label="더 크게">+</button>
              <button type="button" onClick={() => setScale(Math.max(1, scale - 0.5))} disabled={scale <= 1} aria-label="더 작게">−</button>
            </div>
            <button type="button" className="tr-inset" onClick={() => { setZoom(false); setView(p.view); }} aria-label="전신 보기">
              <img src={muscleImg(p.view)} alt="" width={800} height={800} decoding="async" />
              <span className="tr-pin" style={{ left: `${p.dot[0]}%`, top: `${p.dot[1]}%` }} aria-hidden="true" />
              <span className="tr-inset-t">전신 보기</span>
            </button>
          </div>
        )}
      </div>
      <div className="tr-pchips" role="group" aria-label="부위 고르기">
        {MUSCLES.map((item) => <button key={item.key} type="button" className="ui-chip" aria-pressed={item.key === part} onClick={() => pick(item.key)}>{item.name}</button>)}
      </div>
      <p className="tr-credit">{CREDIT}</p>
    </section>
  );
}

function MoveDetail({ move, onMove }: { move: Move; onMove: (id: string) => void }) {
  const [glow, setGlow] = useState(false);
  const text = moveText(move);
  const { easy, hard } = easierHarder(move);
  const main = muscleOf(move.muscle);
  return (
    <section className="ui-card tr-mdet" aria-labelledby="tr-move-title">
      <div className="tr-mdet-pic">
        <div className="tr-mh">
          <h3 id="tr-move-title" className="tr-detail-title">{move.name}</h3>
          <Stars n={move.stars} size="lg" />
          <span className="tr-small">{move.tool} · {move.reps} × 3세트</span>
        </div>
        {move.photos ? (
          <>
            <ol className="tr-seq">
              {SQUAT_PHOTOS.map((photo, index) => (
                <li key={photo.src}>
                  <span className="tr-shot">
                    <img src={photo.src} alt={`${move.name} ${index + 1}번 · ${photo.name}`} width={240} height={240} loading="lazy" decoding="async" />
                    {glow && <img className="tr-shot-glow" src={photo.glow} alt="" width={240} height={240} loading="lazy" decoding="async" />}
                  </span>
                  <span className="tr-seq-cap"><b className="num">{index + 1}</b>{photo.name}</span>
                </li>
              ))}
            </ol>
            <button type="button" className="tr-glow-btn" aria-pressed={glow} onClick={() => setGlow(!glow)}>힘 들어가는 곳 보기</button>
          </>
        ) : (
          <figure className="tr-mbig">
            <img src={muscleImg(move.muscle)} alt={`${move.name} · 힘 들어가는 곳 ${main.name}`} width={800} height={800} loading="lazy" decoding="async" />
            <InfoDot label="힘 들어가는 곳" place="map">힘 들어가는 곳: {main.name} (+ {muscleOf(move.help).name})</InfoDot>
          </figure>
        )}
        <ul className="tr-mis">
          {text.mistakes.map((item) => <li key={item.bad}><b>실수 · {item.bad}</b><span>{item.fix}</span></li>)}
        </ul>
      </div>
      <table className="tr-mtb">
        <tbody>
          <tr><th scope="row">왜 해요</th><td>{text.why}</td></tr>
          <tr><th scope="row">어떻게</th><td><ol>{text.how.map((line) => <li key={line}>{line}</li>)}</ol></td></tr>
          <tr><th scope="row">속도·숨</th><td>{text.tempo}</td></tr>
          <tr><th scope="row">맞게 하나</th><td>{text.feel}</td></tr>
          <tr><th scope="row">쉽게·어렵게</th><td className="tr-eh">
            {easy ? <button type="button" onClick={() => onMove(easy.id)}>쉽게 · {easy.name}</button> : <span>이 부위에서 가장 쉬운 동작이에요</span>}
            {hard ? <button type="button" onClick={() => onMove(hard.id)}>어렵게 · {hard.name}</button> : <span>이 부위에서 가장 어려운 동작이에요</span>}
          </td></tr>
          <tr><th scope="row">언제</th><td>{text.when}</td></tr>
          <tr><th scope="row">멈춰요</th><td>{text.stop}</td></tr>
        </tbody>
      </table>
    </section>
  );
}

export function GymTab() {
  const member = useMemberView().status === "member";
  const today = useToday();
  const phone = useTrainPhone();
  const [part, setPart] = useState<Muscle>("gmed");
  // 동작 자세히는 처음엔 닫힘(null) — 동작을 누르면 열린다.
  const [moveId, setMoveId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState<number>(20);
  const [progId, setProgId] = useState<string>(TODAY_GYM.program);
  const [week, setWeek] = useState<number>(TODAY_GYM.week - 1);

  const p = muscleOf(part);
  const list = movesFor(part);
  const move = moveId === null ? null : MOVES.find((item) => item.id === moveId) ?? list[0];
  const routine = routineFor(part, minutes);
  const prog = PROGRAMS.find((item) => item.id === progId)!;
  const [dayA, dayB] = programWeek(prog, week);
  const todayProg = PROGRAMS.find((item) => item.id === TODAY_GYM.program)!;
  // 부위를 바꾸면 열려 있던 동작 자세히만 그 부위 첫 동작으로 바꾼다(닫혀 있으면 그대로 닫힘).
  const onPart = (key: Muscle) => { setPart(key); const first = movesFor(key)[0]; if (first) setMoveId((now) => (now === null ? null : first.id)); };
  // 열린 뒤 그려진 동작 자세히로 내려 간다.
  const showMove = (id: string) => { setMoveId(id); requestAnimationFrame(() => document.getElementById("tr-move-title")?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  // 루틴을 오늘 블록 줄에 근력 블록으로(기기 먼저 · ⑱-16).
  // 러닝 다음에 넣으면 그날 줄 아래에 쌓여요(폰 미리보기에 ② 로).
  const addRoutine = (event: MouseEvent<HTMLButtonElement>) => {
    const edit = insertBlock(readDays(), { kind: "strength", title: `${p.name} 근력 ${routine.minutes}분`, min: routine.minutes }, { date: today }, Date.now());
    if (!edit.ok || !writeDays(edit.days)) { if (edit.ok) phone.failed(); toast(edit.ok ? "이 브라우저에 저장이 막혀 있어요" : "오늘은 운동이 2개로 꽉 찼어요"); return; }
    phone.landed(event.currentTarget, today);
    toast(`${p.name} 근력 ${routine.minutes}분 · 오늘에 넣었어요`);
  };
  const openProgram = () => { setProgId(TODAY_GYM.program); setWeek(TODAY_GYM.week - 1); document.getElementById("tr-prog-title")?.scrollIntoView({ block: "start", behavior: "smooth" }); };

  return (
    <div className="tr-gym">
      <section className="tr-gband" aria-label="오늘 플랜의 근력">
        {member ? (
          <p><small>오늘 플랜의 근력</small><b>아직 플랜이 없어요</b></p>
        ) : (
          <>
            <p><small>오늘 플랜의 근력</small><b>{todayProg.name} · {TODAY_GYM.week}주차 {TODAY_GYM.day} · {TODAY_GYM.minutes}분</b></p>
            <button type="button" className="tr-gband-sec" onClick={openProgram}>동작 보기</button>
            <OverlayButton overlay="phone" className={buttonClass({ variant: "primary" })}><IconPhone size={17} />휴대폰으로 따라 하기</OverlayButton>
          </>
        )}
      </section>

      <div className="tr-gtop">
        <BodyMap part={part} onPart={onPart} />
        <section className="ui-card tr-part" aria-labelledby="tr-part-title">
          <p className="tr-small">{p.sci}</p>
          <div className="tr-part-head">
            <h2 id="tr-part-title" className="tr-part-name">{p.name}</h2>
            <InfoDot label={`${p.name} · 달릴 때`}>달릴 때: {p.role}</InfoDot>
          </div>
          <h3 className="tr-h3">이 부위를 키우는 동작 <small>{list.length}개</small></h3>
          <ul className="tr-movelist">
            {list.map((item) => (
              <li key={item.id}>
                <button type="button" aria-pressed={item.id === move?.id} onClick={() => showMove(item.id)}>
                  <span className="tr-th"><img src={item.photos ? SQUAT_PHOTOS[1].src : muscleImg(item.muscle)} alt="" width={56} height={56} loading="lazy" decoding="async" /></span>
                  <span className="tr-mv-t"><b>{item.name}{item.muscle !== part && <em>돕는 근육</em>}</b><small>{item.tool} · {item.reps}</small></span>
                  <Stars n={item.stars} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="tr-sec-head"><h2 className="ui-h2">근력 루틴 만들기</h2></div>
      <section className="ui-card tr-routine" aria-label="근력 루틴 만들기">
        <div className="tr-frow" role="group" aria-label="루틴 시간">
          <span className="tr-fk">부위</span><span className="ui-chip" aria-current="true">{p.name}</span>
          <span className="tr-fk tr-fk-gap">시간</span>
          {ROUTINE_TIMES.map((value) => <button key={value} type="button" className="ui-chip" aria-pressed={value === minutes} onClick={() => setMinutes(value)}>{value}분</button>)}
          <button type="button" className={buttonClass({ variant: "secondary", size: "sm", className: "tr-push" })} onClick={addRoutine}>+ 오늘에 넣기</button>
        </div>
        <ol className="tr-rlist">
          {routine.moves.map((item) => <li key={item.id}><button type="button" onClick={() => showMove(item.id)}><b>{item.name}</b><span>{item.reps} × {routine.sets}세트</span></button></li>)}
        </ol>
        <p className="tr-small">동작 <b>{routine.moves.length}개</b> · <b>{routine.sets}세트</b> · 세트 사이 쉼 <b>{routine.rest}</b> · 약 <b>{routine.minutes}분</b></p>
      </section>

      {move && (
        <>
          <div className="tr-sec-head"><h2 className="ui-h2">동작 자세히</h2><span className="tr-small">{MOVE_STAR_LABEL[move.stars]}</span></div>
          <MoveDetail key={move.id} move={move} onMove={showMove} />
        </>
      )}

      <div className="tr-sec-head"><h2 className="ui-h2" id="tr-prog-title">러너 근력 프로그램</h2></div>
      <ul className="tr-pgs">
        {PROGRAMS.map((item) => (
          <li key={item.id}>
            <button type="button" aria-pressed={item.id === progId} onClick={() => { setProgId(item.id); setWeek(0); }}>
              <span className="tr-pg-star">{item.stars}</span><b>{item.name}</b><small>{item.meta} · {item.weeks}주</small>
              {!member && item.id === TODAY_GYM.program && <span className="tr-today-tag">진행 중</span>}
            </button>
          </li>
        ))}
        {LOCKS_ON && <li className="tr-pglk"><NoticeButton className="tr-pglk-btn" message={PREMIUM_NOTIFY_MESSAGE}><IconLock size={15} strokeWidth={2.4} />프리미엄 프로그램 {PREMIUM_PROGRAMS.length}개 · {PREMIUM_PROGRAMS.join(" · ")}</NoticeButton></li>}
      </ul>
      <section className="ui-card tr-prog" aria-label={`${prog.name} 주차표`}>
        <div className="tr-prog-head">
          <b>{prog.name}</b><span className="tr-pg-star">{prog.stars}</span><span className="tr-small">{prog.meta}</span>
        </div>
        <div className="tr-wk" role="group" aria-label="주차">
          {prog.weekNames.map((name, index) => <button key={index} type="button" aria-pressed={index === week} onClick={() => setWeek(index)}><b>{prog.weeks > 1 ? `${index + 1}주` : "매일"}</b><span>{name}</span></button>)}
        </div>
        <div className="tr-ab">
          {[dayA, dayB].map((day, index) => (
            <div key={index}>
              <h4>{prog.weeks > 1 ? `${week + 1}주 · ` : ""}{index === 0 ? "A" : "B"}</h4>
              <ol>{day.map(([name, reps]) => <li key={name}>{name} <span>{reps}</span></li>)}</ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
