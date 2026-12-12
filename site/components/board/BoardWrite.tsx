"use client";
// ⑲ 게시판 글쓰기(62-6): 말머리(꼭 · 칩 5) → 제목(2~60자) → 본문(1~2,000자) → [올리기]. 사진은 1.0에 없음.
// 쓰던 글은 기기에 저절로 남음(새 글만 · 올리면 지움). ?id= 면 내 글 고치기. 막는 말은 보내기 전에 서버 미리 보기(board_text_ok)로 거름.
import { useEffect, useRef, useState } from "react";
import { openLogin } from "@/components/auth/LoginSheet";
import { useQueryParam } from "@/components/auth/hooks";
import { IconClose } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button, EmptyState, Skeleton } from "@/components/ui/ds";
import { toast } from "@/components/ui/Toast";
import {
  agreeBoardRules, BOARD_CATS, BOARD_DRAFT_KEY, BOARD_LIMITS, boardErrorText, boardPostHref, boardTextOk, createBoardPost, getBoardPost, postProblem, readDraft, updateBoardPost,
  type BoardCat,
} from "@/lib/live/board";
import { BoardGate, CatChip, IcPen } from "./parts";
import { RulesSheet } from "./RulesSheet";
import { useBoardMe, useBoardSwitch } from "./use-board";

export function BoardWrite() {
  return <BoardGate skeleton={8}><WriteOn /></BoardGate>;
}

const chars = (text: string) => [...text].length;

