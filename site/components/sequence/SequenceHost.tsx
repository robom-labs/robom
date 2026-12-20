"use client";
// 훈련 · 오늘 쪽 맨 위에 한 줄로 다는 부품(⑱-16): "이어 하기" 카드 + 진행 화면(?run=<줄 id> 로 열림).
// ?run=today-<날짜> 는 저장된 줄이 아니라 그때 만든 오늘 할 것(준비 운동 → 러닝 → 근력 → 마무리, lib/train-week/today).
// 앱 웹뷰 안이면 진행 화면 대신 그날 블록 줄을 앱에 robom:day 로 넘겨요(앱 타이머가 진행).
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/ui";
import { sendDayToApp, toDayMessage } from "@/lib/blocks/bridge";
import { dayLines, daysBetween, readDays } from "@/lib/blocks/store";
import { todayInKorea } from "@/lib/dates";
import { continueToday, lineKey, newSequence, parseSeq, resumeCard, sameLine, SEQ_STORAGE_KEY, stopHere, subscribeSeq, todayLineDate, type SeqState } from "@/lib/sequence";
import { composeToday } from "@/lib/train-week/today";
import { moveOf } from "./moves";
import { BLOCK_SHORT, resumeModel } from "./screen";
import { SeqRunner } from "./SeqRunner";
import { unlock } from "./sound";
import { BLOCK_COLOR, type BlockLine } from "@/lib/blocks/types";
import { KitPreview } from "@/components/kit/KitPreview";
import { kitLevelOf, startLine, type KitBuilt } from "@/lib/blocks/kit";
import { KIT_DATA } from "@/lib/blocks/kit-data";
import { readRecent, rememberRecent, todaySetup, toggleKitChip } from "@/lib/blocks/kit-store";
import { picksOf, type KitLevel } from "@/lib/kit";
import type { KitRunCtx } from "./KitActions";
import { useMemberLevel } from "@/components/kit/member-level";
import "./sequence.css";

const APP_UA = /\bRobomApp\/\d/;

const readRaw = () => {
  try {
    return window.localStorage.getItem(SEQ_STORAGE_KEY);
  } catch {
    return null;
  }
};

/** 줄 찾기: today-<날짜> = 지금 만든 오늘 할 것, 나머지 = 기기에 저장된 블록 줄. */
function lineOf(id: string): BlockLine | null {
  const date = todayLineDate(id);
  return date ? composeToday(date) : readDays().lines.find((item) => item.id === id) ?? null;
}

/** 주소 ?run= 을 읽고 지워요(진행 화면은 겹침이라 주소에 남기지 않음 — 뒤로 = 닫기). */
function takeRunParam() {
  const url = new URL(window.location.href);
  const id = url.searchParams.get("run");
  if (!id) return null;
  url.searchParams.delete("run");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  return id;
}

type KitReady = { line: BlockLine; built: (KitBuilt & { title: string })[]; setup: ReturnType<typeof todaySetup> };

/**
 * 시작하는 기기에서 틀 블록의 동작 목록을 만들어 진행 상태를 만들어요(§64-3 다): 이 기기의 자리 · 도구 · 오늘 날짜 · 최근 목록.
 * 만든 목록은 진행 상태(기기 저장)에만 — 블록 줄(robom:days:v1) · 서버에는 틀 id 만 남아요. 만든 목록은 최근 목록으로 남겨요(돌려 뽑기).
 * 수준: 줄에 적힌 수준 → 회원 fit_level(member) → 입문 3.
 */
function prepare(line: BlockLine, today: string, member: KitLevel): { seq: SeqState; ready: KitReady; kit: KitRunCtx } {
  const setup = todaySetup(today);
  const level = kitLevelOf(line, member);
  const made = startLine(line, { data: KIT_DATA, setup, date: today, level, recent: (kind, salt) => readRecent(kind, today, salt) });
  for (const block of made.built) if (block.kind !== "fixed") rememberRecent(block.kind, today, block.blockId, picksOf(block.items));
  const titles = new Map(line.blocks.map((block) => [block.id, block.title]));
  return {
    seq: { ...newSequence(made.line, { day: today, now: Date.now(), moveOf }), ...(todayLineDate(line.id) ? { source: lineKey(line) } : {}) },
    ready: { line, built: made.built.map((block) => ({ ...block, title: titles.get(block.blockId) ?? "" })), setup },
    kit: { setup, level },
  };
}

