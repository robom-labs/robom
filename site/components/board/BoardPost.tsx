"use client";
// ⑲ 게시판 글(62-6): 말머리 · 제목 · 글쓴이 줄 · 본문 · 가운데 큰 [▲ 추천 N](56px · 누르면 채움 · 다시 누르면 취소) · [공유](주소 복사) · ⋯(신고 · 차단 / 내 글: 고치기 · 지우기)
// · 댓글(오래된 순 · 50개씩 · 답글 1단 · 글쓴이 딱지) · 아래에 늘 붙은 댓글 칸(500자 · 보내기 · Ctrl+Enter · 실패하면 글 그대로).
// 글 id 는 주소 ?id= (정적 사이트 — 톡방 ?room= 과 같은 방식). 손님은 읽기만, 추천 · 댓글 · 신고는 로그인 시트.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { openLogin } from "@/components/auth/LoginSheet";
import { useQueryParam } from "@/components/auth/hooks";
import { IconChevronLeft, IconClose, IconMore, IconShare } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button, EmptyState, Skeleton } from "@/components/ui/ds";
import { toast } from "@/components/ui/Toast";
import {
  addBoardComment, agreeBoardRules, BOARD_LIMITS, blockUser, boardEditHref, boardErrorText, boardTextOk, deleteBoardComment, deleteBoardPost,
  getBoardPost, listBoardComments, recommendPost, reportBoard,
  type BoardComment, type BoardPost as Post,
} from "@/lib/live/board";
import type { LiveDb } from "@/lib/live/db";
import type { LiveError } from "@/lib/live/errors";
import { ActionSheet, Avatar, BestBadge, BoardGate, BodyText, Byline, CatChip, IcReply, IcSend, IcUp } from "./parts";
import { RulesSheet } from "./RulesSheet";
import { CardSwipe } from "./RunCardView";
import { useBoardMe, useBoardSwitch, useCertRouteOn, type BoardMe } from "./use-board";

export function BoardPost() {
  return <BoardGate skeleton={10}><PostOn /></BoardGate>;
}

/** 보내는 중인 댓글의 화면 id(이벤트 처리 안에서만 늘림 · 렌더 중 시계 안 읽음). */
let pendingSeq = 0;
const nextPendingId = () => `p${(pendingSeq += 1)}`;

type Target = { kind: "post" } | { kind: "comment"; comment: BoardComment };
type Pending = { id: string; body: string; parentId: string | null };

