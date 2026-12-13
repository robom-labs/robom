"use client";
// 훈련 화면 틀: 맨 위는 러닝·근력·식단 탭 하나뿐(머리 글·날짜 줄은 없앴다, REVISION §50). 탭은 주소 #gym · #diet 로도 열린다.
// 쪽 제목(h1 "훈련")은 화면 읽기용으로만 둔다.
// 러닝 · 근력 탭 옆에는 내 폰 미리보기(⑱-4): PC 1440~ 오른쪽 칸, 태블릿 가로는 접은 단추, 그보다 좁으면 없음.
import { useCallback, useMemo, useRef, useState } from "react";
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { useLayout } from "@/components/plan-day/stores";
import type { SaveState } from "@/components/plan-day/PhonePreview";
import { Segmented } from "@/components/ui";
import { useToday } from "@/lib/use-today";
import { DietTab } from "./DietTab";
import { useDays } from "./fit/hooks";
import { GymTab } from "./GymTab";
import { PhoneFold, PhonePanel, TrainPhone, TrainPhoneContext, cardOf, flyInto, type TrainPhoneApi } from "./phone/TrainPhone";
import { RunTab } from "./RunTab";
import { setHash, useHash } from "./stores";

type Tab = "run" | "gym" | "diet";
const TABS = [{ value: "run", label: "러닝" }, { value: "gym", label: "근력" }, { value: "diet", label: "식단" }] as const;

export function TrainScreen() {
  const hash = useHash();
  const tab: Tab = hash === "gym" || hash === "diet" ? hash : "run";
  const layout = useLayout();
  const today = useToday();
  const days = useDays();
  const [picked, setPicked] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [open, setOpen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLButtonElement>(null);

  // 폰 그림은 넣는 탭(러닝 · 근력)에서만. 태블릿 세로 · 폰 · 서버 그림에는 없음(DOM 0).
  const side = tab !== "diet" && (layout === "pc" || layout === "wide") ? layout : null;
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
  }), [date]);
  const close = useCallback(() => setOpen(false), []);

  const phone = <TrainPhone days={days} date={date} today={today} save={save} onSave={onSave} frameRef={frame} />;
  return (
    <TrainPhoneContext.Provider value={api}>
      <div className="tr">
        <h1 className="sr-only" id="page-title">훈련</h1>
        <SequenceHost />
        <div className="tr-cols" data-phone={side ?? undefined}>
          <div className="tr-maincol">
            <div className="tr-tabs" data-fold={side === "wide" || undefined}>
              <Segmented label="훈련 종류" value={tab} onChange={(value) => setHash(value === "run" ? "" : value)} options={TABS} />
              {side === "wide" ? <PhoneFold open={open} onOpen={() => setOpen(true)} buttonRef={fold} /> : null}
            </div>
            {tab === "run" ? <RunTab hash={hash} /> : tab === "gym" ? <GymTab /> : <DietTab />}
          </div>
          {side === "pc" ? <div className="tr-phone">{phone}</div> : null}
        </div>
        {side === "wide" && open ? <PhonePanel onClose={close}>{phone}</PhonePanel> : null}
      </div>
    </TrainPhoneContext.Provider>
  );
}