function WriteOn() {
  const { db } = useBoardSwitch();
  const me = useBoardMe();
  const editId = useQueryParam("id");
  const [cat, setCat] = useState<BoardCat | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [ready, setReady] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<{ field: "cat" | "title" | "body" | null; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const started = useRef(false);

  // 처음: 고치기면 내 글을, 새 글이면 쓰던 글을 불러온다.
  useEffect(() => {
    if (!db || started.current || me.status !== "member") return;
    started.current = true;
    if (editId) {
      void getBoardPost(db, editId).then((result) => {
        if (!result.ok || !result.data.mine) { setError({ field: null, text: result.ok ? "내 글만 고칠 수 있음" : boardErrorText(result.error) }); setReady(true); return; }
        setCat(result.data.cat === "공지" ? null : result.data.cat); setTitle(result.data.title); setBody(result.data.body); setReady(true);
      });
      return;
    }
    const draft = readDraft(localStorage.getItem(BOARD_DRAFT_KEY));
    // 쓰던 글 채우기는 effect 가 끝난 뒤에(상태는 비동기로만 바뀜).
    void Promise.resolve().then(() => {
      if (draft) { setCat(draft.cat); setTitle(draft.title); setBody(draft.body); setSavedAt(draft.at); }
      setReady(true);
    });
  }, [db, editId, me.status]);

  // 쓰던 글 저장(새 글만, 0.6초 쉬면).
  useEffect(() => {
    if (!ready || editId) return;
    const timer = window.setTimeout(() => {
      if (!cat && !title && !body) { localStorage.removeItem(BOARD_DRAFT_KEY); setSavedAt(null); return; }
      const at = Date.now();
      try { localStorage.setItem(BOARD_DRAFT_KEY, JSON.stringify({ cat, title, body, at })); setSavedAt(at); } catch { /* 저장 칸이 꽉 차도 쓰기는 그대로 */ }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [cat, title, body, ready, editId]);

  useEffect(() => { if (me.status === "incomplete") window.location.replace(me.redirect); }, [me]);

  if (me.status === "loading") return <Skeleton lines={8} label="불러오는 중" className="bd-skel" />;
  if (me.status === "incomplete") return <Skeleton lines={8} label="불러오는 중" className="bd-skel" />;
  if (me.status === "guest") return (
    <div className="bd" data-copy="empty">
      <EmptyState title="글은 회원만" action={<Button variant="primary" onClick={() => openLogin("글을 쓰려면")}>로그인</Button>} />
    </div>
  );
  if (!ready) return <Skeleton lines={8} label="불러오는 중" className="bd-skel" />;

  const submit = async (): Promise<void> => {
    if (!db || busy) return;
    if (!cat) { setError({ field: "cat", text: "말머리 고르기" }); return; }
    const problem = postProblem({ cat, title, body });
    if (problem) {
      const t = title.trim().replace(/\s+/g, " ");
      setError(chars(t) < BOARD_LIMITS.titleMin || chars(t) > BOARD_LIMITS.titleMax ? { field: "title", text: `제목 ${BOARD_LIMITS.titleMin}~${BOARD_LIMITS.titleMax}자` } : { field: "body", text: `본문 1~${BOARD_LIMITS.bodyMax.toLocaleString("ko-KR")}자` });
      return;
    }
    setBusy(true);
    setError(null);
    const check = await boardTextOk(db, title.trim(), body.trim());
    if (check.ok && !check.data.ok) { setBusy(false); setError({ field: check.data.field, text: "다시 써 주세요" }); return; }
    const result = editId ? await updateBoardPost(db, editId, { cat, title, body }) : await createBoardPost(db, { cat, title, body });
    setBusy(false);
    if (!result.ok) {
      if (result.error.code === "RULES_REQUIRED" || result.error.code === "COMMUNITY_RULES_REQUIRED") { setRulesOpen(true); return; }
      if (result.error.code === "AUTH_REQUIRED") { openLogin("글을 쓰려면"); return; }
      setError({ field: null, text: boardErrorText(result.error, "post") });
      return;
    }
    if (!editId) localStorage.removeItem(BOARD_DRAFT_KEY);
    if (result.data.warning) toast(result.data.warning);
    window.location.href = boardPostHref(result.data.id);
  };

  const titleLen = chars(title);
  const bodyLen = chars(body);
  return (
    <form className="bd bd-write" data-board-write="" onSubmit={(event) => { event.preventDefault(); void submit(); }} aria-labelledby="bd-write-h">
      <div className="bd-bar">
        <A className="bd-back bd-icbtn" href={editId ? boardPostHref(editId) : "/board/"} aria-label="닫기"><IconClose size={22} /></A>
        <h1 id="bd-write-h">{editId ? "글 고치기" : "글쓰기"}</h1>
        <Button type="submit" variant="primary" size="sm" busy={busy} icon={<IcPen size={16} />}>올리기</Button>
      </div>
      {error && !error.field && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}

      <fieldset className="bd-field">
        <legend>말머리</legend>
        <div className="bd-catpick" role="radiogroup" aria-label="말머리" aria-invalid={error?.field === "cat" || undefined}>
          {BOARD_CATS.map((item) => (
            <button key={item} type="button" role="radio" aria-checked={cat === item} className="bd-catbtn" onClick={() => { setCat(item); if (error?.field === "cat") setError(null); }}>
              <CatChip cat={item} />
            </button>
          ))}
        </div>
        {error?.field === "cat" && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}
      </fieldset>

      <div className="bd-field">
        <label htmlFor="bd-title">제목 <small className="bd-len" aria-hidden="true">{titleLen}/{BOARD_LIMITS.titleMax}</small></label>
        <input id="bd-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={BOARD_LIMITS.titleMax} aria-invalid={error?.field === "title" || undefined} autoComplete="off" />
        {error?.field === "title" && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}
      </div>
      <div className="bd-field">
        <label htmlFor="bd-body">본문 <small className="bd-len" aria-hidden="true">{bodyLen}/{BOARD_LIMITS.bodyMax.toLocaleString("ko-KR")}</small></label>
        <textarea id="bd-body" value={body} onChange={(event) => setBody(event.target.value)} maxLength={BOARD_LIMITS.bodyMax} rows={10} aria-invalid={error?.field === "body" || undefined} />
        {error?.field === "body" && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}
      </div>
      {!editId && savedAt && <p className="bd-saved" aria-live="polite">쓴 글 저장</p>}
      <RulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} onAgree={async () => {
        if (!db) return;
        if (await agreeBoardRules(db)) { setRulesOpen(false); await submit(); } else toast("잠시 뒤 다시");
      }} />
    </form>
  );
}
