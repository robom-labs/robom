"use client";
// 사전 "동작" 칸(⑱-17 · 판 Move ④ · ⑱-15): 묶음 칩 5 · 거르기(근육 · 목적 · 도구) · 카드 목록 · 자세히.
// 폰 = 한 칸(카드를 누르면 동작 쪽 /dict/moves/<id>/) · 태블릿 = 목록 + 자세히 · PC = 거르기 · 목록 · 자세히(칸 나눔은 CSS 컨테이너 폭).
// mode="pick": 루틴 고치기의 [동작 더하기] 시트 · 옆 칸 — 카드마다 ＋(drag 면 카드째 끌어 루틴 줄에 넣기도).
import { useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { useDragSource } from "@/components/drag";
import { IconClose, IconFilter, IconSearch } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button, EmptyState, ToggleChip } from "@/components/ui/ds";
import type { Move, MoveGear, MoveGroup, MovePurpose } from "@/lib/blocks/types";
import {
  filterCount, filterMoves, GEAR_NAME, GEARS, GROUP_SHORT, MOVE_GROUP_NAME, MOVE_GROUPS, MOVE_MUSCLES, MOVES, movePath, muscleName, PURPOSE_NAME, PURPOSES, type MoveFilter,
} from "@/lib/moves";
import { MoveCardBody, MoveDetail, PlusIcon } from "./MoveParts";
import { patchSearch, useHydrated, useSearch } from "./url";
import "./moves.css";

type Props = {
  mode?: "browse" | "pick";
  moves?: readonly Move[];
  /** pick: ＋ 를 누르면. */
  onPick?: (move: Move) => void;
  /** pick: 카드를 끌어 같은 DragBoard 의 목록에 넣기(DragBoard 안에서만). makeItem 이 끌 아이템을 만들어요. */
  drag?: { source: string; makeItem: (move: Move) => { id: string } };
  /** pick: 처음 고른 묶음(루틴 묶음에 맞춰). */
  initialGroup?: MoveGroup | null;
};

const isGroup = (v: string | null): v is MoveGroup => !!v && (MOVE_GROUPS as readonly string[]).includes(v);
const isPurpose = (v: string | null): v is MovePurpose => !!v && (PURPOSES as readonly string[]).includes(v);
const isGear = (v: string | null): v is MoveGear => !!v && (GEARS as readonly string[]).includes(v);

function PickCard({ move, onPick }: { move: Move; onPick?: (move: Move) => void }) {
  return (
    <div className="mv-card mv-card--pick">
      <MoveCardBody move={move} />
      <button type="button" className="mv-add" aria-label={`${move.name} 넣기`} onClick={() => onPick?.(move)}><PlusIcon /></button>
    </div>
  );
}
function DragPickCard({ move, onPick, drag }: { move: Move; onPick?: (move: Move) => void; drag: NonNullable<Props["drag"]> }) {
  const src = useDragSource(drag.source, () => drag.makeItem(move));
  return (
    <div className="mv-card mv-card--pick" {...src}>
      <MoveCardBody move={move} />
      <button type="button" className="mv-add" aria-label={`${move.name} 넣기`} onClick={() => onPick?.(move)}><PlusIcon /></button>
    </div>
  );
}