function PostOn() {
  const { db } = useBoardSwitch();
  const me = useBoardMe();
  const routeOn = useCertRouteOn(db);
  const id = useQueryParam("id");
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState<BoardComment[] | null>(null);
  const [moreComments, setMoreComments] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [target, setTarget] = useState<Target | null>(null);
  const [replyTo, setReplyTo] = useState<BoardComment | null>(null);
  const [rulesFor, setRulesFor] = useState<null | (() => Promise<void>)>(null);
  const [upBusy, setUpBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const pageSize = useRef(BOARD_LIMITS.commentsPage);

  const loadComments = useCallback(async (dbx: LiveDb, postId: string, limit: number) => {
    const result = await listBoardComments(dbx, postId, { limit: Math.min(100, limit) });
    if (!result.ok) return;
    setComments(result.data);
    setMoreComments(result.data.filter((row) => row.parentId === null).length >= Math.min(100, limit));
  }, []);

  useEffect(() => {
    if (!db || !id) return; // 주소에 글 id 가 없으면 아래에서 "글 없음"(렌더 중 계산)
    let alive = true;
    void getBoardPost(db, id).then((result) => {
      if (!alive) return;
      setNow(Date.now());
      if (!result.ok) { setError(boardErrorText(result.error)); return; }
      setPost(result.data);
      document.title = `${result.data.title} · 게시판 · 로봄`;
    });
    void loadComments(db, id, pageSize.current);
    return () => { alive = false; };
  }, [db, id, loadComments]);

  // 알림에서 오면(#c-댓글 id · #bd-comments) 댓글을 받은 뒤 그 자리로.
  const jumped = useRef(false);
  useEffect(() => {
    if (!comments || !post || jumped.current) return;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (!hash.startsWith("c-") && hash !== "bd-comments") return;
    jumped.current = true;
    requestAnimationFrame(() => (document.getElementById(hash) ?? document.getElementById("bd-comments"))?.scrollIntoView({ block: "center" }));
  }, [comments, post]);

  const guestStop = (why: string) => {
    if (me.status === "member") return false;
    if (me.status === "incomplete") window.location.href = me.redirect;
    else openLogin(why);
    return true;
  };
  /** 서버가 소통 규칙 동의를 물으면(RULES_REQUIRED) 시트 → 동의 → 다시. */
  const withRules = (error: LiveError, retry: () => Promise<void>) => {
    if (error.code === "RULES_REQUIRED" || error.code === "COMMUNITY_RULES_REQUIRED") { setRulesFor(() => retry); return true; }
    if (error.code === "AUTH_REQUIRED") { openLogin("쓰려면"); return true; }
    return false;
  };

  const recommend = async () => {
    if (!db || !post || upBusy) return;
    if (guestStop("추천하려면")) return;
    if (post.mine) { toast("내 글은 추천 못 함"); return; }
    const on = !post.recommended;
    setUpBusy(true);
    setPost({ ...post, recommended: on, upCount: Math.max(0, post.upCount + (on ? 1 : -1)) });
    const result = await recommendPost(db, post.id, on);
    setUpBusy(false);
    if (!result.ok) { setPost(post); toast(boardErrorText(result.error, "recommend")); return; }
    setPost((cur) => cur && { ...cur, recommended: result.data.recommended, upCount: result.data.upCount, bestAt: result.data.best ? cur.bestAt ?? new Date().toISOString() : null });
  };
  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast("주소 복사"); } catch { toast("주소 복사 못 함"); }
  };

  const report = async (reason: string, alsoBlock: boolean) => {
    if (!db || !target || !post) return false;
    const isPost = target.kind === "post";
    const result = await reportBoard(db, isPost ? "POST" : "COMMENT", isPost ? post.id : target.comment.id, reason);
    if (!result.ok) { toast(boardErrorText(result.error)); return false; }
    const who = isPost ? post.authorId : target.comment.authorId;
    if (alsoBlock && who && me.status === "member") await blockUser(db, me.id, who);
    toast("신고 접수");
    if (isPost) window.location.href = "/board/";
    else setComments((rows) => rows?.filter((row) => row.id !== target.comment.id) ?? rows);
    return true;
  };
  const block = async () => {
    if (!db || !target || !post || me.status !== "member") return false;
    const who = target.kind === "post" ? post.authorId : target.comment.authorId;
    if (!who) return false;
    const result = await blockUser(db, me.id, who);
    if (!result.ok) { toast(boardErrorText(result.error)); return false; }
    toast("차단");
    if (target.kind === "post") window.location.href = "/board/";
    else setComments((rows) => rows?.filter((row) => row.authorId !== who) ?? rows);
    return true;
  };
  const remove = async () => {
    if (!db || !target || !post) return false;
    const result = target.kind === "post" ? await deleteBoardPost(db, post.id) : await deleteBoardComment(db, target.comment.id);
    if (!result.ok) { toast(boardErrorText(result.error)); return false; }
    toast("지움");
    if (target.kind === "post") window.location.href = "/board/";
    else await loadComments(db, post.id, pageSize.current);
    return true;
  };
  const openActions = (next: Target) => { if (guestStop("신고 · 차단하려면")) return; setTarget(next); };

  const shownError = id ? error : "글 없음";
  if (shownError) return <div data-copy="empty"><EmptyState title={shownError} action={<Button href="/board/">게시판으로</Button>} /></div>;
  if (!post) return <Skeleton lines={10} label="글 불러오는 중" className="bd-skel" />;

  const targetMine = target ? (target.kind === "post" ? post.mine : target.comment.mine) : false;
  const targetAuthor = target ? (target.kind === "post" ? post.authorId : target.comment.authorId) : null;

  return (
    <article className="bd bd-post" data-board-post="" aria-labelledby="bd-post-title">
      <div className="bd-bar">
        <A className="bd-back" href="/board/"><IconChevronLeft size={22} />게시판</A>
        <span className="bd-bar-r">
          <button type="button" className="bd-icbtn" onClick={() => void share()} aria-label="공유 · 주소 복사"><IconShare size={20} /></button>
          <button type="button" className="bd-icbtn" onClick={() => openActions({ kind: "post" })} aria-label="글 더 보기"><IconMore size={22} /></button>
        </span>
      </div>

      <header className="bd-post-head">
        <span className="bd-post-tags"><CatChip cat={post.cat} size="md" />{post.bestAt && <BestBadge />}</span>
        <h1 id="bd-post-title">{post.title}</h1>
        <span className="bd-author"><Avatar name={post.authorNickname} color={post.authorColor} size={36} /><Byline name={post.authorNickname} level={post.authorLevel} at={post.createdAt} edited={Boolean(post.editedAt)} now={now} /></span>
      </header>
      {post.card && <CardSwipe card={post.card} viewer={me.status === "member" ? "member" : "guest"} routeOn={routeOn} onJoin={() => { if (me.status === "incomplete") window.location.href = me.redirect; else openLogin("길 모양을 보려면"); }} />}
      {post.body && <BodyText text={post.body} linkOk={post.linkOk} />}

      <div className="bd-upline">
        <button type="button" className="bd-upbtn" aria-pressed={post.recommended} onClick={() => void recommend()} disabled={upBusy} aria-label={`추천 ${post.upCount}`}>
          <IcUp size={20} /><span>추천</span><b>{post.upCount}</b>
        </button>
        <button type="button" className="bd-sharebtn" onClick={() => void share()}><IconShare size={18} />공유</button>
      </div>

      <section className="bd-comments" id="bd-comments" aria-labelledby="bd-cm-h">
        <div className="bd-cm-head"><h2 id="bd-cm-h">댓글 <b>{post.commentCount}</b></h2><small>오래된 순</small></div>
        {comments === null ? <Skeleton lines={4} label="댓글 불러오는 중" />
          : comments.length + pending.length === 0 ? null : (
            <ul className="bd-cms">
              {comments.map((row) => (
                <CommentRow key={row.id} row={row} now={now} onReply={() => { if (guestStop("댓글을 쓰려면")) return; setReplyTo(row); }} onMore={() => openActions({ kind: "comment", comment: row })} />
              ))}
              {pending.map((row) => (
                <li key={row.id} className={`bd-cm${row.parentId ? " bd-cm--reply" : ""}`} data-pending="">
                  <div className="bd-cm-top"><Byline name="나" level={null} at={new Date(now).toISOString()} now={now} /></div>
                  <BodyText text={row.body} linkOk={false} className="bd-cm-body" />
                </li>
              ))}
            </ul>
          )}
        {moreComments && db && (
          <div className="bd-more"><Button onClick={() => { pageSize.current += BOARD_LIMITS.commentsPage; void loadComments(db, post.id, pageSize.current); }}>댓글 더 보기</Button></div>
        )}
      </section>

      <Composer me={me} db={db} post={post} replyTo={replyTo} onCancelReply={() => setReplyTo(null)}
        onPending={(row) => setPending((rows) => [...rows, row])}
        onSettled={async (pendingId, ok) => {
          setPending((rows) => rows.filter((row) => row.id !== pendingId));
          if (ok && db) { setReplyTo(null); setPost((cur) => cur && { ...cur, commentCount: cur.commentCount + 1 }); await loadComments(db, post.id, pageSize.current); }
        }}
        withRules={withRules} />

      <ActionSheet open={target !== null} onClose={() => setTarget(null)} title={target?.kind === "post" ? "글" : "댓글"} mine={targetMine}
        canBlock={Boolean(targetAuthor) && !targetMine} onReport={report} onBlock={block}
        onEdit={target?.kind === "post" && post.mine ? () => { window.location.href = boardEditHref(post.id); } : undefined}
        onDelete={targetMine ? remove : undefined} />
      <RulesSheet open={rulesFor !== null} onClose={() => setRulesFor(null)} onAgree={async () => {
        if (!db || !rulesFor) return;
        const retry = rulesFor;
        if (await agreeBoardRules(db)) { setRulesFor(null); await retry(); } else toast("잠시 뒤 다시");
      }} />
    </article>
  );
}

