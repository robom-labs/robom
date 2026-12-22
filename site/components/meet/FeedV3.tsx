"use client";
// 시안 2판 MeetD 피드: 카드(사람 · 날짜 · 큰 km · 시간 · 페이스 · 작은 길 그림 · 좋아요) · 내 글 ⋯ 고치기/지우기 ·
// [피드에 올리기] 판(내 기록 카드 · 한마디 · 공개 모두/모임/나만 · 올리기).
// 미리 보기 판이라 올린 글은 이 화면에만 있어요(서버 피드가 열리기 전까지 저장하지 않음). 길 그림은 좌표가 아닌 모양만(글 id로 그린 선).
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/ui";
import { Scene, sceneOf } from "@/components/meet/Scene";
import { useUnits } from "@/lib/prefs/display";
import { LOG_EVENT, LOG_STORAGE_KEY, kindOf, parseLog } from "@/lib/records/quick";

export type FeedPost = { id: string; who: string; when: string; km: number; sec: number; text: string; likes: number; mine?: boolean; open?: Open; comments?: { who: string; text: string }[] };
type Open = "all" | "crew" | "me";
const OPEN_NAME: Record<Open, string> = { all: "모두", crew: "모임", me: "나만" };

const clock = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};
const paceOf = (km: number, sec: number) => (km > 0 ? clock(sec / km) : "0:00");

/** 작은 길 그림: 글 id 로 정한 고리 모양 하나(실제 좌표 없음). */
function routeOf(seed: string) {
  let h = 7;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return (h % 1000) / 1000; };
  const n = 7;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = 24 + rnd() * 8;
    return [60 + Math.cos(a) * r * 1.5, 40 + Math.sin(a) * r * 0.8] as const;
  });
  const list = rnd() > 0.5 ? pts.slice(0, n - 2) : [...pts, pts[0]];
  // 꼭짓점 사이 가운데를 지나는 부드러운 곡선(Q).
  const f = (v: number) => v.toFixed(1);
  let line = `M${f(list[0][0])} ${f(list[0][1])}`;
  for (let i = 1; i < list.length - 1; i += 1) line += ` Q${f(list[i][0])} ${f(list[i][1])} ${f((list[i][0] + list[i + 1][0]) / 2)} ${f((list[i][1] + list[i + 1][1]) / 2)}`;
  line += ` L${f(list[list.length - 1][0])} ${f(list[list.length - 1][1])}`;
  return { line, a: list[0], b: list[list.length - 1] };
}
function RouteArt({ seed }: { seed: string }) {
  const d = useMemo(() => routeOf(seed), [seed]);
  return (
    <svg className="f3-route" viewBox="0 0 120 80" aria-hidden="true">
      <rect width="120" height="80" rx="12" className="f3-route-bg" />
      <path d="M0 22h120M0 58h120M34 0v80M88 0v80" className="f3-route-road" />
      <path d={d.line} className="f3-route-line" />
      <circle cx={d.a[0]} cy={d.a[1]} r="3.4" className="f3-route-dot" />
      <circle cx={d.b[0]} cy={d.b[1]} r="3.4" className="f3-route-end" />
    </svg>
  );
}