export function MoveBrowser({ mode = "browse", moves = MOVES, onPick, drag, initialGroup = null }: Props) {
  const pick = mode === "pick";
  const search = useSearch();
  const hydrated = useHydrated();
  const [local, setLocal] = useState<MoveFilter>({ group: initialGroup });
  const [q, setQ] = useState("");
  const [openState, setOpen] = useState<boolean | null>(null);
  const paneRef = useRef<HTMLElement>(null);
  const filtersId = useId();
  const listId = useId();

  // 동작 칸: 주소(?g 묶음 · ?mu 근육 · ?p 목적 · ?e 도구 · ?id 고른 동작)가 참값. 고르기 시트: 이 부품 안 값.
  const fromUrl = useMemo(() => {
    const params = new URLSearchParams(search);
    const mu = params.get("mu");
    const id = params.get("id");
    return {
      filter: {
        group: isGroup(params.get("g")) ? (params.get("g") as MoveGroup) : null,
        muscle: mu && (MOVE_MUSCLES as readonly string[]).includes(mu) ? mu : null,
        purpose: isPurpose(params.get("p")) ? (params.get("p") as MovePurpose) : null,
        gear: isGear(params.get("e")) ? (params.get("e") as MoveGear) : null,
      } satisfies MoveFilter,
      id: id && moves.some((move) => move.id === id) ? id : null,
    };
  }, [search, moves]);
  const base = pick ? local : fromUrl.filter;
  const filter = useMemo<MoveFilter>(() => ({ ...base, q }), [base, q]);
  const picked = pick ? null : fromUrl.id;

  const shown = useMemo(() => filterMoves(moves, filter), [moves, filter]);
  const counts = Object.fromEntries(MOVE_GROUPS.map((group) => [group, filterMoves(moves, { ...filter, group }).length])) as Record<MoveGroup, number>;
  const all = filterMoves(moves, { ...filter, group: null }).length;
  const n = filterCount(filter);
  const open = openState ?? n > 0;
  const selected = shown.find((move) => move.id === picked) ?? shown[0] ?? null;

  const update = (patch: Partial<Omit<MoveFilter, "q">>) => {
    if (pick) { setLocal((now) => ({ ...now, ...patch })); return; }
    const keys = { group: "g", muscle: "mu", purpose: "p", gear: "e" } as const;
    patchSearch(Object.fromEntries(Object.entries(patch).map(([key, value]) => [keys[key as keyof typeof keys], value ?? null])));
  };
  const clearFilters = () => update({ muscle: null, purpose: null, gear: null });
  const clearAll = () => { update({ group: null, muscle: null, purpose: null, gear: null }); setQ(""); };

  // 옆 칸(자세히)이 보이는 폭이면 쪽을 옮기지 않고 옆에 보여요. 폰은 동작 쪽으로.
  const choose = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const pane = paneRef.current;
    if (!pane || getComputedStyle(pane).display === "none") return;
    event.preventDefault();
    patchSearch({ id });
    pane.scrollTo?.({ top: 0 });
    if (pane.getBoundingClientRect().top < 0) pane.scrollIntoView({ block: "start" });
  };

  const chips = (
    <div className="mv-groups" role="group" aria-label="묶음">
      <ToggleChip pressed={!filter.group} onChange={() => update({ group: null })}>전체 <span className="mv-n">{all}</span></ToggleChip>
      {MOVE_GROUPS.map((group) => (
        <ToggleChip key={group} pressed={filter.group === group} onChange={(on) => update({ group: on ? group : null })}>
          {pick ? GROUP_SHORT[group] : MOVE_GROUP_NAME[group]} <span className="mv-n">{counts[group]}</span>
        </ToggleChip>
      ))}
    </div>
  );

  const filters = (
    <div className="mv-filters" id={filtersId} data-open={open || undefined}>
      <fieldset className="mv-fset">
        <legend className="mv-legend">근육</legend>
        <div className="mv-chips">
          {MOVE_MUSCLES.map((key) => <ToggleChip key={key} pressed={filter.muscle === key} onChange={(on) => update({ muscle: on ? key : null })}>{muscleName(key)}</ToggleChip>)}
        </div>
      </fieldset>
      <fieldset className="mv-fset">
        <legend className="mv-legend">목적</legend>
        <div className="mv-chips">
          {PURPOSES.map((key) => <ToggleChip key={key} pressed={filter.purpose === key} onChange={(on) => update({ purpose: on ? key : null })}>{PURPOSE_NAME[key]}</ToggleChip>)}
        </div>
      </fieldset>
      <fieldset className="mv-fset">
        <legend className="mv-legend">도구</legend>
        <div className="mv-chips">
          {GEARS.map((key) => <ToggleChip key={key} pressed={filter.gear === key} onChange={(on) => update({ gear: on ? key : null })}>{GEAR_NAME[key]}</ToggleChip>)}
        </div>
      </fieldset>
      {n > 0 && <Button variant="text" size="sm" icon={<IconClose size={18} />} onClick={clearFilters}>거르기 지우기</Button>}
    </div>
  );

  const list = shown.length ? (
    <ul className="mv-list" id={listId} aria-label={`동작 ${shown.length}개`}>
      {shown.map((move) => (
        <li key={move.id}>
          {pick
            ? (drag ? <DragPickCard move={move} onPick={onPick} drag={drag} /> : <PickCard move={move} onPick={onPick} />)
            : (
              <A className="mv-card" href={movePath(move.id)} aria-current={selected?.id === move.id ? "true" : undefined} onClick={(event) => choose(event, move.id)}>
                <MoveCardBody move={move} />
              </A>
            )}
        </li>
      ))}
    </ul>
  ) : (
    <EmptyState
      icon={<IconSearch size={28} />}
      title="맞는 동작이 없어요"
      text="거르기를 하나 풀어 보세요."
      headingLevel={3}
      action={<Button variant="secondary" onClick={clearAll}>모두 보기</Button>}
    />
  );

  return (
    <div className={pick ? "mv-wrap mv-wrap--pick" : "mv-wrap"} data-ready={hydrated || undefined}>
      <div className="mv">
        <div className="mv-top">
          <label className="mv-search">
            <span className="sr-only">동작 찾기</span>
            <IconSearch size={20} className="mv-search-ic" />
            <input
              type="search"
              className="mv-search-input"
              placeholder="동작 · 근육 찾기"
              autoComplete="off"
              enterKeyHint="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
            />
          </label>
          {chips}
          <button type="button" className="mv-filter-btn" aria-expanded={open} aria-controls={filtersId} onClick={() => setOpen((v) => !v)}>
            <IconFilter size={20} />
            <span>거르기</span>
            {n > 0 && <span className="mv-badge">{n}</span>}
          </button>
        </div>
        <aside className="mv-side" aria-label="거르기">{filters}</aside>
        <section className="mv-main" aria-label="동작 목록">{list}</section>
        {!pick && (
          <aside className="mv-pane" ref={paneRef} aria-label="동작 자세히">
            {selected && (
              <MoveDetail
                move={selected}
                level={3}
                title
                footer={<p className="mv-pane-more"><Button href={movePath(selected.id)} variant="secondary" size="sm" aria-label={`${selected.name} 크게 보기`}>크게 보기</Button></p>}
              />
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
