"use client";
// 오른쪽에 늘 서 있는 폰(오늘)과 이번 주 일곱 칸. 끌어 놓는 곳이 둘: 폰 = 오늘, 칸 = 그날.
import { TrackArt } from "@/components/train/TrackArt";
import type { Payload, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState } from "../drag";
import { CareLine, SideTabs, StartButton, TodayList, UndoBar } from "../parts";
import { Ic } from "./icons";
import { dayLabel } from "./payload";

/** "이지런과" · "지속주와" — 끝 글자의 받침(숫자는 읽는 소리)으로. */
const withWa = (name: string) => {
  const last = name.at(-1) ?? "";
  const code = last.charCodeAt(0) - 0xac00;
  const closed = code >= 0 && code < 11172 ? code % 28 > 0 : "013678".includes(last);
  return `${name}${closed ? "과" : "와"}`;
};
/** 폰에서 꺼낸 것을 다시 폰에 놓는 것은 바뀌는 일이 없어 밝히지 않아요. */
const fromPhone = (payload: Payload, today: string) => payload.from === "program-today" || (typeof payload.from === "object" && payload.from.date === today);

export function PcPhone({ api, onDay }: { api: TrainWeekApi; onDay: (date: string) => void }) {
  const { active, over } = useDragState();
  const view = api.todayView;
  const drop = active && !fromPhone(active, api.today) ? active : null;
  const { care } = view;
  const parts = care.show && care.on ? [`본 운동 ${view.mainMin}`, care.warm && `준비 ${care.warm}`, care.cool && `마무리 ${care.cool}`].filter(Boolean).join(" · ") : "";
  return (
    <aside className="twp-phone-col" aria-label="내 폰 미리보기">
      <div className="twp-phone-cap"><Ic name="phone" size={18} />내 폰 미리보기</div>
      <div className="twp-phone" data-tw-drop="phone" data-hot={!!drop || undefined} data-over={(drop && over === "phone") || undefined}>
        <div className="twp-scr">
          <header className="twp-ph-head">
            <div><span>{view.label}요일</span><h2>오늘</h2></div>
            {!view.empty && <span className="twp-num"><b>{view.totalMin}</b>분</span>}
            {parts && <small>{parts}</small>}
          </header>
          <SideTabs api={api} layout="pc" />
          <div className="twp-ph-mid">{drop ? <DropHere payload={drop} now={view.run?.name ?? ""} /> : <Today api={api} />}</div>
          {!view.empty && (
            <>
              <TodayList api={api} layout="pc" />
              <CareLine api={api} layout="pc" />
              <StartButton api={api} layout="pc" />
            </>
          )}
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

function Today({ api }: { api: TrainWeekApi }) {
  const { run, gyms, suggest, empty } = api.todayView;
  if (run) {
    return (
      <div className="twp-ph-run">
        <div className="twp-art" key={run.key}><TrackArt steps={run.steps} mode="big" w={290} /></div>
        <b>{run.name}</b>
        <small>{[run.tagName, run.effort, run.pace].filter(Boolean).join(" · ")}</small>
      </div>
    );
  }
  if (!empty) {
    const sets = gyms.reduce((sum, gym) => sum + (gym.item?.sets ?? 0), 0);
    return (
      <div className="twp-ph-run">
        <span className="twp-ph-gym"><Ic name="dumb" size={44} /></span>
        <b>{gyms.map((gym) => gym.name).join(" · ")}</b>
        <small>{api.todayView.mainMin}분{sets > 0 && ` · ${sets}세트`}</small>
      </div>
    );
  }
  return (
    <div className="twp-ph-empty">
      <DashTrack />
      <b>훈련 담기</b>
      {suggest && (
        <div className="twp-sug" data-tone={suggest.tone}>
          <div className="twp-art"><TrackArt steps={suggest.steps} mode="big" w={230} noPins /></div>
          <b>{suggest.name}</b>
          <small>{[suggest.effort, suggest.pace].filter(Boolean).join(" · ")}</small>
          <button type="button" className="twp-btn twp-btn--go" onClick={() => api.put({ kind: "run", item: suggest }, api.today)}><Ic name="plus" size={18} w={2.6} />담기</button>
        </div>
      )}
    </div>
  );
}

function DropHere({ payload, now }: { payload: Payload; now: string }) {
  const swap = payload.kind === "run" && now && now !== payload.item.name ? `${withWa(now)} 바꿈` : "";
  return (
    <div className="twp-ph-drop">
      <DashTrack />
      <b>놓기</b>
      {swap && <small>{swap}</small>}
    </div>
  );
}

function DashTrack() {
  return (
    <svg className="twp-dash" viewBox="0 0 252 120" aria-hidden="true">
      <rect x="6" y="6" width="240" height="108" rx="54" strokeWidth="3" strokeDasharray="9 8" />
      <rect x="30" y="30" width="192" height="60" rx="30" strokeWidth="2" strokeDasharray="6 7" opacity=".6" />
    </svg>
  );
}