function CommentRow({ row, now, onReply, onMore }: { row: BoardComment; now: number; onReply: () => void; onMore: () => void }) {
  if (row.deleted) return <li className={`bd-cm bd-cm--gone${row.parentId ? " bd-cm--reply" : ""}`}>지운 댓글</li>;
  return (
    <li className={`bd-cm${row.parentId ? " bd-cm--reply" : ""}`} id={`c-${row.id}`} data-comment={row.id}>
      <div className="bd-cm-top">
        <Avatar name={row.authorNickname} color={row.authorColor} size={28} />
        <Byline name={row.authorNickname} level={row.authorLevel} at={row.createdAt} edited={Boolean(row.editedAt)} now={now}>
          {row.isPostAuthor && <span className="bd-op">글쓴이</span>}
        </Byline>
        <button type="button" className="bd-icbtn bd-cm-more" onClick={onMore} aria-label={`${row.authorNickname ?? ""} 댓글 더 보기`}><IconMore size={20} /></button>
      </div>
      <BodyText text={row.body ?? ""} linkOk={row.linkOk} className="bd-cm-body" />
      <button type="button" className="bd-replybtn" onClick={onReply}><IcReply size={16} />답글</button>
    </li>
  );
}

/** 아래에 늘 붙은 댓글 칸(손님 = 로그인하고 댓글 달기 버튼). */
function Composer({ me, db, post, replyTo, onCancelReply, onPending, onSettled, withRules }: {
  me: BoardMe; db: LiveDb | null; post: Post; replyTo: BoardComment | null; onCancelReply: () => void;
  onPending: (row: Pending) => void; onSettled: (pendingId: string, ok: boolean) => Promise<void>;
  withRules: (error: LiveError, retry: () => Promise<void>) => boolean;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (replyTo) box.current?.focus(); }, [replyTo]);

  if (me.status !== "member") {
    return (
      <div className="bd-compose bd-compose--guest">
        <Button variant="primary" block onClick={() => { if (me.status === "incomplete") window.location.href = me.redirect; else openLogin("댓글을 쓰려면"); }}>로그인하고 댓글 달기</Button>
      </div>
    );
  }

  const send = async (): Promise<void> => {
    if (!db || busy) return;
    const prefix = replyTo?.authorNickname ? `@${replyTo.authorNickname} ` : "";
    const body = (text.trim().startsWith(prefix.trim()) || !prefix ? text.trim() : `${prefix}${text.trim()}`);
    if (!body) return;
    if ([...body].length > BOARD_LIMITS.commentMax) { setError(`${BOARD_LIMITS.commentMax}자까지`); return; }
    setBusy(true);
    setError(null);
    const check = await boardTextOk(db, null, body);
    if (check.ok && !check.data.ok) { setBusy(false); setError("다시 써 주세요"); return; }
    const pendingId = nextPendingId();
    onPending({ id: pendingId, body, parentId: replyTo?.id ?? null });
    setText("");
    const result = await addBoardComment(db, post.id, body, replyTo?.id ?? null);
    setBusy(false);
    if (!result.ok) {
      await onSettled(pendingId, false);
      setText(body.startsWith(prefix) ? body.slice(prefix.length) : body);
      if (withRules(result.error, send)) return;
      setError(boardErrorText(result.error, "comment"));
      return;
    }
    if (result.data.warning) toast(result.data.warning);
    await onSettled(pendingId, true);
  };
  const onKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void send(); }
  };
  const count = [...text].length;

  return (
    <form className="bd-compose" onSubmit={(event) => { event.preventDefault(); void send(); }}>
      {replyTo && (
        <div className="bd-replying">
          <IcReply size={16} /><span><b>{replyTo.authorNickname ?? "댓글"}</b>님에게 답글</span>
          <button type="button" className="bd-icbtn" onClick={onCancelReply} aria-label="답글 그만"><IconClose size={18} /></button>
        </div>
      )}
      {error && <p className="bd-err" role="alert" data-copy="error">{error}</p>}
      <div className="bd-compose-row">
        <textarea ref={box} id="bd-input" rows={1} value={text} onChange={(event) => setText(event.target.value)} onKeyDown={onKey}
          placeholder={replyTo ? `@${replyTo.authorNickname ?? ""}` : "댓글 달기"} aria-label="댓글" maxLength={BOARD_LIMITS.commentMax} enterKeyHint="send" />
        <button type="submit" className="bd-send" disabled={busy || !text.trim()} aria-label={error ? "다시 보내기" : "보내기"}><IcSend size={20} /></button>
      </div>
      {count > 0 && <span className="bd-count" aria-live="polite">{count}/{BOARD_LIMITS.commentMax}<span className="bd-kbd" aria-hidden="true">Ctrl + Enter</span></span>}
      {/* 내 글에 댓글 · 내 댓글에 답글 알림은 서버 방이 이어서 만든다(lib/live/notify.ts board_comment · board_reply 자리). */}
    </form>
  );
}
