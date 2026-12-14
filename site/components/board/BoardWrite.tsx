"use client";
// ⑲ 게시판 글쓰기(62-6): 말머리(꼭 · 서버 목록) → 제목(2~60자) → 본문(1~2,000자) → [올리기]. 사진은 1.0에 없음.
// 쓰던 글은 기기에 저절로 남음(새 글만 · 올리면 지움). ?id= 면 내 글 고치기. 막는 말은 보내기 전에 서버 미리 보기(board_text_ok)로 거름.
// ⑳ 인증(20-B1 · 63-4 나): ?tag=cert 면 말머리 = 인증. ?tag=cert&from=app 이면 앱 메시지 하나(robom:cert-draft · lib/board/cert)를 받아
//   제목 = 자동 · 카드 붙음 · 커서 = 본문. 주소에는 자료 0. 로그인 전이면 초안을 이 기기에만 두고 로그인 뒤 다시 열어요.
//   제목 칸 ✕ · [자동 제목] · 카드마다 ✕ · 본문 0자도 올라감(카드가 있으면). 카드 그림은 lib/runcard 부품(RunCardView).
import { useCallback, useEffect, useRef, useState } from "react";
import { openLogin } from "@/components/auth/LoginSheet";
import { useQueryParam } from "@/components/auth/hooks";
import { IconClose, IconRefresh } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button, EmptyState, Skeleton } from "@/components/ui/ds";
import { toast } from "@/components/ui/Toast";
import { todayInKorea } from "@/lib/dates";
import {
  CERT_TAG, clearCertDraft, facesProblem, listenCertDraft, postCard, readCertDraft, saveCertDraft,
  type CertDraft, type CertParse,
} from "@/lib/board/cert";
import {
  agreeBoardRules, BOARD_CATS, BOARD_CERT_CAT, BOARD_DRAFT_KEY, BOARD_LIMITS, boardErrorText, boardPostHref, boardTextOk, boardWriteCats, certOn,
  createBoardCertPost, createBoardPost, getBoardPost, postProblem, readDraft, updateBoardCertPost, updateBoardPost,
  type BoardCat,
} from "@/lib/live/board";
import type { RunCard } from "@/lib/runcard";
import { BoardGate, CatChip, IcPen } from "./parts";
import { RulesSheet } from "./RulesSheet";
import { cardLabel, RunCardFace } from "./RunCardView";
import { useBoardCats, useBoardMe, useBoardSwitch } from "./use-board";

export function BoardWrite() {
  return <BoardGate skeleton={8}><WriteOn /></BoardGate>;
}

const chars = (text: string) => [...text].length;
const store = () => { try { return window.localStorage; } catch { return null; } };
const today = () => todayInKorea(new Date());
const nowMs = () => Date.now();
/** 붙인 카드 한 장의 면: 길 자료 있으면 길 · 여러 종목이면 묶음 · 아니면 기록 */
const thumbFace = (card: RunCard): "route" | "combo" | "record" => (card.route ? "route" : card.items.length > 1 ? "combo" : "record");

