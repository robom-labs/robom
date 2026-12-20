"use client";
// 오른쪽에 늘 서 있는 폰(오늘)과 이번 주 일곱 칸. 끌어 놓는 곳이 둘: 폰 = 오늘, 칸 = 그날.
import type { Payload, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState } from "../drag";
import { CareLine, SideTabs, StartButton, TodayList, UndoBar } from "../parts";
import { Ic } from "./icons";
import { dayLabel } from "./payload";

/** 폰에서 꺼낸 것을 다시 폰에 놓는 것은 바뀌는 일이 없어 밝히지 않아요. */
const fromPhone = (payload: Payload, today: string) => payload.from === "program-today" || (typeof payload.from === "object" && payload.from.date === today);

export function PcPhone({ api, onDay }: { api: TrainWeekApi; onDay: (date: string) => void }) {
  const { active, over } = useDragState();
  const view = api.todayView;
  const hot = !!active && !fromPhone(active, api.today);
  const { care } = view;
  const parts = care.show && care.on ? [`본 운동 ${view.mainMin}`, care.warm && `준비 ${care.warm}`, care.cool && `마무리 ${care.cool}`].filter(Boolean).join(" · ") : "";
  return (
    <aside className="twp-phone-col" aria-label="내 폰 미리보기">
      <div className="twp-phone-cap"><Ic name="phone" size={18} />내 폰 미리보기</div>
      <div className="twp-phone" data-tw-drop="phone" data-hot={hot || undefined} data-over={(hot && over === "phone") || undefined}>
        <div className="twp-scr">
          <header className="twp-ph-head">
            <div><span>{view.label}요일</span><h2>오늘</h2></div>
            {!view.empty && <span className="twp-num"><b>{view.totalMin}</b>분</span>}
            {parts && <small>{parts}</small>}
          </header>
          <SideTabs api={api} layout="pc" />
          <TodayList api={api} layout="pc" />
          <CareLine api={api} layout="pc" />
          <StartButton api={api} layout="pc" />
        </div>
      </div>
      <section className="twp-strip" aria-label="이번 주">
        <h3>이번 주</h3>
        <div>
          {api.strip.map((cell) => (
            <button
              key={cell.date} type="button" className="twp-slot" data-tw-drop={cell.canEdit ? cell.date : undefined}
              data-today={cell.isToday || undefined} data-past={cell.isPast || undefined} data-hot={(active && cell.canEdit) || undefined} data-over={(active && over === cell.date) || undefined}
              aria-label={`${dayLabel(cell)} ${[cell.run?.item.name, ...cell.gyms.map((gym) => gym.name)].filter(Boolean).join(" · ") || "비어 있음"}`}
              onClick={() => onDay(cell.date)}
            >
              <span>{cell.dayName}</span>
              <span className="twp-dots">
                {cell.run && <i data-tone={cell.run.item.tone} />}
                {cell.gyms.length > 0 && <i data-tone="strength" />}
                {cell.empty && <i className="twp-nodot" />}
              </span>
            </button>
          ))}
        </div>
      </section>
      <div className="twp-foot">{api.canUndo ? <UndoBar api={api} /> : <span>이 PC에만 저장</span>}</div>
    </aside>
  );
}
