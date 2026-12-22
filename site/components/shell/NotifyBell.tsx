"use client";
// 윗줄 알림 종 + 알림 패널(보드 PcTop "알림 패널"). 회원(서버 값 있는 빌드): 내 알림(list_my_notifications) · 안 읽은 점 · 모두 읽음 · 누르면 읽음.
// 손님·서버 없는 빌드: 같은 패널에 예시 알림(미리 보기 표시, 점 없음). 알림 종류: 정모 알림 · 새 멤버 · 크루방 열림 · 닫힘 예고 · 제재 · 이의 신청 결과 · 장소 요청 결과.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useMemberView } from "@/components/auth/member";
import { useLiveDb } from "@/components/meet/live-db";
import { UtilIcon } from "@/components/nav-icons";
import {
  NOTIFY_TABS, agoWordOf, countUnreadNotifications, listNotifications, markAllNotificationsRead, markNotificationsRead, notificationView,
  type LiveDb, type LiveNotification, type NotifyGroup, type NotifyIcon,
} from "@/lib/live";
import "./notify.css";

const ICON: Record<NotifyIcon, React.ReactNode> = {
  cal: <><rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M8 3.5v4M16 3.5v4M4 10.5h16" /></>,
  users: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20c.7-3.2 3-5 6-5s5.3 1.8 6 5M15 15c2.5 0 4.5 1.5 5.5 4.5" /></>,
  chat: <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.8V16H6.5A2.5 2.5 0 0 1 4 13.5z" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>,
  pin: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.4" /></>,
  scale: <path d="M12 4v16M5 20h14M6 8h12M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z" />,
  shield: <path d="M12 3.5l7 2.7v5.3c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6.2z" />,
};
function Glyph({ name, size = 18 }: { name: NotifyIcon; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICON[name]}</svg>;
}

/** 손님 미리 보기 알림(예시 러너 피리 이야기 안). 시각은 지금 기준. */
function previewItems(now: number): LiveNotification[] {
  const iso = (ms: number) => new Date(now + ms).toISOString();
  const H = 3_600_000;
  const tomorrow7 = (() => { const k = new Date(now + 9 * H + 24 * H); return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 7 - 9, 0)).toISOString(); })();
  return [
    { id: 6, kind: "meetup_reminder", refId: "p1", payload: { title: "망원 토요 새벽런", starts_at: tomorrow7, place: "망원한강공원" }, createdAt: iso(-1 * H), readAt: null },
    { id: 5, kind: "room_opened", refId: "hapjeong-dawn", payload: { title: "합정 새벽 크루" }, createdAt: iso(-3 * H), readAt: null },
    { id: 4, kind: "room_member_joined", refId: "hapjeong-dawn", payload: { title: "합정 새벽 크루", nickname: "한결", members: 4 }, createdAt: iso(-5 * H), readAt: null },
    { id: 3, kind: "room_recruit_expiring", refId: "p2", payload: { title: "합정 저녁런", close_at: iso(46 * H), members: 2 }, createdAt: iso(-26 * H), readAt: iso(-20 * H) },
    { id: 2, kind: "place_request_result", refId: "p3", payload: { approved: true, name: "성미산 둘레길" }, createdAt: iso(-50 * H), readAt: iso(-40 * H) },
    { id: 1, kind: "appeal_result", refId: "p4", payload: { accepted: true, kind: "temp" }, createdAt: iso(-74 * H), readAt: iso(-70 * H) },
  ];
}

/** 내 알림 창구(회원 · 서버 있는 빌드만, 아니면 null). 종 · 폰 머리줄 프로필 점 · "나" 알림 줄이 같이 쓴다. */
export function useNotifyDb(): LiveDb | null {
  const view = useMemberView();
  const liveDb = useLiveDb();
  return view.status === "member" && liveDb ? liveDb : null;
}

/** 안 읽은 알림 수(처음 한 번 + 1분마다, 화면이 숨으면 쉼). 손님 · 서버 없는 빌드는 0. */
export function useUnreadCount(db: LiveDb | null): [number, (next: number | ((value: number) => number)) => void] {
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    const tick = () => { if (document.visibilityState === "visible") void countUnreadNotifications(db).then((result) => { if (alive && result.ok) setUnread(result.data); }); };
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [db]);
  return [db ? unread : 0, setUnread];
}

const kstDay = (ms: number) => Math.floor((ms + 9 * 3_600_000) / 86_400_000);
/** 오늘 · 이번 주(7일 안) · 그 전(시안 2판 FrameA). 빈 묶음은 뺌. */
function dayGroups<T extends { item: LiveNotification }>(rows: readonly T[], now: number) {
  const ago = (row: T) => kstDay(now) - kstDay(Date.parse(row.item.createdAt));
  return [{ name: "오늘", rows: rows.filter((row) => ago(row) <= 0) }, { name: "이번 주", rows: rows.filter((row) => ago(row) > 0 && ago(row) < 7) }, { name: "그 전", rows: rows.filter((row) => ago(row) >= 7) }].filter((group) => group.rows.length > 0);
}

