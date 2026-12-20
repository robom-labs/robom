"use client";
// 오늘 화면(모바일): 내 훈련표 · 프로그램 고르기, 트랙과 담긴 것, 준비 · 마무리 한 줄, [시작].
import { useAccountSynced } from "@/components/account/use-server-save";
import { IconCheck, IconChevronDown } from "@/components/icons";
import type { TrainWeekApi } from "@/lib/train-week/types";
import { CareLine, SideTabs, StartButton, TodayList, UndoBar } from "../parts";
import { careText, dayLong } from "./model";
import { PlusIcon } from "./WeekList";

export function TodayScreen({ api, onClose, onPick }: { api: TrainWeekApi; onClose: () => void; onPick: (date: string) => void }) {
  const view = api.todayView;
  const care = careText(view);
  const synced = useAccountSynced();
  return (
    <section className="twm-today" aria-label="오늘">
      <div className="twm-today-bar">
        <button type="button" className="twm-back twm-back--icon" data-twm-first="" onClick={onClose} aria-label="닫기"><IconChevronDown size={24} /></button>
        {api.canUndo ? <UndoBar api={api} /> : <span className="twm-saved">{synced ? "PC와 이어짐" : "이 폰에만 저장"}</span>}
      </div>
      <header className="twm-today-head">
        <div>
          <p>{dayLong(view.date)}</p>
          <h2>오늘{view.done && <span className="twm-state" data-state="done"><IconCheck size={14} strokeWidth={2.6} />완료</span>}</h2>
        </div>
        {!view.empty && (
          <div className="twm-today-sum">
            <span className="twm-min"><span className="num">{view.totalMin}</span>분</span>
            {care && <span className="twm-today-split">본 운동 {view.mainMin} · {care}</span>}
          </div>
        )}
      </header>
      <SideTabs api={api} layout="mobile" />
      {/* 시안대로: 달리기가 한가운데(큰 트랙 → 이름 → 세기 · 거리 · 페이스), 담긴 줄은 그 아래 작게. 근력만 있으면 동작 줄 */}
      <TodayList api={api} layout="mobile" />
      <button type="button" className="twm-more" onClick={() => onPick(api.today)}><PlusIcon size={18} />{view.empty ? "다른 훈련 고르기" : "더 담기"}</button>
      <CareLine api={api} layout="mobile" />
      {!view.empty && <div className="twm-today-go"><StartButton api={api} layout="mobile" /></div>}
    </section>
  );
}
