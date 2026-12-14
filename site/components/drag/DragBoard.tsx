"use client";
// 끌어 놓기 판(⑱-16 · 18 · 19): 한 판 안의 여러 DragList · 놓는 곳(useDropZone) · 서랍(useDragSource)이 같이 돌아요.
// 자료는 부르는 쪽이 들고(lists), 바뀌면 onChange(next, { change, undo }) 로 받아요. 판단은 lib/drag(순수)가 하고 여기는 DOM 만.
import "./drag.css";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  applyMenu, autoScroll, canDrop, CHANGE_SHORT, describeChange, describeRefusal, edgeScroll, gestureStep, GESTURE_IDLE, insertItem, itemAt, KEY_IDLE, keyOf, keyStep,
  LONG_PRESS_MS, menuEntries, moveItem, previewLists, reboxZones, removeItem, sameTarget, targetAt, undoChange, UNDO_MS,
  type Change, type CopyOptions, type DragFrom, type DragItem, type Gesture, type KeyState, type Labels, type ListRule, type Lists, type Measured,
  type MenuAction, type PointerKind, type Pos, type Result, type RuleOf, type Span, type Target,
} from "@/lib/drag";

export type DropInfo<T extends DragItem = DragItem> = { item: T; from: string; copy: boolean };
export type ChangeInfo<T extends DragItem = DragItem> = { change: Change<T>; undo: boolean };

export type DragBoardProps<T extends DragItem> = {
  lists: Lists<T>;
  onChange: (next: Lists<T>, info: ChangeInfo<T>) => void;
  /** 목록마다 규칙(DragList 의 accepts · max 가 먼저). 화면에 안 그린 목록(⋯ "다른 날로")에도 써요. */
  rule?: RuleOf<T>;
  /** ←→ · "다른 날로" 목록 순서(기본: lists 의 키 순서). */
  order?: readonly string[];
  itemLabel?: (item: T) => string;
  listLabel?: (id: string) => string;
  /** 복사(Alt · ⋯ 복사 · 서랍에서 겹치는 id) 때 새 id · 복사본. */
  newId?: CopyOptions<T>["newId"];
  clone?: CopyOptions<T>["clone"];
  undoMs?: number;
  className?: string;
  children: ReactNode;
};

type ListReg = { list: string; el: HTMLElement; axis: "x" | "y"; swipe: boolean; rule: () => ListRule<DragItem> | undefined };
type ZoneReg = { el: HTMLElement; accepts?: (item: DragItem, from: string) => boolean; onDrop?: (info: DropInfo) => Pos | null | void };
/** 목록마다 끄는 동안 쓰는 잰 값(목록 기준 px). */
export type ListGeo = { spans: Span[]; gap: number; pad: number; inset: number; axis: "x" | "y" };

export type Session = {
  id: string;
  item: DragItem;
  from: DragFrom;
  copy: boolean;
  target: Target;
  /** 받을 수 있는 자료 목록 · 놓는 곳(테두리 밝힘). */
  ok: ReadonlySet<string>;
  w: number;
  h: number;
  geo: Readonly<Record<string, ListGeo>>;
};

type Source = { kind: "row"; inst: string; pos: Pos; id: string } | { kind: "source"; source: string; item: DragItem };

export type BoardApi = {
  lists: Lists;
  /** 키보드로 든 동안의 미리보기(아니면 lists). */
  view: Lists;
  session: Session | null;
  key: KeyState;
  helpId: string;
  registerList: (inst: string, reg: ListReg) => () => void;
  registerZone: (id: string, reg: ZoneReg) => () => void;
  registerHandle: (inst: string, id: string, el: HTMLElement | null) => void;
  press: (e: React.PointerEvent, src: Source, el: HTMLElement, opts: { onHandle: boolean; canSwipe: boolean }) => void;
  handleKey: (e: React.KeyboardEvent, inst: string, id: string, axis: "x" | "y") => void;
  handleBlur: (id: string) => void;
  remove: (pos: Pos) => void;
  menu: (pos: Pos, action: MenuAction) => void;
  entries: (pos: Pos) => ReturnType<typeof menuEntries>;
  undo: () => void;
};

