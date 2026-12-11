"use client";
// 루틴 쪽(/dict/routines/, ⑱-17 · 판 Move ③ · ⑤): 묶음 칩(준비 · 드릴 · 근력 · 마무리 · 내 루틴) → 루틴 목록 → 고치기.
// 폰 = 한 칸(열면 목록 대신 고치기, 뒤로 = 목록) · 태블릿 = 목록 + 고치기 · PC = 목록 + 고치기 + [동작 더하기] 옆 칸.
// 고친 것은 기기에만(lib/moves/mine): 원본과 다르면 내 루틴, 같아지거나 [원래대로]면 지움. 주소 ?r=<루틴 id>.
import "./moves.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconCheck, IconChevronLeft } from "@/components/icons";
import { Button, EmptyState, ToggleChip } from "@/components/ui/ds";
import { useBackClose } from "@/lib/back-close";
import type { MoveRef, Routine } from "@/lib/blocks/types";
import { moveOf, ROUTINE_GROUP_NAME, ROUTINE_GROUPS, ROUTINE_LIST, routineHref, routineMinutes } from "@/lib/moves";
import { baseIdOf, isMineId, makeMine, mineIdOf, parseMine, pickRoutine, removeMine, sameMoves, upsertMine, writeMine } from "@/lib/moves/mine";
import { RoutineEditor } from "./RoutineEditor";
import { patchSearch, useMineText, useSearch } from "./url";

type Tab = Routine["group"] | "mine";
const WIDE = 1100; // 이 폭(본문)부터 [동작 더하기]를 옆 칸으로
const TWO = 600; // 이 폭부터 목록 + 고치기 2칸

function RoutineCard({ routine, edited, current, onOpen }: { routine: Routine; edited: boolean; current: boolean; onOpen: (id: string) => void }) {
  const first = routine.moves.slice(0, 3).map((ref) => moveOf(ref.moveId)?.name).filter(Boolean);
  return (
    <a
      className="rt-card"
      href={routineHref(routine.id)}
      aria-current={current ? "true" : undefined}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        onOpen(routine.id);
      }}
    >
      <span className="rt-card-top">
        <span className="rt-card-name">{routine.name}</span>
        <span className="rt-card-min">{routine.mine ? routineMinutes(routine.moves) : routine.min}분</span>
      </span>
      <span className="rt-card-sub">
        <span className="mv-tag">동작 {routine.moves.length}</span>
        {edited && <span className="mv-tag mv-tag--main">고침</span>}
        {routine.mine && <span className="mv-tag">{ROUTINE_GROUP_NAME[routine.group]}</span>}
      </span>
      <span className="rt-card-moves">{first.join(" · ")}</span>
    </a>
  );
}

export function RoutineScreen() {
  const search = useSearch();
  const mineText = useMineText();
  const mine = useMemo(() => parseMine(mineText), [mineText]);
  const [tabState, setTab] = useState<Tab | null>(null);
  const [width, setWidth] = useState(0);
  const [saved, setSaved] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 연 루틴 = 주소 ?r=(원본 id 또는 my-원본 id). 묶음 칩은 처음엔 연 루틴의 묶음.
  const param = new URLSearchParams(search).get("r");
  const fromUrl = param ? pickRoutine(param, mine) : null;
  const openId = fromUrl ? fromUrl.base.id : null;
  const tab: Tab = tabState ?? (fromUrl ? (isMineId(param ?? "") ? "mine" : fromUrl.base.group) : "warmup");
  const two = width >= TWO;
  const list = tab === "mine" ? mine : ROUTINE_LIST.filter((routine) => routine.group === tab);
  // 2칸 폭에서는 늘 하나를 열어 둬요(처음은 묶음 첫 루틴).
  const shownId = openId ?? (two ? (list[0] ? baseIdOf(list[0].id) : null) : null);
  const current = shownId ? pickRoutine(shownId, mine) : null;
  const editedIds = useMemo(() => new Set(mine.map((routine) => baseIdOf(routine.id))), [mine]);

  const open = (id: string) => { patchSearch({ r: baseIdOf(id) }); setSaved(false); if (!two) window.scrollTo?.({ top: 0 }); };
  const close = useCallback(() => patchSearch({ r: null }), []);
  // 폰(한 칸)에서 연 고치기는 뒤로 = 목록으로(쪽을 떠나지 않음).
  useBackClose(width > 0 && !two && !!openId, close);

  const change = (moves: MoveRef[]) => {
    if (!current) return;
    writeMine(sameMoves(moves, current.base.moves) ? removeMine(mine, current.base.id) : upsertMine(mine, makeMine(current.base, moves)));
    setSaved(true);
  };
  const reset = () => {
    if (!current) return;
    writeMine(removeMine(mine, current.base.id));
    setSaved(false);
  };

  const tabs: { id: Tab; label: string; n: number }[] = [
    ...ROUTINE_GROUPS.map((group) => ({ id: group as Tab, label: ROUTINE_GROUP_NAME[group], n: ROUTINE_LIST.filter((routine) => routine.group === group).length })),
    { id: "mine", label: "내 루틴", n: mine.length },
  ];
  const isMine = !!current && current.routine.id === mineIdOf(current.base.id);

  return (
    <div className="rt-wrap" ref={wrap} data-ready={width > 0 || undefined}>
      <div className="rt-page" data-open={openId ? "" : undefined}>
        <div className="rt-pick">
          <div className="rt-tabs" role="group" aria-label="루틴 묶음">
            {tabs.map((item) => (
              <ToggleChip key={item.id} pressed={tab === item.id} onChange={() => { setTab(item.id); if (two) close(); }}>
                {item.label} <span className="mv-n">{item.n}</span>
              </ToggleChip>
            ))}
          </div>
          {list.length ? (
            <ul className="rt-cards" aria-label={`${tabs.find((item) => item.id === tab)?.label} 루틴`}>
              {list.map((routine) => (
                <li key={routine.id}>
                  <RoutineCard routine={routine} edited={!routine.mine && editedIds.has(routine.id)} current={!!current && baseIdOf(routine.id) === current.base.id} onOpen={open} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="고친 루틴이 아직 없어요" text="루틴을 열어 고치면 여기에 모여요." headingLevel={3} action={<Button variant="secondary" onClick={() => setTab("warmup")}>준비 운동 보기</Button>} />
          )}
        </div>
        <div className="rt-edit">
          {current && (
            <>
              {!two && (
                <Button variant="text" size="sm" icon={<IconChevronLeft size={20} />} className="rt-back" onClick={close}>루틴 목록</Button>
              )}
              <RoutineEditor
                key={current.base.id}
                routine={current.routine}
                original={current.base.moves}
                onChange={change}
                onReset={reset}
                picker={width >= WIDE ? "side" : "sheet"}
                status={isMine ? (
                  <span className="mv-tag mv-tag--main rt-saved" data-saved={saved ? "" : undefined}>
                    {saved && <IconCheck size={16} />}내 루틴
                  </span>
                ) : null}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