const Heart = ({ on }: { on: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" /></svg>
);

/** 내 기록 하나(이 기기의 가장 최근 러닝) — 없으면 예시 러너의 기록. */
const logRaw = () => { try { return window.localStorage.getItem(LOG_STORAGE_KEY); } catch { return null; } };
const logListen = (on: () => void) => { window.addEventListener(LOG_EVENT, on); window.addEventListener("storage", on); return () => { window.removeEventListener(LOG_EVENT, on); window.removeEventListener("storage", on); }; };
function useMyRun(fallback: { km: number; sec: number; when: string }) {
  const raw = useSyncExternalStore(logListen, logRaw, () => null);
  return useMemo(() => {
    const last = parseLog(raw).filter((item) => kindOf(item) === "run" && item.km > 0 && item.sec > 0).sort((a, b) => b.date.localeCompare(a.date))[0];
    return last ? { km: last.km, sec: last.sec, when: `${+last.date.slice(5, 7)}월 ${+last.date.slice(8, 10)}일` } : fallback;
  }, [raw, fallback]);
}

export function FeedV3({ posts: start, me, myRun }: { posts: FeedPost[]; me: string; myRun: { km: number; sec: number; when: string } }) {
  const units = useUnits();
  const [posts, setPosts] = useState(start);
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  const [menu, setMenu] = useState<string | null>(null);
  const [write, setWrite] = useState<{ id: string | null; text: string; open: Open } | null>(null);
  const [undo, setUndo] = useState<FeedPost[] | null>(null);
  // 피드 댓글(시안 2판 새 기능): 펼친 글 하나 · 쓴 댓글은 이 화면에서만(피드 글과 같음).
  const [talk, setTalk] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const run = useMyRun(myRun);
  useEffect(() => { if (!undo) return; const id = window.setTimeout(() => setUndo(null), 5000); return () => window.clearTimeout(id); }, [undo]);

  const save = () => {
    if (!write) return;
    const text = write.text.trim().slice(0, 140);
    if (write.id) {
      setPosts((now) => now.map((post) => (post.id === write.id ? { ...post, text, open: write.open } : post)));
      toast("고쳤어요");
    } else {
      setPosts((now) => [{ id: `mine-${Date.now()}`, who: me, when: run.when, km: run.km, sec: run.sec, text, likes: 0, mine: true, open: write.open }, ...now]);
      toast("피드에 올렸어요");
    }
    setWrite(null);
  };
  const drop = (post: FeedPost) => {
    const before = posts;
    setPosts((now) => now.filter((item) => item.id !== post.id));
    setMenu(null);
    setUndo(before);
  };

  return (
    <div className="f3">
      <div className="m3-list-top">
        <span className="m3-wk">가까운 순</span>
        <button type="button" className="m3-make" onClick={() => setWrite({ id: null, text: "", open: "all" })}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>피드에 올리기
        </button>
      </div>
      <ul className="f3-list">
        {posts.map((post) => {
          const on = liked.has(post.id);
          const km = units.km(post.km);
          const pace = units.pace(paceOf(post.km, post.sec));
          return (
            <li key={post.id} className="f3-card">
              <div className="f3-top">
                <Scene i={sceneOf(post.who)} size={36} round />
                <span className="f3-who"><b>{post.who}</b><small>{post.when}{post.mine && post.open && post.open !== "all" ? ` · ${OPEN_NAME[post.open]}` : ""}</small></span>
                {post.mine && (
                  <span className="f3-more">
                    <button type="button" className="m3-dots" aria-label="내 글 더 보기" aria-expanded={menu === post.id} onClick={() => setMenu(menu === post.id ? null : post.id)}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
                    </button>
                    {menu === post.id && (
                      <span className="f3-pop" role="menu">
                        <button type="button" role="menuitem" onClick={() => { setMenu(null); setWrite({ id: post.id, text: post.text, open: post.open ?? "all" }); }}>고치기</button>
                        <button type="button" role="menuitem" onClick={() => drop(post)}>지우기</button>
                      </span>
                    )}
                  </span>
                )}
              </div>
              <div className="f3-mid">
                <div className="f3-nums">
                  <p className="f3-km"><b className="num">{km.value}</b><small>{km.unit}</small></p>
                  <p className="f3-sub num">{clock(post.sec)}<span>{pace.value}{pace.unit}</span></p>
                </div>
                <RouteArt seed={post.id} />
              </div>
              {post.text && <p className="f3-text">{post.text}</p>}
              <div className="f3-acts">
              <button type="button" className="f3-like" aria-pressed={on} onClick={() => setLiked((now) => { const next = new Set(now); if (on) next.delete(post.id); else next.add(post.id); return next; })}>
                <Heart on={on} />좋아요{post.likes + (on ? 1 : 0) > 0 && <b className="num">{post.likes + (on ? 1 : 0)}</b>}
              </button>
              <button type="button" className="f3-like f3-talk-btn" aria-expanded={talk === post.id} onClick={() => { setTalk(talk === post.id ? null : post.id); setSaid(""); }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a7.5 7.5 0 0 1-10.9 6.7L4 20l1.3-4.4A7.5 7.5 0 1 1 20 12z" /></svg>댓글{(post.comments?.length ?? 0) > 0 && <b className="num">{post.comments?.length}</b>}
              </button>
              </div>
              {talk === post.id && (
                <div className="f3-talk">
                  {(post.comments ?? []).length > 0 && (
                    <ul className="f3-talk-list">
                      {(post.comments ?? []).map((item, index) => <li key={index}><Scene i={sceneOf(item.who)} size={28} round /><span><b>{item.who}</b>{item.text}</span></li>)}
                    </ul>
                  )}
                  <form className="f3-talk-form" onSubmit={(event) => { event.preventDefault(); const text = said.trim().slice(0, 100); if (!text) return; setPosts((now) => now.map((item) => (item.id === post.id ? { ...item, comments: [...(item.comments ?? []), { who: me, text }] } : item))); setSaid(""); }}>
                    <label className="sr-only" htmlFor={`f3-talk-${post.id}`}>댓글</label>
                    <input id={`f3-talk-${post.id}`} value={said} onChange={(event) => setSaid(event.target.value)} placeholder="댓글" maxLength={100} autoComplete="off" />
                    <button type="submit" disabled={!said.trim()}>올리기</button>
                  </form>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {undo && (
        <div className="t3p-toast f3-toast" role="status"><span>지웠어요</span><button type="button" onClick={() => { setPosts(undo); setUndo(null); }}>되돌리기</button></div>
      )}
      {write && (
        <div className="f3-write-wrap">
          <form className="f3-write" role="dialog" aria-modal="true" aria-labelledby="f3-write-h" onSubmit={(event) => { event.preventDefault(); save(); }} onKeyDown={(event) => { if (event.key === "Escape") setWrite(null); }}>
            <header className="f3-write-head">
              <button type="button" className="m3-dots" aria-label="닫기" onClick={() => setWrite(null)}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
              <h2 id="f3-write-h">{write.id ? "글 고치기" : "피드에 올리기"}</h2>
            </header>
            {(() => {
              const post = write.id ? posts.find((item) => item.id === write.id) : null;
              const k = post ? post.km : run.km;
              const s = post ? post.sec : run.sec;
              const km = units.km(k);
              const pace = units.pace(paceOf(k, s));
              return (
                <div className="f3-card f3-card--rec">
                  <div className="f3-top"><Scene i={sceneOf(me)} size={36} round /><span className="f3-who"><b>{me}</b><small>{post ? post.when : run.when}</small></span></div>
                  <div className="f3-mid">
                    <div className="f3-nums">
                      <p className="f3-km"><b className="num">{km.value}</b><small>{km.unit}</small></p>
                      <p className="f3-sub num">{clock(s)}<span>{pace.value}{pace.unit}</span></p>
                    </div>
                    <RouteArt seed={write.id ?? "mine-new"} />
                  </div>
                </div>
              );
            })()}
            <label className="sr-only" htmlFor="f3-text">한마디</label>
            <textarea id="f3-text" className="f3-textarea" placeholder="한마디" maxLength={140} rows={3} value={write.text} onChange={(event) => setWrite({ ...write, text: event.target.value })} />
            <p className="f3-cap">공개</p>
            <div className="f3-open" role="radiogroup" aria-label="공개">
              {(Object.keys(OPEN_NAME) as Open[]).map((key) => (
                <button key={key} type="button" role="radio" aria-checked={write.open === key} onClick={() => setWrite({ ...write, open: key })}>{OPEN_NAME[key]}</button>
              ))}
            </div>
            <button type="submit" className="f3-go">{write.id ? "고치기" : "올리기"}</button>
          </form>
        </div>
      )}
    </div>
  );
}