function WriteOn() {
  const { db } = useBoardSwitch();
  const me = useBoardMe();
  const editId = useQueryParam("id");
  const certTag = useQueryParam("tag") === CERT_TAG;
  const fromApp = useQueryParam("from") === "app" && certTag;
  const cats = useBoardCats(db);
  const [cat, setCat] = useState<BoardCat | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [cards, setCards] = useState<RunCard[]>([]);
  const [auto, setAuto] = useState("");
  const [certEdit, setCertEdit] = useState(false);
  const [ready, setReady] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<{ field: "cat" | "title" | "body" | null; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const started = useRef(false);
  const focused = useRef(false);
  const bodyBox = useRef<HTMLTextAreaElement>(null);
  const titleBox = useRef<HTMLInputElement>(null);
  const certAllowed = certOn(cats ?? null);
  const writeCats: BoardCat[] = cats === undefined ? [...BOARD_CATS] : boardWriteCats(cats);

  const applyCert = useCallback((draft: CertDraft | null) => {
    setCat(BOARD_CERT_CAT);
    if (!draft) return;
    setTitle(draft.title);
    setAuto(draft.autoTitle);
    setCards(draft.cards);
  }, []);

  // 앱 메시지 하나(robom:cert-draft): 받으면 이 기기에 남기고(로그인 전이어도), 글쓰기가 열려 있으면 바로 채운다.
  useEffect(() => {
    if (!fromApp || !certAllowed || editId) return;
    return listenCertDraft(window as unknown as Parameters<typeof listenCertDraft>[0], today, (result: CertParse) => {
      if (!result.ok) { if (started.current) applyCert(null); return; }
      saveCertDraft(store(), result.draft, nowMs());
      if (started.current) applyCert(result.draft);
    });
  }, [fromApp, certAllowed, editId, applyCert]);

  // 처음: 고치기면 내 글을, 인증이면 남긴 인증 초안을, 아니면 쓰던 글을 불러온다(말머리 목록을 받은 뒤).
  useEffect(() => {
    if (!db || started.current || me.status !== "member" || cats === undefined) return;
    started.current = true;
    if (editId) {
      void getBoardPost(db, editId).then((result) => {
        if (!result.ok || !result.data.mine) { setError({ field: null, text: result.ok ? "내 글만 고칠 수 있음" : boardErrorText(result.error) }); setReady(true); return; }
        const post = result.data;
        if (post.cat === BOARD_CERT_CAT) { setCertEdit(true); setCat(BOARD_CERT_CAT); setCards(post.card ? [post.card as RunCard] : []); }
        else setCat(post.cat === "공지" ? null : post.cat);
        setTitle(post.title); setBody(post.body); setReady(true);
      });
      return;
    }
    if (certTag && certOn(cats)) {
      void Promise.resolve(readCertDraft(store(), nowMs(), today())).then((draft) => { applyCert(draft); setReady(true); });
      return;
    }
    void Promise.resolve(readDraft(localStorage.getItem(BOARD_DRAFT_KEY))).then((draft) => {
      if (draft) { setCat(draft.cat); setTitle(draft.title); setBody(draft.body); setSavedAt(draft.at); }
      setReady(true);
    });
  }, [db, editId, me.status, cats, certTag, applyCert]);

  // 쓰던 글 저장(새 글만, 0.6초 쉬면). 인증 글은 카드 초안(robom:cert-draft)이 따로 남아 있어 여기 넣지 않음.
  useEffect(() => {
    if (!ready || editId || cat === BOARD_CERT_CAT) return;
    const timer = window.setTimeout(() => {
      if (!cat && !title && !body) { localStorage.removeItem(BOARD_DRAFT_KEY); setSavedAt(null); return; }
      const at = Date.now();
      try { localStorage.setItem(BOARD_DRAFT_KEY, JSON.stringify({ cat, title, body, at })); setSavedAt(at); } catch { /* 저장 칸이 꽉 차도 쓰기는 그대로 */ }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [cat, title, body, ready, editId]);

  // 인증 글: 열리면 커서 = 본문(키보드가 올라옴). 한 번만.
  useEffect(() => {
    if (!ready || cat !== BOARD_CERT_CAT || focused.current || editId) return;
    focused.current = true;
    bodyBox.current?.focus();
  }, [ready, cat, editId]);

  useEffect(() => { if (me.status === "incomplete") window.location.replace(me.redirect); }, [me]);

  if (me.status === "loading") return <Skeleton lines={8} label="불러오는 중" className="bd-skel" />;
  if (me.status === "incomplete") return <Skeleton lines={8} label="불러오는 중" className="bd-skel" />;
  if (me.status === "guest") return (
    <div className="bd" data-copy="empty" data-board-write-guest="">
      <EmptyState title="글은 회원만" action={<Button variant="primary" onClick={() => openLogin("글을 쓰려면")}>로그인</Button>} />
    </div>
  );
  if (!ready) return <Skeleton lines={8} label="불러오는 중" className="bd-skel" />;

  const isCert = cat === BOARD_CERT_CAT;
  const card = isCert ? postCard(cards) : null;
  const pickable: BoardCat[] = certEdit ? [BOARD_CERT_CAT] : writeCats.filter((item) => item !== BOARD_CERT_CAT || certAllowed);

  const submit = async (): Promise<void> => {
    if (!db || busy) return;
    if (!cat) { setError({ field: "cat", text: "말머리 고르기" }); return; }
    const t = title.trim().replace(/\s+/g, " ");
    const titleBad = chars(t) < BOARD_LIMITS.titleMin || chars(t) > BOARD_LIMITS.titleMax;
    if (isCert) {
      if (titleBad) { setError({ field: "title", text: `제목 ${BOARD_LIMITS.titleMin}~${BOARD_LIMITS.titleMax}자` }); return; }
      if (!card && !body.trim() && !certEdit) { setError({ field: "body", text: `본문 1~${BOARD_LIMITS.bodyMax.toLocaleString("ko-KR")}자` }); return; }
      // 서버와 같은 검사: 뺀 길 카드의 route 자료가 남아 있으면 보내지 않음(ROUTE_NOT_CHOSEN).
      const facesBad = card ? facesProblem(card) : null;
      if (facesBad) { setError({ field: null, text: boardErrorText({ code: facesBad, text: "" }, "post") }); return; }
    } else {
      const problem = postProblem({ cat, title, body });
      if (problem) {
        setError(titleBad ? { field: "title", text: `제목 ${BOARD_LIMITS.titleMin}~${BOARD_LIMITS.titleMax}자` } : { field: "body", text: `본문 1~${BOARD_LIMITS.bodyMax.toLocaleString("ko-KR")}자` });
        return;
      }
    }
    setBusy(true);
    setError(null);
    const check = await boardTextOk(db, title.trim(), body.trim());
    if (check.ok && !check.data.ok) { setBusy(false); setError({ field: check.data.field, text: "다시 써 주세요" }); return; }
    const result = isCert
      ? (editId ? await updateBoardCertPost(db, editId, { title, body }) : await createBoardCertPost(db, { title, body, card }))
      : editId ? await updateBoardPost(db, editId, { cat, title, body }) : await createBoardPost(db, { cat, title, body });
    setBusy(false);
    if (!result.ok) {
      if (result.error.code === "RULES_REQUIRED" || result.error.code === "COMMUNITY_RULES_REQUIRED") { setRulesOpen(true); return; }
      if (result.error.code === "AUTH_REQUIRED") { openLogin("글을 쓰려면"); return; }
      // 위치 약관 동의가 없으면 길 모양을 빼고 다시 올릴 수 있게(카드 숫자는 그대로).
      // 길 카드(route 자료가 있는 카드)를 빼요. 기록 카드가 없으면 길 카드의 숫자만 기록 카드로 남겨요.
      if (result.error.code === "ROUTE_CONSENT_REQUIRED") setCards((list) => {
        const rest = list.filter((item) => !item.route);
        if (rest.length > 0) return rest;
        return list.slice(0, 1).map((item) => { const next = { ...item }; delete next.route; return next; });
      });
      setError({ field: null, text: boardErrorText(result.error, "post") });
      return;
    }
    if (!editId) { if (isCert) clearCertDraft(store()); else localStorage.removeItem(BOARD_DRAFT_KEY); }
    if (result.data.warning) toast(result.data.warning);
    window.location.href = boardPostHref(result.data.id);
  };

  const titleLen = chars(title);
  const bodyLen = chars(body);
  const removeCard = (index: number) => {
    const next = cards.filter((_, i) => i !== index);
    setCards(next);
    const s = store();
    const kept = readCertDraft(s, nowMs(), today());
    if (kept) saveCertDraft(s, { ...kept, cards: next }, nowMs());
  };
  return (
    <form className="bd bd-write" data-board-write="" data-cert={isCert || undefined} onSubmit={(event) => { event.preventDefault(); void submit(); }} aria-labelledby="bd-write-h">
      <div className="bd-bar">
        <A className="bd-back bd-icbtn" href={editId ? boardPostHref(editId) : "/board/"} aria-label="닫기"><IconClose size={22} /></A>
        <h1 id="bd-write-h">{editId ? "글 고치기" : "글쓰기"}</h1>
        <Button type="submit" variant="primary" size="sm" busy={busy} icon={<IcPen size={16} />}>올리기</Button>
      </div>
      {error && !error.field && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}

      <fieldset className="bd-field">
        <legend>말머리</legend>
        <div className="bd-catpick" role="radiogroup" aria-label="말머리" aria-invalid={error?.field === "cat" || undefined}>
          {pickable.map((item) => (
            <button key={item} type="button" role="radio" aria-checked={cat === item} className="bd-catbtn" data-cat={item} onClick={() => { setCat(item); if (error?.field === "cat") setError(null); }}>
              <CatChip cat={item} />
            </button>
          ))}
        </div>
        {error?.field === "cat" && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}
      </fieldset>

      <div className="bd-field">
        <span className="bd-labelrow">
          <label htmlFor="bd-title">제목 <small className="bd-len" aria-hidden="true">{titleLen}/{BOARD_LIMITS.titleMax}</small></label>
          {isCert && auto && !certEdit && (
            <button type="button" className="bd-autotitle" onClick={() => { setTitle(auto); titleBox.current?.focus(); }}><IconRefresh size={16} />자동 제목</button>
          )}
        </span>
        <span className="bd-inputwrap">
          <input id="bd-title" ref={titleBox} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={BOARD_LIMITS.titleMax} aria-invalid={error?.field === "title" || undefined} autoComplete="off" />
          {isCert && title && (
            <button type="button" className="bd-icbtn bd-clear" aria-label="제목 지우기" onClick={() => { setTitle(""); titleBox.current?.focus(); }}><IconClose size={18} /></button>
          )}
        </span>
        {error?.field === "title" && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}
      </div>

      {isCert && cards.length > 0 && (
        <ul className="bd-cards" aria-label="붙인 카드" data-cert-attached={cards.length}>
          {cards.map((item, index) => (
            <li key={index} className="bd-cardthumb rc-box">
              {/* 132px 작은 카드: 감싼 칸이 그림 이름(role img) · 안의 svg 는 장식 · 12px 밑 글은 runcard.css 가 뺌 */}
              <span className="bd-cardimg" role="img" aria-label={cardLabel(item, thumbFace(item))}>
                <RunCardFace card={item} face={thumbFace(item)} decorative />
              </span>
              {!certEdit && (
                <button type="button" className="bd-cardx" aria-label={`카드 ${index + 1} 빼기`} onClick={() => removeCard(index)}><IconClose size={18} /></button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="bd-field">
        <label htmlFor="bd-body">본문 <small className="bd-len" aria-hidden="true">{bodyLen}/{BOARD_LIMITS.bodyMax.toLocaleString("ko-KR")}</small></label>
        <textarea id="bd-body" ref={bodyBox} value={body} onChange={(event) => setBody(event.target.value)} maxLength={BOARD_LIMITS.bodyMax} rows={isCert ? 4 : 10}
          placeholder={isCert ? "한마디" : undefined} aria-invalid={error?.field === "body" || undefined} />
        {error?.field === "body" && <p className="bd-err" role="alert" data-copy="error">{error.text}</p>}
      </div>
      {!editId && !isCert && savedAt && <p className="bd-saved" aria-live="polite">쓴 글 저장</p>}
      <RulesSheet open={rulesOpen} onClose={() => setRulesOpen(false)} onAgree={async () => {
        if (!db) return;
        if (await agreeBoardRules(db)) { setRulesOpen(false); await submit(); } else toast("잠시 뒤 다시");
      }} />
    </form>
  );
}
