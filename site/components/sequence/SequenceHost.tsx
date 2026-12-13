"use client";
// 훈련 · 오늘 쪽 맨 위에 한 줄로 다는 부품(⑱-16): "이어 하기" 카드 + 진행 화면(?run=<줄 id> 로 열림).
// 앱 웹뷰 안이면 진행 화면 대신 그날 블록 줄을 앱에 robom:day 로 넘겨요(앱 타이머가 진행).
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/ui";
import { sendDayToApp, toDayMessage } from "@/lib/blocks/bridge";
import { dayLines, daysBetween, readDays } from "@/lib/blocks/store";
import { todayInKorea } from "@/lib/dates";
import { continueToday, newSequence, parseSeq, resumeCard, SEQ_STORAGE_KEY, stopHere, subscribeSeq, type SeqState } from "@/lib/sequence";
import { moveOf } from "./moves";
import { BLOCK_SHORT, resumeModel } from "./screen";
import { SeqRunner } from "./SeqRunner";
import { unlock } from "./sound";
import { BLOCK_COLOR } from "@/lib/blocks/types";
import "./sequence.css";

const APP_UA = /\bRobomApp\/\d/;

const readRaw = () => {
  try {
    return window.localStorage.getItem(SEQ_STORAGE_KEY);
  } catch {
    return null;
  }
};

/** 주소 ?run= 을 읽고 지워요(진행 화면은 겹침이라 주소에 남기지 않음 — 뒤로 = 닫기). */
function takeRunParam() {
  const url = new URL(window.location.href);
  const id = url.searchParams.get("run");
  if (!id) return null;
  url.searchParams.delete("run");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  return id;
}

export function SequenceHost() {
  const raw = useSyncExternalStore(subscribeSeq, readRaw, () => null);
  const saved = useMemo(() => parseSeq(raw), [raw]);
  const [running, setRunning] = useState<SeqState | null>(null);

  // 주소 ?run= 으로 열기(effect 안에서 바로 setState 하지 않게 한 틈 뒤에).
  useEffect(() => {
    const timer = window.setTimeout(openFromUrl, 0);
    return () => window.clearTimeout(timer);
    function openFromUrl() {
      const id = takeRunParam();
      if (!id) return;
      const days = readDays();
      const line = days.lines.find((item) => item.id === id);
      const bridge = (window as { ReactNativeWebView?: unknown }).ReactNativeWebView;
      if (line && bridge && APP_UA.test(window.navigator.userAgent) && sendDayToApp(toDayMessage(line.date, dayLines(days, line.date), moveOf))) {
        toast("앱에서 이어서 진행해요");
        return;
      }
      const kept = parseSeq(readRaw());
      if (kept && kept.lineId === id) {
        setRunning(kept);
        return;
      }
      if (!line || !line.blocks.some((block) => !block.suggested)) {
        toast("이 운동 줄을 이 기기에서 찾지 못했어요");
        return;
      }
      setRunning(newSequence(line, { day: todayInKorea(), now: Date.now(), moveOf }));
    }
  }, []);

  const close = useCallback(() => setRunning(null), []);

  return (
    <>
      {saved && !running && (
        <ResumeCard
          state={saved}
          onResume={() => {
            unlock();
            setRunning(continueToday(saved, todayInKorea(), Date.now()).state);
          }}
          onStop={() => setRunning(stopHere(saved, Date.now()).state)}
        />
      )}
      {running && <SeqRunner key={running.id} initial={running} onClose={close} />}
    </>
  );
}

/** 이어 하기 카드(남은 블록 · 남은 분). 날이 바뀌었으면 [이어 하기] / [여기까지 저장] 둘 중 고름. */
export function ResumeCard({ state, onResume, onStop }: { state: SeqState; onResume: () => void; onStop: () => void }) {
  const today = todayInKorea();
  const model = resumeModel(resumeCard(state), today, state.paused?.at ?? null, daysBetween(state.day, today));
  return (
    <section className="sq-resume" aria-labelledby="sq-resume-title">
      <div className="sq-resume-head">
        <h2 id="sq-resume-title" className="sq-resume-chip">▶ {model.head}</h2>
        <span className="sq-resume-when">{model.when}</span>
      </div>
      <ol className="sq-resume-dots" aria-label="블록 줄">
        {state.blocks.map((block, index) => {
          const run = state.runs[index];
          return (
            <li key={block.id} data-color={BLOCK_COLOR[block.kind]} data-state={index === state.at && run.state !== "done" ? "now" : run.state}>
              {run.state === "done" ? "✓ " : ""}{BLOCK_SHORT[block.kind]}
            </li>
          );
        })}
      </ol>
      <p className="sq-resume-t">
        <strong>{model.title}</strong>
        {model.from && <span>{model.from}</span>}
      </p>
      <dl className="sq-resume-stats">
        <div><dt>남은 블록</dt><dd>{model.blocks}</dd></div>
        <div><dt>남은 시간</dt><dd>{model.min}<small>분</small></dd></div>
      </dl>
      <div className="sq-resume-acts">
        <button type="button" className="sq-rbtn sq-rbtn--primary" onClick={onResume}>▶ 이어 하기</button>
        <button type="button" className="sq-rbtn" onClick={onStop}>여기까지 저장</button>
      </div>
    </section>
  );
}