/** 이어 하기 · 저장된 진행: 그 줄의 수준 · 오늘 자리 · 도구(줄에 수준이 없거나 줄을 못 찾으면 회원 수준 → 입문). */
function kitFor(lineId: string, today: string, member: KitLevel): KitRunCtx {
  const line = lineOf(lineId);
  return { setup: todaySetup(today), level: line ? kitLevelOf(line, member) : member };
}

export function SequenceHost() {
  const raw = useSyncExternalStore(subscribeSeq, readRaw, () => null);
  const saved = useMemo(() => parseSeq(raw), [raw]);
  const [running, setRunning] = useState<SeqState | null>(null);
  const [ready, setReady] = useState<KitReady | null>(null);
  const [kit, setKit] = useState<KitRunCtx | null>(null);
  // 회원이면 서버 fit_level(읽기만 · 메모리), 손님 · 값 없음 = 입문(3).
  // 아직 안 정해졌으면(pending · 최대 400ms) 시작을 그만큼만 미뤘다가 정해진 수준(늦으면 3)으로 시작해요.
  const { level: member, pending } = useMemberLevel();
  const waiting = useRef<((level: KitLevel) => void)[]>([]);
  const withLevel = useCallback((run: (level: KitLevel) => void) => {
    if (pending) waiting.current.push(run);
    else run(member);
  }, [pending, member]);
  // 정해지면 미뤄 둔 시작을 한 틈 뒤에 해요(effect 안에서 바로 setState 하지 않게).
  useEffect(() => {
    if (pending || !waiting.current.length) return;
    const runs = waiting.current.splice(0);
    window.setTimeout(() => { for (const run of runs) run(member); }, 0);
  }, [pending, member]);
  /** 새 진행 상태 + 미리보기 + 바꾸기 값(시작 전 칩을 누르면 다시 만듦). */
  const begin = useCallback((line: BlockLine) => withLevel((level) => {
    const made = prepare(line, todayInKorea(), level);
    setReady(made.ready);
    setKit(made.kit);
    setRunning(made.seq);
  }), [withLevel]);
  /** 이어 하기 · 저장된 진행: 목록은 그대로 · 바꾸기 값만. */
  const keep = useCallback((state: SeqState) => withLevel((level) => {
    setReady(null);
    setKit(kitFor(state.lineId, todayInKorea(), level));
    setRunning(state);
  }), [withLevel]);
  /** 시작 전 칩: 오늘만 바꾸고 그 기기 목록을 다시 만들어요(근력 블록만 바뀜). */
  const toggle = useCallback((which: "floor" | "band") => {
    if (!ready) return;
    toggleKitChip(which, todayInKorea());
    begin(ready.line);
  }, [ready, begin]);

  // 주소 ?run= 으로 열기(effect 안에서 바로 setState 하지 않게 한 틈 뒤에).
  useEffect(() => {
    const timer = window.setTimeout(openFromUrl, 0);
    return () => window.clearTimeout(timer);
    function openFromUrl() {
      const id = takeRunParam();
      if (!id) return;
      const isToday = todayLineDate(id) !== null;
      const line = lineOf(id);
      const bridge = (window as { ReactNativeWebView?: unknown }).ReactNativeWebView;
      if (line && bridge && APP_UA.test(window.navigator.userAgent) && sendDayToApp(toDayMessage(line.date, isToday ? [line] : dayLines(readDays(), line.date), moveOf))) {
        toast("앱에서 이어서 진행해요");
        return;
      }
      const kept = parseSeq(readRaw());
      // 오늘 줄은 하루 내내 id 가 같아요: 멈춘 뒤 훈련을 바꿨으면 새로 시작해요.
      if (kept && kept.lineId === id && (!isToday || !line || sameLine(kept, line))) {
        keep(kept);
        return;
      }
      if (!line || !line.blocks.some((block) => !block.suggested)) {
        toast(isToday ? "오늘 담은 훈련 없음" : "이 운동 줄을 이 기기에서 찾지 못했어요");
        return;
      }
      begin(line);
    }
  }, [begin, keep]);

  const close = useCallback(() => setRunning(null), []);

  return (
    <>
      {saved && !running && (
        <ResumeCard
          state={saved}
          onResume={() => {
            unlock();
            keep(continueToday(saved, todayInKorea(), Date.now()).state);
          }}
          onStop={() => keep(stopHere(saved, Date.now()).state)}
        />
      )}
      {running && (
        <SeqRunner
          key={running.id}
          initial={running}
          onClose={close}
          kit={kit}
          preview={ready && running.status === "ready" ? <KitPreview built={ready.built} setup={ready.setup} chips={ready.built.some((block) => block.kind === "strength")} onToggle={toggle} dark /> : null}
        />
      )}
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
