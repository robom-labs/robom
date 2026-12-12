"use client";
// ⑲ 게시판 목록(62-6): 최신 | 베스트 · 말머리 칩(전체 + 5) · 공지(맨 위 2개까지) · 제목 찾기(두 글자부터) · 20줄씩 [더 보기] · 뒤로 오면 보던 자리.
// 손님도 읽기. 글쓰기는 회원만(손님은 로그인 시트). 폰은 오른쪽 아래 떠 있는 [글쓰기] + 목록 아래 빈칸 64px(62-14 ⑦).
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { openLogin } from "@/components/auth/LoginSheet";
import { IconSearch } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button, EmptyState, ErrorState, Skeleton } from "@/components/ui/ds";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  BOARD_CERT_CAT, BOARD_FILTERS, BOARD_LIMITS, boardCatLabel, boardErrorText, boardFilterList, boardPostHref, listBoard, nextCursor, searchBoard,
  type BoardCursor, type BoardFilter, type BoardRow, type BoardTab,
} from "@/lib/live/board";
import type { LiveDb } from "@/lib/live/db";
import { cardFaces, type CardFaceKind } from "@/lib/board/cert";
import { BestBadge, BoardGate, Byline, CatChip, IcComment, IcPen, IcUp, MeetSwitch } from "./parts";
import { CardThumb, RunCardFace } from "./RunCardView";
import { useBoardCats, useBoardMe, useBoardSwitch } from "./use-board";

const BACK_KEY = "robom:board-list";
type View = { tab: BoardTab; cat: BoardFilter; query: string; /** 인증 칩: 모아 보기(카드 격자) ↔ 목록 */ grid?: boolean };
type Saved = View & { rows: BoardRow[]; cursor: BoardCursor | null; more: boolean; bestShown: boolean; y: number; at: number };

function readBack(): Saved | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(BACK_KEY) ?? "null") as Saved | null;
    return saved && Date.now() - saved.at < 30 * 60_000 ? saved : null;
  } catch { return null; }
}

export function BoardList() {
  return (
    <>
      <MeetSwitch here="board" />
      <BoardGate><BoardListOn /></BoardGate>
    </>
  );
}

