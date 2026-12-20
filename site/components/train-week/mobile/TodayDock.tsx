"use client";
// 아래 탭 바로 위에 늘 붙어 있는 오늘 띠: 모두 몇 분 · 이름 · [시작]. 끌던 것을 놓으면 오늘 할 것이 돼요.
import { IconCheck, IconChevronRight } from "@/components/icons";
import { A } from "@/components/ui/A";
import type { TrainWeekApi } from "@/lib/train-week/types";
import { useDragState } from "../drag";
import { UndoBar } from "../parts";
import { swapText, todayBrief } from "./model";
import { PlusIcon } from "./WeekList";

export function TodayDock({ api, undo, onOpen, onPick }: { api: TrainWeekApi; /** 방금 바꾼 것을 되돌릴 수 있음 */ undo: boolean; onOpen: () => void; onPick: (date: string) => void }) {
  const { active, over } = useDragState();
  const view = api.todayView;
  const brief = todayBrief(view);
  const here = active?.from === "program-today" || (typeof active?.from === "object" && active.from.date === api.today);
  const target = !!active && !here;
  return (
    <div className="twm-dock" data-tw-drop="phone" data-target={target || undefined} data-over={(target && over === "phone") || undefined} data-undo={(undo && !target) || undefined}>
      {target ? (
        <p className="twm-dock-drop"><b>오늘에 놓기</b>{active.kind === "run" && view.run && view.run.key !== active.item.key && <span>{swapText(view.run.name)}</span>}</p>
      ) : (
        <>
          <button type="button" className="twm-dock-main" onClick={onOpen} aria-label={view.empty ? "오늘 열기" : `오늘 ${view.totalMin}분 ${brief.name} 열기`}>
            <span className="twm-dock-sum"><b>오늘</b>{!view.empty && <span className="twm-min" key={view.totalMin}><span className="num">{view.totalMin}</span>분</span>}</span>
            <i className="twm-dock-bar" aria-hidden="true" />
            {view.empty ? <span className="twm-dock-name"><b>훈련 담기</b></span> : (
              <>
                <i className="twm-dot" style={{ background: `var(--t-${brief.tone})` }} aria-hidden="true" />
                <span className="twm-dock-name">
                  <b>{brief.name}</b>
                  {(brief.gyms || brief.care) && <span>{brief.gyms && <em>{brief.gyms}</em>}{brief.care && <small>{brief.care}</small>}</span>}
                </span>
              </>
            )}
            <IconChevronRight size={18} className="twm-dock-go" />
          </button>
          {undo && <UndoBar api={api} />}
          {view.empty
            ? <button type="button" className="twm-start twm-start--add" onClick={() => onPick(api.today)} aria-label="오늘 훈련 담기"><PlusIcon size={24} /></button>
            : view.done
              ? <span className="twm-start twm-start--done"><IconCheck size={22} strokeWidth={2.6} /><span>완료</span></span>
              : <A className="twm-start" href={view.startHref} aria-label={`시작 ${view.totalMin}분`}>시작</A>}
        </>
      )}
    </div>
  );
}
