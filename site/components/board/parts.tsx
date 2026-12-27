"use client";
// 게시판 작은 부품: 말머리 칩 · 베스트 딱지 · 글쓴이 줄 · 본문(링크) · 꺼짐 문 · 신고/차단 시트 · 모임 3칸.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSampleView } from "@/components/meet/guest-ask";
import { A } from "@/components/ui/A";
import { Button, EmptyState, Sheet, Skeleton } from "@/components/ui/ds";
import { BOARD_REPORT_REASONS, boardAgo, boardCatLabel, boardCatTone, linkParts, type BoardCat } from "@/lib/live/board";
import { useBoardSwitch } from "./use-board";

const svg = (children: ReactNode) => function Icon({ size = 20 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{children}</svg>;
};
export const IcPen = svg(<><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z" /><path d="M13.5 7l3 3" /></>);
export const IcSend = svg(<path d="M4.5 12L20 4.5 15.5 20l-3.2-6.3zM12.3 13.7L20 4.5" />);
export const IcUp = svg(<path d="M12 5.5l7 9H5z" />);
export const IcComment = svg(<path d="M5.5 5h13A1.5 1.5 0 0 1 20 6.5v8.5a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5v-3.5h0A1.5 1.5 0 0 1 4 15V6.5A1.5 1.5 0 0 1 5.5 5z" />);
export const IcStar = svg(<path d="M12 4.2l2.3 4.8 5.2.7-3.8 3.6 1 5.2L12 16l-4.7 2.5 1-5.2-3.8-3.6 5.2-.7z" />);
export const IcReply = svg(<path d="M6 6v6.5A2.5 2.5 0 0 0 8.5 15H18M14.5 11.5L18 15l-3.5 3.5" />);
export const IcBlock = svg(<><circle cx="12" cy="12" r="8" /><path d="M6.5 6.5l11 11" /></>);
export const IcFlag = svg(<path d="M6 21V4.5M6 5h11l-2.2 3.7L17 12.5H6" />);

/** 말머리 칩(색은 62-14 · 러닝인증 = 청록 "인증"). */
export function CatChip({ cat, size = "sm" }: { cat: BoardCat; size?: "sm" | "md" }) {
  return <span className={`bd-cat bd-cat--${boardCatTone(cat)}${size === "md" ? " bd-cat--md" : ""}`}>{boardCatLabel(cat)}</span>;
}
/** 베스트 딱지(금색은 여기만). */
export function BestBadge() {
  return <span className="bd-best"><IcStar size={13} />베스트</span>;
}

/** 프로필 동그라미(닉네임 첫 글자 · 글쓴이 색 테두리). */
export function Avatar({ name, color, size = 32 }: { name: string | null; color: string | null; size?: number }) {
  const safe = color && /^#[0-9a-f]{3,8}$/i.test(color) ? color : undefined;
  return <span className="bd-av" style={{ width: size, height: size, ...(safe ? { borderColor: safe } : {}) }} aria-hidden="true">{(name ?? "?").slice(0, 1)}</span>;
}

/** 닉네임 · Lv · 시간 · 고침. */
export function Byline({ name, level, at, edited, now, children }: { name: string | null; level: number | null; at: string; edited?: boolean; now: number; children?: ReactNode }) {
  return (
    <span className="bd-by">
      <b>{name ?? "알 수 없음"}</b>
      {level !== null && <span className="bd-lv">Lv {level}</span>}
      {children}
      <time dateTime={at}>{boardAgo(at, now)}</time>
      {edited && <span className="bd-edited">고침</span>}
    </span>
  );
}

/** 본문: 줄바꿈 그대로 · 링크는 가입 7일 지난 글쓴이만 눌러짐(linkOk). */
export function BodyText({ text, linkOk, className = "bd-body" }: { text: string; linkOk: boolean; className?: string }) {
  return (
    <div className={className}>
      {linkParts(text, linkOk).map((part, index) => (part.href
        ? <a key={index} href={part.href} target="_blank" rel="nofollow ugc noopener noreferrer">{part.text}</a>
        : <span key={index}>{part.text}</span>))}
    </div>
  );
}

/** 모임 칸 [정모 · 게시판](폰 모임 탭 위). 게시판 칸은 스위치가 켜졌을 때만, 피드 칸은 보기용 빌드에서만(진짜 사이트는 피드를 열 때까지 손님도 회원도 칸이 없음). */
export function MeetSwitch({ here }: { here: "meet" | "board" | "feed" }) {
  const { state } = useBoardSwitch(), sample = useSampleView(false);
  return (
    <nav className="bd-meetsw" aria-label="모임 보기">
      <A href="/meet/" aria-current={here === "meet" ? "page" : undefined}>정모</A>
      {state === "on" && <A href="/board/" aria-current={here === "board" ? "page" : undefined}>게시판</A>}
      {sample && <A href="/meet/#feed" aria-current={here === "feed" ? "page" : undefined}>피드</A>}
    </nav>
  );
}

/** 모임 화면 탭 줄(정모 · 피드) 사이에 끼우는 게시판 칸 — 스위치가 꺼져 있으면 아무것도 그리지 않는다.
 *  게시판 3칸의 [피드](/meet/#feed)로 오면 onFeed 로 피드 탭을 연다. */
export function BoardTabLink({ onFeed }: { onFeed?: () => void }) {
  const { state } = useBoardSwitch();
  const feed = useRef(onFeed);
  useEffect(() => { if (feed.current && window.location.hash === "#feed") feed.current(); }, []);
  return state === "on" ? <A href="/board/" data-board-tab="">게시판</A> : null;
}

/** 꺼짐 문: 스위치가 켜졌을 때만 안을 그린다(꺼짐 = 정모로 가는 단추 하나, 서버를 더 부르지 않음). */
export function BoardGate({ children, skeleton = 6 }: { children: ReactNode; skeleton?: number }) {
  const { state } = useBoardSwitch();
  if (state === "loading") return <Skeleton lines={skeleton} label="게시판 불러오는 중" className="bd-skel" />;
  if (state === "off") return (
    <div className="bd-off" data-board-off="" data-copy="empty">
      <EmptyState title="모임" action={<Button href="/meet/">정모 보기</Button>} />
    </div>
  );
  return <>{children}</>;
}

/** ⋯ 시트: 신고(사유 칩 6) · 차단 · (내 것) 고치기 · 지우기. */
export function ActionSheet({ open, onClose, title, mine, canBlock, onReport, onBlock, onEdit, onDelete }: {
  open: boolean; onClose: () => void; title: string; mine: boolean; canBlock: boolean;
  onReport: (reason: string, alsoBlock: boolean) => Promise<boolean>; onBlock: () => Promise<boolean>;
  onEdit?: () => void; onDelete?: () => Promise<boolean>;
}) {
  const [mode, setMode] = useState<"menu" | "report" | "delete">("menu");
  const [reason, setReason] = useState<string | null>(null);
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const close = () => { setMode("menu"); setReason(null); setAlsoBlock(false); onClose(); };
  const run = async (task: () => Promise<boolean>) => { setBusy(true); const ok = await task(); setBusy(false); if (ok) close(); };
  return (
    <Sheet open={open} onClose={close} title={mode === "report" ? "신고" : mode === "delete" ? "지울까요" : title} className="bd-sheet"
      footer={mode === "report"
        ? <Button variant="danger" block icon={<IcFlag size={18} />} disabled={!reason} busy={busy} onClick={() => reason && void run(() => onReport(reason, alsoBlock))}>신고하기</Button>
        : mode === "delete" && onDelete ? <Button variant="danger" block busy={busy} onClick={() => void run(onDelete)}>지우기</Button> : undefined}>
      {mode === "menu" && (
        <div className="bd-acts">
          {mine ? <>
            {onEdit && <button type="button" className="bd-act" onClick={() => { close(); onEdit(); }}><IcPen size={18} />고치기</button>}
            {onDelete && <button type="button" className="bd-act bd-act--bad" onClick={() => setMode("delete")}>지우기</button>}
          </> : <>
            <button type="button" className="bd-act bd-act--bad" onClick={() => setMode("report")}><IcFlag size={18} />신고</button>
            {canBlock && <button type="button" className="bd-act" disabled={busy} onClick={() => void run(onBlock)}><IcBlock size={18} />차단</button>}
          </>}
        </div>
      )}
      {mode === "report" && (
        <div className="bd-report">
          <div className="bd-reasons" role="radiogroup" aria-label="신고 사유">
            {BOARD_REPORT_REASONS.map((item) => (
              <label key={item} className="bd-reason">
                <input type="radio" name="bd-reason" value={item} checked={reason === item} onChange={() => setReason(item)} />
                <span>{item}</span>
              </label>
            ))}
          </div>
          {canBlock && (
            <label className="bd-alsoblock">
              <input type="checkbox" checked={alsoBlock} onChange={(event) => setAlsoBlock(event.target.checked)} />
              <span>이 사람 차단</span>
            </label>
          )}
        </div>
      )}
    </Sheet>
  );
}