/** variant "row" = "나" 화면(폰) 알림 줄(⑲ 62-2 — 폰 머리줄에는 종이 없고 프로필 점만). 펼친 창은 같다. */
export function NotifyBell({ variant = "bell" }: { variant?: "bell" | "row" }) {
  const db = useNotifyDb();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<LiveNotification[] | null>(null);
  const [unread, setUnread] = useUnreadCount(db);
  const [tab, setTab] = useState<"all" | NotifyGroup>("all");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [now, setNow] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const load = useCallback(async () => {
    setNow(Date.now());
    if (!db) { setItems((prev) => prev ?? previewItems(Date.now())); return; }
    setState("loading");
    const result = await listNotifications(db, { limit: 30 });
    if (!result.ok) { setState("error"); return; }
    setItems(result.data);
    setUnread(result.data.filter((item) => !item.readAt).length);
    setState("idle");
  }, [db, setUnread]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void load();
  };
  useEffect(() => { if (open) headRef.current?.focus(); }, [open]);
  // 바깥 누름 · Esc 로 닫기
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); bellRef.current?.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const readAll = async () => {
    if (!items) return;
    const stamp = new Date().toISOString();
    if (db) {
      const result = await markAllNotificationsRead(db);
      if (!result.ok) { setState("error"); return; }
    }
    setItems(items.map((item) => (item.readAt ? item : { ...item, readAt: stamp })));
    setUnread(0);
  };
  const readOne = (item: LiveNotification) => {
    if (item.readAt) return;
    if (db) void markNotificationsRead(db, [item.id]);
    setUnread((value) => Math.max(0, value - 1));
  };

  const shown = (items ?? []).map((item) => ({ item, view: notificationView(item, now) })).filter(({ view: v }) => tab === "all" || v.group === tab);
  const newCount = (items ?? []).filter((item) => !item.readAt).length;
  const dot = db ? unread > 0 : false;
  const preview = !db;

  return (
    <div className={variant === "row" ? "nb nb--row" : "nb"} ref={rootRef}>
      {variant === "row" ? (
        <button ref={bellRef} type="button" className="nb-row" aria-label={dot ? `알림 · 새 알림 ${unread}개` : "알림"} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={toggle}>
          <span className="nb-row-ic"><UtilIcon name="bell" size={22} /></span>
          <b>알림</b>
          {dot && <span className="nb-row-n num" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
          <UtilIcon name="chev" size={20} />
        </button>
      ) : (
        <button ref={bellRef} type="button" className="sh-bell" aria-label={dot ? `알림 · 새 알림 ${unread}개` : "알림"} title="알림" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={toggle}>
          <UtilIcon name="bell" size={19} />
          {dot && <i className="nb-dot" aria-hidden="true" />}
        </button>
      )}
      {open && (
        <div className="nb-panel" id={panelId} role="dialog" aria-labelledby={`${panelId}-h`}>
          <div className="nb-hd">
            <button type="button" className="nb-back" aria-label="알림 닫기" onClick={() => { setOpen(false); bellRef.current?.focus(); }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
            <h2 id={`${panelId}-h`} tabIndex={-1} ref={headRef}>알림</h2>
            {newCount > 0 && <span className="nb-n">새 알림 {newCount}</span>}
            {preview && <span className="nb-pv">미리 보기</span>}
            {(items?.length ?? 0) > 0 && <button type="button" className="nb-all" onClick={() => void readAll()} disabled={newCount === 0}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>모두 읽음</button>}
          </div>
          {(items?.length ?? 0) > 0 && (
            <div className="nb-tabs" role="group" aria-label="알림 거르기">
              {NOTIFY_TABS.map((item) => <button key={item.key} type="button" aria-pressed={tab === item.key} onClick={() => setTab(item.key)}>{item.label}</button>)}
            </div>
          )}
          {state === "loading" && !items && <p className="nb-empty" role="status">불러오는 중</p>}
          {state === "error" && <p className="nb-empty" role="alert">연결 끊김 · <button type="button" className="nb-retry" onClick={() => void load()}>다시</button></p>}
          {items && items.length === 0 && <p className="nb-empty"><span className="nb-eic"><UtilIcon name="bell" size={22} /></span>새 알림 없음</p>}
          {items && items.length > 0 && shown.length === 0 && <p className="nb-empty">이 칸 알림 없음</p>}
          {shown.length > 0 && (
            <div className="nb-list">
              {dayGroups(shown, now).map((group) => (
                <section key={group.name} aria-label={group.name}>
                  <h3 className="nb-day">{group.name}</h3>
                  <ul>
                    {group.rows.map(({ item, view: v }) => (
                      <li key={item.id} data-unread={!item.readAt || undefined}>
                        <a href={v.href} onClick={() => readOne(item)}>
                          <span className="nb-ic" data-tone={v.tone}><Glyph name={v.icon} /></span>
                          <span className="nb-t"><b>{v.title}</b>{v.sub && <small>{v.sub}</small>}</span>
                          <time dateTime={item.createdAt}>{agoWordOf(item.createdAt, now)}{!item.readAt && <><i className="nb-ud" aria-hidden="true" /><span className="sr-only">안 읽음</span></>}</time>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
          <div className="nb-ft"><span>{preview ? "로그인하면 내 알림" : "읽은 알림 90일 뒤 정리"}</span><a href="/meet/">모임으로</a></div>
        </div>
      )}
    </div>
  );
}