const BoardContext = createContext<BoardApi | null>(null);

export function useDragBoard(): BoardApi {
  const board = useContext(BoardContext);
  if (!board) throw new Error("DragList · useDropZone · useDragSource 는 <DragBoard> 안에서 써요");
  return board;
}

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const px = (value: string) => { const n = parseFloat(value); return Number.isFinite(n) ? n : 0; };

function measureList(reg: ListReg): { box: Measured["box"]; geo: ListGeo } {
  const { el, axis } = reg;
  const rect = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const y = axis === "y";
  const spans: Span[] = [];
  for (const child of Array.from(el.children)) {
    if (!(child instanceof HTMLElement) || !child.hasAttribute("data-drag-row")) continue;
    const r = child.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue; // 접어 둔 줄(display: none, 예: 칸 안 3개 넘는 블록)은 놓일 자리에서 빼요 — 보이는 줄 뒤에만 있어요.
    spans.push(y ? { start: r.top - rect.top, size: r.height } : { start: r.left - rect.left, size: r.width });
  }
  const inset = y ? el.clientTop : el.clientLeft;
  return {
    box: { left: rect.left + window.scrollX, top: rect.top + window.scrollY, width: rect.width, height: rect.height },
    geo: { spans, gap: px(y ? style.rowGap : style.columnGap), pad: inset + px(y ? style.paddingTop : style.paddingLeft), inset, axis },
  };
}

