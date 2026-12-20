"use client";
// 오른쪽에 늘 서 있는 폰(오늘)과 이번 주 일곱 칸. 끌어 놓는 곳이 둘: 폰 = 오늘, 칸 = 그날.
// 보는 화면이라 [시작]은 없어요(타이머는 휴대폰에서만).
import { useAccountSynced } from "@/components/account/use-server-save";
import type { Payload, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState } from "../drag";
import { CareLine, SideTabs, TodayList, UndoBar } from "../parts";
import { Ic } from "./icons";
import { dayLabel } from "./payload";

/** 폰에서 꺼낸 것을 다시 폰에 놓는 것은 바뀌는 일이 없어 밝히지 않아요. */
const fromPhone = (payload: Payload, today: string) => payload.from === "program-today" || (typeof payload.from === "object" && payload.from.date === today);

/** 빈 폰: 권하는 훈련 밑에 바로 담을 수 있는 세 줄(러닝 둘 · 달린 뒤 근력 하나). */
function Quick({ api }: { api: TrainWeekApi }) {
  const gym = api.gymGroups.find((group) => group.key === "post")?.items[0];
  const list: Payload[] = api.menu.filter((item) => item.key !== api.todayView.suggest?.key && !item.lock).slice(0, 2).map((item) => ({ kind: "run", item }));
  if (gym) list.push({ kind: "gym", item: gym });
  return (
    <ul className="twp-ph-quick">
      {list.map((payload) => (
        <li key={payload.item.name}>
          <button type="button" aria-label={`${payload.item.name} 폰에 담기`} onClick={() => api.put(payload, api.today)}>
            <i style={{ background: `var(--t-${payload.kind === "run" ? payload.item.tone : "strength"})` }} /><span>{payload.item.name}</span><span className="twp-num"><b>{payload.item.min}</b>분</span><Ic name="plus" size={18} w={2.4} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PcPhone({ api, onDay }: { api: TrainWeekApi; onDay: (date: string) => void }) {
  const { active, over } = useDragState();
  const synced = useAccountSynced();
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
          <div className="twp-ph-body">
            <TodayList api={api} layout="pc" />
            {view.empty && <Quick api={api} />}
            <CareLine api={api} layout="pc" />
          </div>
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
              <span>{cell.dayName}<span className="twp-dots">
                {cell.run && <i data-tone={cell.run.item.tone} />}
                {cell.gyms.length > 0 && <i data-tone="strength" />}
                {cell.empty && <i className="twp-nodot" />}
              </span></span>
            </button>
          ))}
        </div>
      </section>
      <div className="twp-foot">{api.canUndo ? <UndoBar api={api} /> : <span>{synced ? "폰과 이어짐" : "이 PC에만 저장"}</span>}</div>
    </aside>
  );
}