function BoardListOn() {
  const { db } = useBoardSwitch();
  const me = useBoardMe();
  const [view, setView] = useState<View>({ tab: "latest", cat: "전체", query: "" });
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [cursor, setCursor] = useState<BoardCursor | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bestShown, setBestShown] = useState(false);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const restored = useRef(false);
  const cats = useBoardCats(db);
  const filters = cats === undefined ? [...BOARD_FILTERS] : boardFilterList(cats);

  const load = useCallback(async (dbx: LiveDb, next: View, after: BoardCursor | null) => {
    setBusy(true);
    setError(null);
    const cat = next.cat === "전체" ? null : next.cat;
    const result = next.query
      ? await searchBoard(dbx, next.query, { cat, cursor: after })
      : await listBoard(dbx, { cat, tab: next.tab, cursor: after });
    setBusy(false);
    setNow(Date.now());
    if (!result.ok) { setError(boardErrorText(result.error)); if (!after) setRows([]); return; }
    setRows((old) => (after ? [...(old ?? []), ...result.data] : result.data));
    setMore(result.data.filter((row) => !row.pinned).length >= BOARD_LIMITS.page);
    setCursor(nextCursor(result.data, next.query ? "latest" : next.tab));
  }, []);

  // 처음: 보던 자리(글을 보고 뒤로 왔을 때) 또는 첫 쪽 + 베스트가 하나라도 있나(0개면 탭 숨김).
  useEffect(() => {
    if (!db || restored.current) return;
    restored.current = true;
    const back = readBack();
    if (back) {
      setView({ tab: back.tab, cat: back.cat, query: back.query, grid: back.grid });
      setDraft(back.query);
      setRows(back.rows); setCursor(back.cursor); setMore(back.more); setBestShown(back.bestShown);
      requestAnimationFrame(() => window.scrollTo(0, back.y));
      sessionStorage.removeItem(BACK_KEY);
      return;
    }
    void load(db, { tab: "latest", cat: "전체", query: "" }, null);
    void listBoard(db, { tab: "best", limit: 1 }).then((result) => setBestShown(result.ok && result.data.length > 0));
  }, [db, load]);

  const change = (next: Partial<View>) => {
    if (!db) return;
    const merged = { ...view, ...next };
    setView(merged);
    setRows(null);
    void load(db, merged, null);
  };
  const remember = () => {
    try { sessionStorage.setItem(BACK_KEY, JSON.stringify({ ...view, rows: rows ?? [], cursor, more, bestShown, y: window.scrollY, at: Date.now() } satisfies Saved)); } catch { /* 저장 못 해도 이동은 그대로 */ }
  };
  const write = () => {
    if (me.status === "member") { window.location.href = "/board/write/"; return; }
    if (me.status === "incomplete") { window.location.href = me.redirect; return; }
    openLogin("글을 쓰려면");
  };
  const search = (event: FormEvent) => {
    event.preventDefault();
    const q = draft.trim().replace(/\s+/g, " ");
    if (q && [...q].length < BOARD_LIMITS.searchMin) { setError("두 글자부터"); return; }
    change({ query: q, tab: "latest" });
  };

  const cert = view.cat === BOARD_CERT_CAT && !view.query;
  return (
    <div className="bd" data-board-list="">
      <PageHeader title="게시판" action={<Button variant="primary" icon={<IcPen size={18} />} onClick={write} className="bd-write-top">글쓰기</Button>} />
      {/* 찾기 칸: #234 합친 뒤 SearchField로(components/search/SearchField · 19-F2). */}
      <form className="bd-find" role="search" onSubmit={search}>
        <IconSearch size={20} />
        <input type="search" value={draft} onChange={(event) => { setDraft(event.target.value); if (!event.target.value && view.query) change({ query: "" }); }}
          placeholder="게시판 찾기" aria-label="제목 찾기" maxLength={BOARD_LIMITS.searchMax} enterKeyHint="search" />
      </form>

      {!view.query && (
        <div className="bd-tabs" role="tablist" aria-label="게시판 보기">
          <button type="button" role="tab" aria-selected={view.tab === "latest"} onClick={() => change({ tab: "latest" })}>최신</button>
          {bestShown && <button type="button" role="tab" aria-selected={view.tab === "best"} onClick={() => change({ tab: "best" })}>베스트</button>}
        </div>
      )}
      <div className="bd-chiprow">
        <div className="bd-chips" role="group" aria-label="말머리">
          {filters.map((cat) => (
            <button key={cat} type="button" className="bd-chip" aria-pressed={view.cat === cat} data-cat={cat}
              onClick={() => change({ cat, grid: cat === BOARD_CERT_CAT })}>{cat === "전체" ? cat : boardCatLabel(cat)}</button>
          ))}
        </div>
        {cert && (
          <div className="bd-viewsw" role="group" aria-label="인증 보기">
            <button type="button" className="bd-icbtn" aria-pressed={!view.grid} aria-label="목록" onClick={() => setView({ ...view, grid: false })}><IcList size={20} /></button>
            <button type="button" className="bd-icbtn" aria-pressed={Boolean(view.grid)} aria-label="모아 보기" onClick={() => setView({ ...view, grid: true })}><IcGrid size={20} /></button>
          </div>
        )}
      </div>

      {error && <p className="bd-err" role="alert" data-copy="error">{error}</p>}
      {rows === null ? <Skeleton lines={8} label="글 불러오는 중" className="bd-skel" />
        : rows.length === 0 ? (
          error ? <ErrorState title="못 불러왔어요" onRetry={() => db && void load(db, view, null)} />
            : <div data-copy="empty"><EmptyState title={view.query ? "찾은 글 없음" : "아직 글이 없어요"} /></div>
        ) : cert && view.grid ? (
          <ul className="bd-gallery" data-cert-gallery="">
            {rows.map((row) => <Tile key={row.id} row={row} guest={me.status !== "member"} onOpen={remember} />)}
          </ul>
        ) : (
          <ul className={`bd-list${view.tab === "best" && !view.query ? " bd-list--best" : ""}`}>
            {rows.map((row) => <Row key={`${row.pinned ? "p" : "r"}${row.id}`} row={row} best={view.tab === "best" && !view.query} now={now} onOpen={remember} />)}
          </ul>
        )}
      {more && rows && rows.length > 0 && (
        <div className="bd-more"><Button busy={busy} onClick={() => db && void load(db, view, cursor)}>더 보기</Button></div>
      )}
      <button type="button" className="bd-fab" onClick={write}><IcPen size={20} />글쓰기</button>
    </div>
  );
}

