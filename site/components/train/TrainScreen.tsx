"use client";
// 훈련 화면 틀: 맨 위는 러닝·근력·헬스·식단 탭 하나뿐(머리 글·날짜 줄은 없앴다, REVISION §50).
// v2 틀 1차: 탭마다 진짜 주소 /train/run/ · /train/strength/ · /train/gym/ · /train/diet/ (옛 /train/#strength · #gym · #diet 는 /train/ 이 넘긴다 — app/train/page.tsx).
// 근력(/train/strength/, 21-W1 · Kit ⑧) = 자리 · 도구 칩으로 짜는 맨몸 · 밴드 근력. 헬스(/train/gym/, 몸 지도 · 루틴 · 프로그램)는 64-7 결정대로 따로 둔다
// (근력 탭 맨 아래 [헬스 기록] · 합칠지는 다음 패치).
// 러닝 탭 안에서 고른 훈련은 여전히 #조각(/train/run/#yasso-800). 차례대로 진행(?run=)은 SequenceHost(#190). 쪽 제목(h1 "훈련")은 화면 읽기용으로만 둔다.
// 러닝 · 근력 · 헬스 탭 옆에는 내 폰 미리보기(⑱-4 · ⑱-15): 1680~ 오른쪽 곁칸(304), 1024~1679 는 접은 단추(1440~1679 는 2단 + 서랍이라 칸 없음), 그보다 좁으면 없음.
// 곁칸(.tr-side)은 맨 위가 고른 훈련 자세히 자리(.tr-side-slot · 훈련 고르기가 createPortal 로 채움), 그 아래가 폰. 틀(Panes)로 바꾸기 쉽게 그냥 div.
import { lazy, Suspense, useCallback, useMemo, useRef, useState } from "react";
import { A } from "@/components/ui/A";
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { useLayout } from "@/components/plan-day/stores";
import type { SaveState } from "@/components/plan-day/PhonePreview";
import { useToday } from "@/lib/use-today";
import { DietTab } from "./DietTab";
import { useDays, useWide } from "./fit/hooks";
import { GymTab } from "./GymTab";
import { PhoneFold, PhonePanel, TrainPhone, TrainPhoneContext, cardOf, flyInto, type TrainPhoneApi } from "./phone/TrainPhone";
import { RunTab } from "./RunTab";
import { useHash } from "./stores";

// 근력 탭(사전 133동작 · 그림 · lib/kit)은 그 쪽에서만 받아요 — 러닝 탭을 가볍게.
const StrengthTab = lazy(() => import("@/components/kit/StrengthTab").then((mod) => ({ default: mod.StrengthTab })));

export type TrainTab = "run" | "strength" | "gym" | "diet";
export const TRAIN_TABS: readonly { value: TrainTab; label: string; href: string }[] = [
  { value: "run", label: "러닝", href: "/train/run/" },
  { value: "strength", label: "근력", href: "/train/strength/" },
  { value: "gym", label: "헬스", href: "/train/gym/" },
  { value: "diet", label: "식단", href: "/train/diet/" },
];
/** 오른쪽 곁칸(3단)은 1680부터(train.css 와 같은 경계). 플랜 화면(1440~ 3단)과 따로예요. */
const COL_QUERY = "(min-width: 1680px)";

export function TrainScreen({ tab }: { tab: TrainTab }) {
  const hash = useHash();
  const layout = useLayout();
  const col = useWide(COL_QUERY);
  const today = useToday();
  const days = useDays();
  const [picked, setPicked] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLButtonElement>(null);

  // 폰 그림은 넣는 탭(러닝 · 근력 · 헬스)에서만: 1680~ 오른쪽 곁칸 · 1024~1679 접은 단추. 태블릿 세로 · 폰 · 서버 그림에는 없음(DOM 0).
  const side = tab !== "diet" && (layout === "pc" || layout === "wide") ? (col ? "col" : "fold") : null;
  const date = picked ?? today;
  const onSave = useCallback((ok: boolean) => setSave(ok ? "saved" : "failed"), []);
  const api = useMemo<TrainPhoneApi>(() => ({
    date,
    pick: setPicked,
    landed: (from, day) => {
      setPicked(day);
      setSave("saved");
      flyInto(cardOf(from), frame.current ?? fold.current);
    },
    failed: () => setSave("failed"),
    slot,
  }), [date, slot]);
  const close = useCallback(() => setOpen(false), []);

  const phone = <TrainPhone days={days} date={date} today={today} save={save} onSave={onSave} frameRef={frame} />;
  return (
    <TrainPhoneContext.Provider value={api}>
      <div className="tr">
        <h1 className="sr-only" id="page-title">훈련</h1>
        <SequenceHost />
        <div className="tr-cols" data-phone={side ?? undefined}>
          <div className="tr-maincol">
            <nav className="tr-tabs" aria-label="훈련 종류" data-fold={side === "fold" || undefined}>
              <div className="ui-seg">
                {TRAIN_TABS.map((item) => <A key={item.value} href={item.href} className="ui-seg-btn" aria-current={item.value === tab ? "page" : undefined}>{item.label}</A>)}
              </div>
              {side === "fold" ? <PhoneFold open={open} onOpen={() => setOpen(true)} buttonRef={fold} /> : null}
            </nav>
            {tab === "run" ? <RunTab hash={hash} /> : tab === "strength" ? <Suspense fallback={<p className="kt-wait" aria-busy="true" />}><StrengthTab /></Suspense> : tab === "gym" ? <GymTab /> : <DietTab />}
          </div>
          {side === "col" ? (
            <div className="tr-side">
              <div className="tr-side-slot" ref={setSlot} />
              <div className="tr-phone">{phone}</div>
            </div>
          ) : null}
        </div>
        {side === "fold" && open ? <PhonePanel onClose={close}>{phone}</PhonePanel> : null}
      </div>
    </TrainPhoneContext.Provider>
  );
}