export function DragBoard<T extends DragItem>(props: DragBoardProps<T>) {
  const { lists, className, children } = props;
  const helpId = useId();
  const [session, setSession] = useState<Session | null>(null);
  const [key, setKey] = useState<KeyState>(KEY_IDLE);
  const [undoSlot, setUndoSlot] = useState<{ change: Change<DragItem>; at: number } | null>(null);
  const [said, setSaid] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  const listsReg = useRef(new Map<string, ListReg>());
  const zonesReg = useRef(new Map<string, ZoneReg>());
  const handles = useRef(new Map<string, HTMLElement>());
  const keyRef = useRef<KeyState>(KEY_IDLE);
  const keyInst = useRef("");
  const focusAfter = useRef<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const undoRef = useRef(undoSlot);
  const flip = useRef(false);
  const drag = useRef<{
    g: Gesture; pointerId: number; src: Source; el: HTMLElement; touch: boolean;
    x0: number; y0: number; x: number; y: number; alt: boolean;
    ghost: HTMLElement | null; zones: Measured[]; scrollers: HTMLElement[]; timer: number; frame: number; cleanup: () => void;
  } | null>(null);

  useLayoutEffect(() => { propsRef.current = props; });
  useLayoutEffect(() => { undoRef.current = undoSlot; }, [undoSlot]);

  const say = useCallback((text: string) => {
    flip.current = !flip.current;
    setSaid(flip.current ? text : `${text} `); // 같은 글도 다시 읽게
  }, []);

  const ruleOf = useCallback<RuleOf<DragItem>>((list) => {
    for (const reg of listsReg.current.values()) if (reg.list === list) { const r = reg.rule(); if (r) return r; }
    return (propsRef.current.rule as RuleOf<DragItem> | undefined)?.(list);
  }, []);

  const labels = useCallback((): Labels<DragItem> => {
    const p = propsRef.current;
    return { item: p.itemLabel as Labels<DragItem>["item"], list: p.listLabel, multi: Object.keys(p.lists).length > 1 };
  }, []);

  const copyOpts = useCallback((): CopyOptions<DragItem> => {
    const p = propsRef.current;
    return { newId: p.newId as CopyOptions<DragItem>["newId"], clone: p.clone as CopyOptions<DragItem>["clone"] };
  }, []);

  const commit = useCallback((result: Result<DragItem>, focusId?: string | null) => {
    const p = propsRef.current;
    if (!result.ok) {
      if (result.reason !== "same") say(describeRefusal(result.reason, result.list, labels() as Labels<never>));
      return false;
    }
    focusAfter.current = focusId === undefined ? null : focusId;
    p.onChange(result.lists as Lists<T>, { change: result.change as Change<T>, undo: false });
    setUndoSlot({ change: result.change, at: Date.now() });
    say(describeChange(result.change, labels()));
    return true;
  }, [labels, say]);

  // ── 되돌리기(바로 전 한 번, 5초) ──
  const undo = useCallback(() => {
    const slot = undoRef.current;
    if (!slot) return;
    const p = propsRef.current;
    const back = undoChange(p.lists as Lists<DragItem>, slot.change);
    setUndoSlot(null);
    if (!back.ok) { say("되돌릴 수 없어요"); return; }
    p.onChange(back.lists as Lists<T>, { change: slot.change as Change<T>, undo: true });
    say("되돌렸어요");
  }, [say]);

  useEffect(() => {
    if (!undoSlot) return;
    const ms = propsRef.current.undoMs ?? UNDO_MS;
    const timer = window.setTimeout(() => setUndoSlot((slot) => (slot === undoSlot ? null : slot)), Math.max(0, undoSlot.at + ms - Date.now()));
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== "z") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      undo();
    };
    window.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(timer); window.removeEventListener("keydown", onKey); };
  }, [undoSlot, undo]);

  // ── 등록 ──
  const registerList = useCallback((inst: string, reg: ListReg) => {
    listsReg.current.set(inst, reg);
    return () => { if (listsReg.current.get(inst) === reg) listsReg.current.delete(inst); };
  }, []);
  const registerZone = useCallback((id: string, reg: ZoneReg) => {
    zonesReg.current.set(id, reg);
    return () => { if (zonesReg.current.get(id) === reg) zonesReg.current.delete(id); };
  }, []);
  const registerHandle = useCallback((inst: string, id: string, el: HTMLElement | null) => {
    const k = `${inst}\u0000${id}`;
    if (el) handles.current.set(k, el); else handles.current.delete(k);
  }, []);

  const focusHandle = useCallback((id: string, list?: string) => {
    const found: [string, HTMLElement][] = [];
    for (const [k, el] of handles.current) {
      const [inst, itemId] = k.split("\u0000");
      if (itemId !== id || !el.isConnected) continue;
      if (list && listsReg.current.get(inst)?.list !== list) continue;
      found.push([inst, el]);
    }
    const pick = found.find(([inst]) => inst === keyInst.current) ?? found[0];
    if (!pick) return;
    keyInst.current = pick[0];
    if (document.activeElement !== pick[1]) pick[1].focus();
  }, []);

  // 키보드로 옮긴 뒤 · 메뉴로 옮긴 뒤: 같은 아이템 손잡이로 초점(다른 목록으로 갔으면 거기서)
  useLayoutEffect(() => {
    if (key.mode === "lifted") focusHandle(key.id, key.at.list);
  }, [key, focusHandle]);
  useLayoutEffect(() => {
    const id = focusAfter.current;
    if (!id) return;
    focusAfter.current = null;
    focusHandle(id);
  }, [lists, focusHandle]);

  // ── 포인터 끌기 ──
  const finish = useCallback((how: "drop" | "cancel") => {
    const d = drag.current;
    const s = sessionRef.current;
    if (!d) return;
    d.cleanup();
    drag.current = null;
    sessionRef.current = null;
    setSession(null);
    if (!s) return;
    // 끈 뒤 손 뗀 자리의 click 한 번은 먹어요(서랍 카드의 "눌러서 넣기"가 같이 돌지 않게).
    const eat = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener("click", eat, { capture: true, once: true });
    window.setTimeout(() => window.removeEventListener("click", eat, { capture: true }), 0);
    if (how === "cancel") { say("그만뒀어요. 제자리예요"); return; }
    const t = s.target;
    if (!t) { say("놓을 곳이 아니에요. 제자리예요"); return; }
    if (t.refusal) { say(describeRefusal(t.refusal, t.kind === "list" ? t.pos.list : undefined, labels() as Labels<never>)); return; }
    const lists = propsRef.current.lists as Lists<DragItem>;
    let to: Pos | null = null;
    if (t.kind === "list") to = t.pos;
    else {
      const zone = zonesReg.current.get(t.zone);
      const from = "pos" in s.from ? s.from.pos.list : s.from.source;
      to = zone?.onDrop?.({ item: s.item, from, copy: s.copy }) ?? null;
      if (!to) return;
      if (!Number.isFinite(to.index)) to = { list: to.list, index: lists[to.list]?.length ?? 0 };
    }
    const result = "pos" in s.from
      ? moveItem(lists, s.from.pos, to, ruleOf, { ...copyOpts(), copy: s.copy })
      : insertItem(lists, s.item, s.from.source, to, ruleOf, copyOpts());
    commit(result);
  }, [commit, copyOpts, labels, ruleOf, say]);

  const retarget = useCallback(() => {
    const d = drag.current;
    const s = sessionRef.current;
    if (!d || !s) return;
    const copy = d.alt && "pos" in s.from;
    const zoneOk = (zone: string, item: DragItem, from: string) => zonesReg.current.get(zone)?.accepts?.(item, from) ?? true;
    const target = targetAt(d.zones, d.x + window.scrollX, d.y + window.scrollY, { item: s.item, from: s.from, copy }, propsRef.current.lists as Lists<DragItem>, ruleOf, zoneOk);
    if (d.ghost) {
      d.ghost.style.transform = `translate3d(${d.x - d.x0}px, ${d.y - d.y0}px, 0)`;
      d.ghost.toggleAttribute("data-copy", copy);
      d.ghost.toggleAttribute("data-refused", !!target?.refusal);
    }
    if (copy === s.copy && sameTarget(target, s.target)) return;
    const next = { ...s, copy, target };
    sessionRef.current = next;
    setSession(next);
  }, [ruleOf]);

  // 안쪽 스크롤 상자가 움직이면 놓는 곳 상자를 다시 재요(#188 남은 것: 가로로 미는 주간 판에서 놓는 자리 어긋남).
  const rebox = useCallback(() => {
    const d = drag.current;
    if (!d) return;
    d.zones = reboxZones(d.zones, (zone) => {
      const el = zone.kind === "list" ? listsReg.current.get(zone.id)?.el : zonesReg.current.get(zone.id)?.el;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left + window.scrollX, top: r.top + window.scrollY, width: r.width, height: r.height };
    });
  }, []);

  // 한 프레임: 따라오는 줄 · 놓일 곳, 화면 끝 · 안쪽 상자 끝이면 저절로 스크롤하며 다음 프레임.
  const frame = useCallback(() => {
    const tick = () => {
      const d = drag.current;
      if (!d) return;
      d.frame = 0;
      let moved = false;
      for (const box of d.scrollers) {
        const r = box.getBoundingClientRect();
        if (d.y < r.top || d.y > r.bottom) continue;
        const dx = edgeScroll(d.x, r.left, r.width, box.scrollLeft, box.scrollWidth - box.clientWidth);
        if (dx) { box.scrollLeft += dx; moved = true; }
      }
      if (moved) rebox();
      retarget();
      const dy = autoScroll(d.y, window.innerHeight);
      if (dy) window.scrollBy(0, dy);
      if (dy || moved) d.frame = requestAnimationFrame(tick);
    };
    tick();
  }, [rebox, retarget]);

  const begin = useCallback(() => {
    const d = drag.current;
    if (!d) return;
    const lists = propsRef.current.lists as Lists<DragItem>;
    const src = d.src;
    const item = src.kind === "row" ? itemAt(lists, src.pos) : src.item;
    if (!item || (src.kind === "row" && item.id !== src.id)) { finish("cancel"); return; }
    const from: DragFrom = src.kind === "row" ? { pos: src.pos } : { source: src.source };
    const fromId = src.kind === "row" ? src.pos.list : src.source;
    // 잰 값: 끄기 시작할 때 한 번(움직이는 칸의 transform 이 섞이지 않게)
    const zones: Measured[] = [];
    const geo: Record<string, ListGeo> = {};
    const ok = new Set<string>();
    for (const [inst, reg] of listsReg.current) {
      const m = measureList(reg);
      zones.push({ id: inst, list: reg.list, kind: "list", box: m.box, axis: reg.axis, spans: m.geo.spans });
      geo[inst] = m.geo;
      if (canDrop(lists, ruleOf, item, fromId, reg.list, src.kind === "source") === null) ok.add(reg.list);
    }
    for (const [id, reg] of zonesReg.current) {
      const r = reg.el.getBoundingClientRect();
      zones.push({ id, kind: "zone", box: { left: r.left + window.scrollX, top: r.top + window.scrollY, width: r.width, height: r.height }, axis: "y", spans: [] });
      if (reg.accepts?.(item, fromId) ?? true) ok.add(id);
    }
    d.zones = zones;
    // 안쪽 가로 스크롤 상자: 목록 조상 가운데 data-drag-scroll 이 붙은 것.
    const scrollers = new Set<HTMLElement>();
    for (const reg of listsReg.current.values()) { const box = reg.el.closest<HTMLElement>("[data-drag-scroll]"); if (box) scrollers.add(box); }
    d.scrollers = [...scrollers];
    const rect = d.el.getBoundingClientRect();
    const ghost = d.el.cloneNode(true) as HTMLElement;
    ghost.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    ghost.removeAttribute("id");
    ghost.classList.add("drag-ghost");
    ghost.setAttribute("aria-hidden", "true");
    ghost.inert = true;
    Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    (rootRef.current ?? document.body).appendChild(ghost);
    d.ghost = ghost;
    const s: Session = { id: item.id, item, from, copy: false, target: null, ok, w: rect.width, h: rect.height, geo };
    sessionRef.current = s;
    setSession(s);
    retarget();
  }, [finish, retarget, ruleOf]);

  // ── 빼기 · 메뉴 ──
  const commitRemove = useCallback((pos: Pos, id?: string) => {
    const lists = propsRef.current.lists as Lists<DragItem>;
    const item = itemAt(lists, pos);
    if (!item || (id && item.id !== id)) return;
    const near = lists[pos.list][pos.index + 1] ?? lists[pos.list][pos.index - 1];
    commit(removeItem(lists, pos), near?.id ?? null);
  }, [commit]);

  const press = useCallback<BoardApi["press"]>((e, src, el, opts) => {
    if (e.button !== 0 || drag.current || keyRef.current.mode !== "idle") return;
    const pointer = (e.pointerType || "mouse") as PointerKind;
    const step = gestureStep(GESTURE_IDLE, { type: "down", pointer, x: e.clientX, y: e.clientY, t: now(), onHandle: opts.onHandle, canSwipe: opts.canSwipe, width: el.getBoundingClientRect().width });
    if (step.g.phase !== "press") return;
    const touch = step.g.touch;
    if (!touch) e.preventDefault(); // 마우스로 잡을 때 글자 고르기 막기
    const pointerId = e.pointerId;

    const run = (ev: Parameters<typeof gestureStep>[1]) => {
      const d = drag.current;
      if (!d) return;
      const out = gestureStep(d.g, ev);
      d.g = out.g;
      if (out.start && out.g.phase === "drag") { d.x0 = out.g.x0; d.y0 = out.g.y0; d.x = out.drag!.x; d.y = out.drag!.y; begin(); }
      else if (out.drag) { d.x = out.drag.x; d.y = out.drag.y; if (!d.frame) d.frame = requestAnimationFrame(frame); }
      if (out.swipe != null) { d.el.style.transform = `translate3d(${out.swipe}px, 0, 0)`; d.el.setAttribute("data-swipe", ""); }
      if (!out.end) {
        // 스크롤로 넘어감 · 누르는 중 취소(브라우저가 스크롤을 가져감): 아무 일 없이 놓아 줘요.
        if (out.g.phase === "scroll" || out.g.phase === "idle") { d.cleanup(); drag.current = null; }
        return;
      }
      if (out.end === "drop" || out.end === "cancel") { finish(out.end); return; }
      if (out.end === "click") { d.cleanup(); drag.current = null; return; }
      const row = d.el;
      d.cleanup();
      drag.current = null;
      row.removeAttribute("data-swipe");
      row.style.transition = "transform var(--dur-open) var(--ease)";
      row.style.transform = "";
      window.setTimeout(() => { row.style.transition = ""; }, 250);
      if (out.end === "remove" && src.kind === "row") commitRemove(src.pos, src.id);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const d = drag.current;
      if (d) d.alt = ev.altKey;
      run({ type: "move", x: ev.clientX, y: ev.clientY, t: now() });
    };
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const d = drag.current;
      if (d) {
        d.alt = ev.altKey;
        // 놓는 곳은 손 뗀 자리로 바로 다시 찾아요. 다음 프레임(retarget)을 기다리면, 포인터 이벤트를 프레임에 맞추지 않는
        // WebKit 이나 바쁜 화면에서 떼기가 먼저 와 지난 자리(또는 빈 곳)에 놓여요.
        if (d.g.phase === "drag") { d.x = ev.clientX; d.y = ev.clientY; retarget(); }
      }
      run({ type: "up" });
    };
    const onCancel = (ev: PointerEvent) => { if (ev.pointerId === pointerId) run({ type: "cancel" }); };
    const onKey = (ev: KeyboardEvent) => {
      const d = drag.current;
      if (!d) return;
      if (ev.key === "Escape") { ev.preventDefault(); run({ type: "cancel" }); return; }
      if (ev.key === "Alt") { d.alt = ev.type === "keydown"; if (!d.frame) d.frame = requestAnimationFrame(frame); }
    };
    // 끄는 동안 · 미는 동안은 손가락 스크롤을 막아요(그 전에는 브라우저에 맡김 — 스크롤과 안 싸움).
    const onTouchMove = (ev: TouchEvent) => { const p = drag.current?.g.phase; if (p === "drag" || p === "swipe") ev.preventDefault(); };
    const onMenu = (ev: Event) => { if (drag.current?.touch) ev.preventDefault(); };
    // 끄는 동안 안쪽 상자가 스크롤되면(손 · 휠 · 저절로) 다시 재고 놓일 곳을 맞춰요. 창 스크롤은 문서 기준이라 그대로.
    const onScroll = (ev: Event) => {
      const d = drag.current;
      if (!d || d.g.phase !== "drag" || ev.target === document || ev.target === window) return;
      rebox();
      if (!d.frame) d.frame = requestAnimationFrame(frame);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("contextmenu", onMenu);
    document.addEventListener("scroll", onScroll, true);
    const timer = touch ? window.setTimeout(() => run({ type: "timer", t: now() + 1 }), LONG_PRESS_MS) : 0;
    el.setAttribute("data-pressing", "");

    drag.current = {
      g: step.g, pointerId, src, el, touch, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, alt: e.altKey,
      ghost: null, zones: [], scrollers: [], timer, frame: 0,
      cleanup: () => {
        const d = drag.current;
        window.clearTimeout(timer);
        if (d?.frame) cancelAnimationFrame(d.frame);
        d?.ghost?.remove();
        el.removeAttribute("data-pressing");
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("keyup", onKey);
        window.removeEventListener("touchmove", onTouchMove);
        window.removeEventListener("contextmenu", onMenu);
        document.removeEventListener("scroll", onScroll, true);
      },
    };
  }, [begin, commitRemove, finish, frame, rebox, retarget]);

  useEffect(() => () => { drag.current?.cleanup(); drag.current = null; }, []);

  const remove = useCallback((pos: Pos) => commitRemove(pos), [commitRemove]);

  const menu = useCallback((pos: Pos, action: MenuAction) => {
    const lists = propsRef.current.lists as Lists<DragItem>;
    if (action.type === "remove") { commitRemove(pos); return; }
    const item = itemAt(lists, pos);
    commit(applyMenu(lists, pos, action, ruleOf, copyOpts()), action.type === "toList" ? null : item?.id ?? null);
  }, [commit, commitRemove, copyOpts, ruleOf]);

  const entries = useCallback((pos: Pos) => {
    const p = propsRef.current;
    return menuEntries(p.lists as Lists<DragItem>, pos, ruleOf, p.order ?? Object.keys(p.lists), p.listLabel);
  }, [ruleOf]);

  // ── 키보드 ──
  const setKeyState = useCallback((next: KeyState) => { keyRef.current = next; setKey(next); }, []);

  const handleKey = useCallback<BoardApi["handleKey"]>((e, inst, id, axis) => {
    if (drag.current) return;
    const k = keyOf(e.key, keyRef.current.mode === "lifted", axis);
    if (!k) return;
    e.preventDefault();
    e.stopPropagation();
    const p = propsRef.current;
    const lists = p.lists as Lists<DragItem>;
    const shown = new Set(Array.from(listsReg.current.values(), (reg) => reg.list));
    const order = (p.order ?? Object.keys(lists)).filter((list) => shown.has(list)); // ←→ 는 화면에 있는 목록만(초점을 잃지 않게)
    if (keyRef.current.mode === "idle") keyInst.current = inst;
    const out = keyStep(keyRef.current, k, { lists, rule: ruleOf, order, labels: labels() }, id);
    setKeyState(out.state);
    if (out.commit) {
      const { from, to } = out.commit;
      const copy = e.altKey;
      const at = copy && from.list === to.list && to.index > from.index ? { ...to, index: to.index + 1 } : to;
      commit(moveItem(lists, from, at, ruleOf, { ...copyOpts(), copy }), id);
    } else if (out.say) say(out.say);
  }, [commit, copyOpts, labels, ruleOf, say, setKeyState]);

  const handleBlur = useCallback((id: string) => {
    window.setTimeout(() => {
      const k = keyRef.current;
      if (k.mode !== "lifted" || k.id !== id) return;
      const el = handles.current.get(`${keyInst.current}\u0000${id}`);
      if (el && document.activeElement === el) return;
      setKeyState(KEY_IDLE);
      say("그만뒀어요. 제자리예요");
    }, 0);
  }, [say, setKeyState]);

  const view = useMemo(() => previewLists(lists as Lists<DragItem>, key), [lists, key]);

  const api = useMemo<BoardApi>(() => ({
    lists: lists as Lists<DragItem>, view, session, key, helpId,
    registerList, registerZone, registerHandle, press, handleKey, handleBlur, remove, menu, entries, undo,
  }), [lists, view, session, key, helpId, registerList, registerZone, registerHandle, press, handleKey, handleBlur, remove, menu, entries, undo]);

  return (
    <BoardContext.Provider value={api}>
      <div ref={rootRef} className={className ? `drag-board ${className}` : "drag-board"} data-dragging={session ? "" : undefined} data-lifted={key.mode === "lifted" ? "" : undefined}>
        {children}
        <p id={helpId} className="sr-only">스페이스로 들고 화살표로 옮긴 뒤 스페이스로 놓아요. Esc 는 그만두기, Alt 를 누르고 놓으면 복사</p>
        <p className="sr-only" role="status" aria-live="assertive" aria-atomic="true">{said}</p>
      </div>
      {undoSlot && typeof document !== "undefined" ? createPortal(
        <div className="drag-undo">
          <span className="drag-undo-text">{CHANGE_SHORT[undoSlot.change.kind]}</span>
          <button type="button" className="drag-undo-btn" onClick={undo}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M9 14 4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
            되돌리기
          </button>
        </div>,
        document.body,
      ) : null}
    </BoardContext.Provider>
  );
}