function Row({ row, best, now, onOpen }: { row: BoardRow; best: boolean; now: number; onOpen: () => void }) {
  if (row.pinned) return (
    <li className="bd-row bd-row--pin">
      <A href={boardPostHref(row.id)} onClick={onOpen}><CatChip cat="공지" /><span className="bd-title">{row.title}</span></A>
    </li>
  );
  return (
    <li className="bd-row">
      <A href={boardPostHref(row.id)} onClick={onOpen} aria-label={`${boardCatLabel(row.cat)} · ${row.title} · 댓글 ${row.commentCount} · 추천 ${row.upCount}`}>
        {best && <span className="bd-upbox" aria-hidden="true"><IcUp size={14} /><b>{row.upCount}</b></span>}
        {!best && row.card && <CardThumb card={row.card} />}
        <span className="bd-row-main">
          <span className="bd-row-1">
            <CatChip cat={row.cat} />
            <span className="bd-title">{row.title}</span>
            {!best && row.commentCount > 0 && <span className="bd-cc" aria-hidden="true"><IcComment size={15} />{row.commentCount}</span>}
          </span>
          <span className="bd-row-2" aria-hidden="true">
            {!best && row.bestAt && <BestBadge />}
            <Byline name={row.authorNickname} level={row.authorLevel} at={row.createdAt} now={now} />
            {best ? <span className="bd-cc"><IcComment size={15} />{row.commentCount}</span> : <span className="bd-up"><IcUp size={12} />{row.upCount}</span>}
          </span>
        </span>
      </A>
    </li>
  );
}

const IcList = ({ size = 20 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M5 7h14M5 12h14M5 17h14" /></svg>;
const IcGrid = ({ size = 20 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z" /></svg>;

/** 인증 모아 보기 한 칸: 카드(첫 면 · 손님은 기록 카드) · 닉네임 · 댓글 · ▲ */
function Tile({ row, guest, onOpen }: { row: BoardRow; guest: boolean; onOpen: () => void }) {
  const card = row.card;
  const face = card ? cardFaces(card, guest ? "guest" : "member").find((item): item is Exclude<CardFaceKind, "locked"> => item !== "locked") ?? "record" : null;
  return (
    <li className="bd-tile">
      <A href={boardPostHref(row.id)} onClick={onOpen} aria-label={`${row.title} · ${row.authorNickname ?? ""} · 댓글 ${row.commentCount} · 추천 ${row.upCount}`}>
        {card && face ? <RunCardFace card={card} face={face} /> : <span className="bd-tile-empty">{row.title}</span>}
        <span className="bd-tile-by" aria-hidden="true">
          <b>{row.authorNickname ?? "알 수 없음"}</b>
          {row.commentCount > 0 && <span className="bd-cc"><IcComment size={13} />{row.commentCount}</span>}
          <span className="bd-up"><IcUp size={12} />{row.upCount}</span>
        </span>
      </A>
    </li>
  );
}
