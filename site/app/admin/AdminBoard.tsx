"use client";
// 운영 화면(보드 PcAdmin). 숨은 주소 /admin/ · 메뉴에 없음 · 검색 제외. 서버 is_admin() 이 참인 로그인 운영자에게만 그린다(서버 함수도 다시 확인).
// ① 장소 요청 승인(종류·좌표 고쳐서) · 거절(사유 필수) ② 신고함(우선순위 · 확정 = 온도·제재 · 기각) ③ 제재 · 이의 신청 ④ 한도(plan_limits) · 스위치.
// PC 전용(1024 이상)이라 촘촘하게. 좁은 화면은 표가 옆으로 밀림(가로 스크롤 칸).
import { useCallback, useEffect, useState } from "react";
import { useMemberView } from "@/components/auth/member";
import { useLiveDb } from "@/components/meet/live";
import { PinPicker } from "@/components/meet/PinPicker";
import { toast } from "@/components/ui";
import type { LiveDb } from "@/lib/live";
import {
  ADMIN_PLACE_CATEGORIES, adminSpace, listUiErrors, MEET_FLAGS, SPACE_LIMIT, REJECT_REASONS, REPORT_TYPE_LABEL, SANCTION_STAGES, SEVERITIES, STAGE_LABEL,
  approvePlaceRequest, categoryLabel, checkAdmin, coordProblem, decideAppeal, decideReport, liftSanction, listMeetFlags, listPlaceRequests, listPlanLimits,
  listReports, listSanctions, rejectPlaceRequest, setMeetFlag, setPlanLimit,
  type AdminReport, type AdminSanction, type PlaceRequestStatus, type PlanLimit, type Severity,
  type AdminSpace,
} from "@/lib/live/admin";

const KST = 9 * 3_600_000;
const stamp = (iso: string | null) => {
  if (!iso) return "—";
  const at = new Date(Date.parse(iso) + KST);
  return `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일 ${String(at.getUTCHours()).padStart(2, "0")}:${String(at.getUTCMinutes()).padStart(2, "0")}`;
};
const day = (iso: string | null) => { if (!iso) return "—"; const at = new Date(Date.parse(iso) + KST); return `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일`; };

type Gate = "checking" | "guest" | "no-server" | "denied" | "admin";

export function AdminBoard() {
  const view = useMemberView();
  const liveDb = useLiveDb();
  const [admin, setAdmin] = useState<{ db: LiveDb; ok: boolean } | null>(null);
  useEffect(() => {
    if (view.status !== "member" || !liveDb) return;
    let alive = true;
    void checkAdmin(liveDb).then((ok) => { if (alive) setAdmin({ db: liveDb, ok }); });
    return () => { alive = false; };
  }, [view.status, liveDb]);
  const gate: Gate = view.status === "guest" ? "guest"
    : view.status !== "member" || liveDb === undefined ? "checking"
    : !liveDb ? "no-server"
    : !admin || admin.db !== liveDb ? "checking"
    : admin.ok ? "admin" : "denied";

  return (
    <div className="ad">
      <header className="ad-top">
        <span className="ad-brand">로봄 운영</span>
        {gate === "admin" && <span className="ad-role">관리자</span>}
        <span className="ad-who">{gate === "admin" ? "is_admin 확인 · 모든 결정 감사 기록" : "운영자 전용"}</span>
        <a className="ad-out" href="/today/">사이트로</a>
      </header>
      {gate === "admin" && liveDb ? <AdminBody db={liveDb} /> : (
        <main id="main" className="ad-gate">
          <h1>운영 화면</h1>
          {gate === "checking" && <p role="status">확인 중</p>}
          {gate === "guest" && <p>운영자 로그인 필요 · <a href="/login/?next=%2Fadmin%2F">로그인</a></p>}
          {gate === "no-server" && <p>서버 연결 준비 중</p>}
          {gate === "denied" && <p role="alert">운영자만 · 권한 없음</p>}
        </main>
      )}
    </div>
  );
}

function AdminBody({ db }: { db: LiveDb }) {
  const [counts, setCounts] = useState({ place: 0, report: 0, sanction: 0 });
  const setCount = useCallback((key: "place" | "report" | "sanction", n: number) => setCounts((prev) => (prev[key] === n ? prev : { ...prev, [key]: n })), []);
  return (
    <>
      <nav className="ad-tabs" aria-label="운영 메뉴">
        <a href="#ad-place">장소 요청<em>{counts.place}</em></a>
        <a href="#ad-report">신고함<em>{counts.report}</em></a>
        <a href="#ad-sanction">제재<em>{counts.sanction}</em></a>
        <a href="#ad-limit">한도 · 스위치</a>
      </nav>
      <main id="main" className="ad-wrap">
        <h1 className="sr-only">로봄 운영 화면</h1>
        <PlaceRequests db={db} onCount={(n) => setCount("place", n)} />
        <Reports db={db} onCount={(n) => setCount("report", n)} />
        <Sanctions db={db} onCount={(n) => setCount("sanction", n)} />
        <Limits db={db} />
        <UiErrors db={db} />
      </main>
    </>
  );
}

function useList<T>(load: () => Promise<{ ok: true; data: T[] } | { ok: false; error: { text: string } }>, deps: unknown[]) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    void load().then((result) => { if (!alive) return; if (result.ok) { setRows(result.data); setError(""); } else setError(result.error.text); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { rows, error, reload: () => setTick((n) => n + 1) };
}

// ── 화면 오류(지난 7일 · 많은 것부터) ──
function UiErrors({ db }: { db: LiveDb }) {
  const { rows } = useList(() => listUiErrors(db), [db]);
  const [space, setSpace] = useState<AdminSpace | null>(null);
  useEffect(() => { let on = true; void adminSpace(db).then((r) => { if (on && r.ok) setSpace(r.data); }); return () => { on = false; }; }, [db]);
  if (!rows) return null;
  const full = (used: number, limit: number) => { const p = Math.round((used / limit) * 100); return <b>{Math.round(used / 1024 ** 2)}MB({p}%{p >= 70 ? " · 곧 참" : ""})</b>; };
  return (
    <section className="ad-sec" id="ad-errors" aria-labelledby="ad-errors-h">
      <div className="ad-sh"><h2 id="ad-errors-h">화면 오류</h2><small>7일 · {rows.length}가지</small></div>
      {space && <p className="ad-note">사진 {space.files}장 {full(space.photo, SPACE_LIMIT.photo)}, DB {full(space.db, SPACE_LIMIT.db)}</p>}
      {rows.length === 0 ? <p className="ad-note">오류 없음</p> : (
        <table className="ad-tbl">
          <thead><tr><th>수</th><th>종류</th><th>자리</th><th>화면</th><th>기기</th><th>판</th></tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={`${row.kind}${row.place}${row.screen}${row.build}${row.device}`}><td>{row.n}</td><td>{row.kind}</td><td><code>{row.place}</code></td><td>{row.screen}</td><td>{row.device}</td><td>{row.build}</td></tr>
          ))}</tbody>
        </table>
      )}
    </section>
  );
}

// ── ① 장소 요청 ──
function PlaceRequests({ db, onCount }: { db: LiveDb; onCount: (n: number) => void }) {
  const [status, setStatus] = useState<PlaceRequestStatus>("PENDING");
  const { rows, error, reload } = useList(() => listPlaceRequests(db, status), [db, status]);
  const [selId, setSelId] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id: string; name: string; category: string; lat: number; lng: number } | null>(null);
  const [reason, setReason] = useState<string>(REJECT_REASONS[0]);
  const [busy, setBusy] = useState(false);
  const list = rows ?? [];
  useEffect(() => { if (status === "PENDING" && rows) onCount(rows.length); }, [rows, status, onCount]);
  const sel = list.find((row) => row.id === selId) ?? (status === "PENDING" ? list[0] : undefined);
  const form = sel && edit?.id === sel.id ? edit : sel ? { id: sel.id, name: sel.name, category: sel.category, lat: sel.lat, lng: sel.lon } : null;
  const coord = form ? coordProblem(form.lat, form.lng) : null;
  const approve = async () => {
    if (!sel || !form || coord) return;
    setBusy(true);
    const result = await approvePlaceRequest(db, sel.id, { name: form.name, category: form.category, lat: form.lat, lon: form.lng });
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    toast(`승인 · ${form.name} · 정모 장소 · 알림 보냄`);
    setSelId(null); setEdit(null); reload();
  };
  const reject = async () => {
    if (!sel) return;
    setBusy(true);
    const result = await rejectPlaceRequest(db, sel.id, reason);
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    toast(`거절 · ${sel.name} · 사유 알림`);
    setSelId(null); setEdit(null); reload();
  };
  return (
    <section className="ad-sec" id="ad-place" aria-labelledby="ad-place-h">
      <div className="ad-sh"><h2 id="ad-place-h">장소 요청</h2><small>{status === "PENDING" ? `검토 대기 ${list.length} · 오래된 순` : "최근 순"}</small>
        <div className="ad-chips" role="group" aria-label="요청 상태">{(["PENDING", "APPROVED", "REJECTED"] as const).map((key) => <button key={key} type="button" aria-pressed={status === key} onClick={() => { setStatus(key); setSelId(null); setEdit(null); }}>{key === "PENDING" ? "검토 대기" : key === "APPROVED" ? "승인" : "거절"}</button>)}</div>
      </div>
      {error && <p className="ad-err" role="alert">{error}</p>}
      <div className="ad-body">
        <div className="ad-tw">
          <table className="ad-tbl">
            <thead><tr><th scope="col">장소 이름</th><th scope="col">종류</th><th scope="col">좌표</th><th scope="col">동네</th><th scope="col">메모</th><th scope="col">보낸 사람</th><th scope="col">받은 때</th></tr></thead>
            <tbody>
              {list.map((row) => (
                <tr key={row.id} data-sel={sel?.id === row.id || undefined}>
                  <td><button type="button" className="ad-rowbtn" onClick={() => { setSelId(row.id); setEdit(null); }} aria-pressed={sel?.id === row.id}>{row.name}</button></td>
                  <td><span className="ad-k">{categoryLabel(row.category)}</span></td>
                  <td className="ad-mono">{row.lat.toFixed(4)}, {row.lon.toFixed(4)}</td>
                  <td>{row.regionCode ?? "—"}</td>
                  <td className="ad-dim ad-cut">{row.note || (row.sourceUrl ? "링크 있음" : "—")}</td>
                  <td>{row.nickname}{row.userPending > 1 && <small className="ad-dim"> · 대기 {row.userPending}</small>}</td>
                  <td className="ad-dim">{stamp(row.createdAt)}</td>
                </tr>
              ))}
              {rows && list.length === 0 && <tr><td colSpan={7} className="ad-none">{status === "PENDING" ? "검토 대기 없음" : "없음"}</td></tr>}
            </tbody>
          </table>
        </div>
        {sel && form && (
          <div className="ad-det" aria-label="고른 요청">
            <h3>{sel.name}</h3>
            <p className="ad-sub">{sel.nickname} · {stamp(sel.createdAt)} · {sel.status === "PENDING" ? `검토 대기 ${sel.userPending}` : sel.status === "APPROVED" ? `승인 ${day(sel.decidedAt)}` : `거절 · ${sel.decisionNote ?? ""}`}</p>
            {sel.note && <p className="ad-quote">{sel.note}</p>}
            <PinPicker value={{ lat: form.lat, lng: form.lng }} onChange={(point) => setEdit({ ...form, lat: point.lat, lng: point.lng })} label="승인할 자리" />
            {sel.sourceUrl && <a className="ad-link" href={sel.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">보낸 지도 링크</a>}
            {sel.status === "PENDING" && (
              <>
                <label className="ad-fl">이름 <small>고쳐서 승인 가능</small><input className="ad-in" value={form.name} maxLength={60} onChange={(event) => setEdit({ ...form, name: event.target.value })} /></label>
                <div className="ad-fl">종류</div>
                <div className="ad-chips ad-chips--wrap" role="radiogroup" aria-label="장소 종류">{ADMIN_PLACE_CATEGORIES.map((item) => <button key={item.key} type="button" role="radio" aria-checked={form.category === item.key} onClick={() => setEdit({ ...form, category: item.key })}>{item.label}</button>)}</div>
                <div className="ad-two">
                  <label className="ad-fl">위도<input className="ad-in ad-mono" inputMode="decimal" value={form.lat} onChange={(event) => setEdit({ ...form, lat: Number(event.target.value) })} /></label>
                  <label className="ad-fl">경도<input className="ad-in ad-mono" inputMode="decimal" value={form.lng} onChange={(event) => setEdit({ ...form, lng: Number(event.target.value) })} /></label>
                </div>
                {coord && <p className="ad-err" role="alert">{coord}</p>}
                <div className="ad-acts"><span className="ad-dim">승인 → 정모 장소 · 알림</span><button type="button" className="ad-btn ad-btn--go" disabled={busy || Boolean(coord) || form.name.trim().length < 2} onClick={() => void approve()}>승인</button></div>
                <div className="ad-fl">거절 사유 <small>필수 · 요청한 사람에게 알림</small></div>
                <div className="ad-chips ad-chips--wrap" role="radiogroup" aria-label="거절 사유">{REJECT_REASONS.map((item) => <button key={item} type="button" role="radio" aria-checked={reason === item} onClick={() => setReason(item)}>{item}</button>)}</div>
                <div className="ad-acts"><span /><button type="button" className="ad-btn ad-btn--no" disabled={busy} onClick={() => void reject()}>거절</button></div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

// ── ② 신고함 ──
function Reports({ db, onCount }: { db: LiveDb; onCount: (n: number) => void }) {
  const { rows, error, reload } = useList(() => listReports(db), [db]);
  const [selKey, setSelKey] = useState<string | null>(null);
  const [severity, setSeverity] = useState<Severity | null>(null);
  const [stage, setStage] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [revoke, setRevoke] = useState(false);
  const [busy, setBusy] = useState(false);
  const list = rows ?? [];
  useEffect(() => { if (rows) onCount(rows.length); }, [rows, onCount]);
  const keyOf = (row: AdminReport) => `${row.targetType}:${row.targetId}`;
  const sel = list.find((row) => keyOf(row) === selKey) ?? list[0];
  const pick = (row: AdminReport) => { setSelKey(keyOf(row)); setSeverity(null); setStage(null); setNote(""); setRevoke(false); };
  const decide = async (confirm: boolean) => {
    if (!sel) return;
    setBusy(true);
    const result = await decideReport(db, { targetType: sel.targetType, targetId: sel.targetId, confirm, severity, stage, note, revokeLeader: revoke });
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    toast(confirm ? `신고 확정${result.data.sanctionId ? " · 제재" : ""}${result.data.newLeader ? " · 방장 회수" : ""}` : "기각 · 가린 말 되살림");
    setSelKey(null); setSeverity(null); setStage(null); setNote(""); setRevoke(false); reload();
  };
  return (
    <section className="ad-sec" id="ad-report" aria-labelledby="ad-report-h">
      <div className="ad-sh"><h2 id="ad-report-h">신고함</h2><small>우선순위 · 회비 요구 10 · 방장 행동 5</small></div>
      {error && <p className="ad-err" role="alert">{error}</p>}
      <div className="ad-body">
        <div className="ad-tw">
          <table className="ad-tbl">
            <thead><tr><th scope="col">우선</th><th scope="col">사유</th><th scope="col">종류</th><th scope="col">톡방 · 대상</th><th scope="col">내용</th><th scope="col">신고</th><th scope="col">받은 때</th></tr></thead>
            <tbody>
              {list.map((row) => (
                <tr key={keyOf(row)} data-sel={sel && keyOf(sel) === keyOf(row) || undefined}>
                  <td><span className="ad-pr" data-p={row.priority >= 10 ? "10" : row.priority >= 5 ? "5" : "0"}>{row.priority}</span></td>
                  <td><button type="button" className="ad-rowbtn" onClick={() => pick(row)} aria-pressed={sel ? keyOf(sel) === keyOf(row) : false}>{row.reason || "신고"}</button></td>
                  <td>{REPORT_TYPE_LABEL[row.targetType] ?? row.targetType}</td>
                  <td>{[row.roomTitle, row.targetNickname].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="ad-dim ad-cut">{row.preview || "—"}</td>
                  <td>{row.reportCount}</td>
                  <td className="ad-dim">{stamp(row.createdAt)}</td>
                </tr>
              ))}
              {rows && list.length === 0 && <tr><td colSpan={7} className="ad-none">열린 신고 없음</td></tr>}
            </tbody>
          </table>
        </div>
        {sel && (
          <div className="ad-det" aria-label="고른 신고">
            <h3>{sel.reason || "신고"} · {sel.targetNickname ?? "대상"}</h3>
            <p className="ad-sub">{[REPORT_TYPE_LABEL[sel.targetType], sel.roomTitle, stamp(sel.createdAt), `신고 ${sel.reportCount}명`].filter(Boolean).join(" · ")}{sel.status === "QUARANTINED" && " · 자동 가림 중"}</p>
            {sel.preview && <p className="ad-quote">{sel.preview}</p>}
            <div className="ad-fl">신고 확정 세기</div>
            <div className="ad-sev" role="radiogroup" aria-label="확정 세기">{SEVERITIES.map((item) => <button key={item.key} type="button" role="radio" aria-checked={severity === item.key} onClick={() => setSeverity(item.key)}>{item.label}<small>{item.delta}</small></button>)}</div>
            <div className="ad-fl">제재 <small>아주 무거움은 최소 7일</small></div>
            <div className="ad-chips ad-chips--wrap" role="radiogroup" aria-label="제재 단계">{SANCTION_STAGES.map((item) => <button key={String(item.stage)} type="button" role="radio" aria-checked={stage === item.stage} onClick={() => setStage(item.stage)}>{item.label}</button>)}</div>
            {sel.targetType === "ROOM_ACTION" && <label className="ad-ck"><input type="checkbox" checked={revoke} onChange={(event) => setRevoke(event.target.checked)} />확정하면 방장 권한 회수</label>}
            <label className="ad-fl">메모 <small>선택 · 200자</small><input className="ad-in" value={note} maxLength={200} onChange={(event) => setNote(event.target.value)} /></label>
            <div className="ad-acts"><button type="button" className="ad-btn" disabled={busy} onClick={() => void decide(false)}>기각</button><button type="button" className="ad-btn ad-btn--dark" disabled={busy || !severity} onClick={() => void decide(true)}>신고 확정</button></div>
          </div>
        )}
      </div>
    </section>
  );
}

// ── ③ 제재 · 이의 신청 ──
function Sanctions({ db, onCount }: { db: LiveDb; onCount: (n: number) => void }) {
  const [active, setActive] = useState(true);
  const { rows, error, reload } = useList(() => listSanctions(db, active), [db, active]);
  const [ask, setAsk] = useState<AdminSanction | null>(null);
  const [busy, setBusy] = useState(false);
  const list = rows ?? [];
  useEffect(() => { if (active && rows) onCount(rows.length); }, [rows, active, onCount]);
  const appeal = list.find((row) => row.appealStatus === "OPEN" && row.appealId);
  const lift = async (row: AdminSanction) => {
    setBusy(true);
    const result = await liftSanction(db, row.id, "운영자 풂");
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    toast(`제재 풂 · ${row.nickname}`);
    setAsk(null); reload();
  };
  const answer = async (row: AdminSanction, accept: boolean) => {
    if (!row.appealId) return;
    setBusy(true);
    const result = await decideAppeal(db, row.appealId, accept);
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    toast(accept ? "이의 신청 받아들임 · 제재 풂" : "이의 신청 거절");
    reload();
  };
  return (
    <section className="ad-sec" id="ad-sanction" aria-labelledby="ad-sanction-h">
      <div className="ad-sh"><h2 id="ad-sanction-h">제재</h2><small>경고 → 1일 → 3일 → 7일 → 30일 → 영구</small>
        <div className="ad-chips" role="group" aria-label="제재 보기"><button type="button" aria-pressed={active} onClick={() => setActive(true)}>진행 중</button><button type="button" aria-pressed={!active} onClick={() => setActive(false)}>최근 90일</button></div>
      </div>
      {error && <p className="ad-err" role="alert">{error}</p>}
      <div className="ad-body">
        <div className="ad-tw">
          <table className="ad-tbl">
            <thead><tr><th scope="col">사람</th><th scope="col">단계</th><th scope="col">사유</th><th scope="col">시작</th><th scope="col">끝</th><th scope="col">이의 신청</th><th scope="col"><span className="sr-only">풀기</span></th></tr></thead>
            <tbody>
              {list.map((row) => (
                <tr key={row.id}>
                  <td>{row.nickname}</td>
                  <td><span className="ad-k" data-tone={row.stage >= 3 ? "r" : row.stage === 0 ? "n" : "a"}>{STAGE_LABEL[row.stage] ?? row.stage}</span></td>
                  <td className="ad-cut">{row.reason}</td>
                  <td className="ad-dim">{day(row.startsAt)}</td>
                  <td className="ad-dim">{row.liftedAt ? `${day(row.liftedAt)} 풂` : row.endsAt ? day(row.endsAt) : "영구"}</td>
                  <td>{row.appealStatus === "OPEN" ? "대기" : row.appealStatus === "ACCEPTED" ? "받아들임" : row.appealStatus === "REJECTED" ? "거절" : "없음"}</td>
                  <td className="ad-end">{!row.liftedAt && row.stage > 0 && <button type="button" className="ad-btn ad-btn--xs" onClick={() => setAsk(row)}>풀기</button>}</td>
                </tr>
              ))}
              {rows && list.length === 0 && <tr><td colSpan={7} className="ad-none">진행 중 제재 없음</td></tr>}
            </tbody>
          </table>
          {ask && <div className="ad-ask" role="alertdialog" aria-label="제재 풀기"><b>{ask.nickname} · {STAGE_LABEL[ask.stage]} 풀기</b><span className="ad-dim">기록 남음</span><button type="button" className="ad-btn" onClick={() => setAsk(null)}>취소</button><button type="button" className="ad-btn ad-btn--dark" disabled={busy} onClick={() => void lift(ask)}>풀기</button></div>}
        </div>
        {appeal && (
          <div className="ad-det" aria-label="이의 신청">
            <h3>이의 신청 · {appeal.nickname}</h3>
            <p className="ad-sub">{STAGE_LABEL[appeal.stage]} 제재 · {day(appeal.startsAt)} · 1번만</p>
            {appeal.appealBody && <p className="ad-quote">{appeal.appealBody}</p>}
            <div className="ad-acts"><button type="button" className="ad-btn" disabled={busy} onClick={() => void answer(appeal, false)}>거절</button><button type="button" className="ad-btn ad-btn--dark" disabled={busy} onClick={() => void answer(appeal, true)}>받아들임 · 제재 풀기</button></div>
            <p className="ad-note">받아들이면 같은 신고로 내린 온도도 되돌림 · 결과 알림</p>
          </div>
        )}
      </div>
    </section>
  );
}

// ── ④ 한도 · 스위치 ──
function Limits({ db }: { db: LiveDb }) {
  const { rows, error, reload } = useList(() => listPlanLimits(db), [db]);
  const [flags, setFlags] = useState<Record<string, boolean> | null>(null);
  const [draft, setDraft] = useState<Record<string, { free: string; pass: string; unlimited: boolean }>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    void listMeetFlags(db).then((result) => { if (alive && result.ok) setFlags(result.data); });
    return () => { alive = false; };
  }, [db]);
  const valueOf = (row: PlanLimit) => draft[row.key] ?? { free: row.free === null ? "" : String(row.free), pass: row.pass === null ? "" : String(row.pass), unlimited: row.pass === null };
  const changed = (row: PlanLimit) => { const v = valueOf(row); const pass = v.unlimited ? null : v.pass === "" ? null : Number(v.pass); const free = v.free === "" ? null : Number(v.free); return free !== row.free || pass !== row.pass; };
  const save = async (row: PlanLimit) => {
    const v = valueOf(row);
    setBusy(true);
    const result = await setPlanLimit(db, row.key, v.free === "" ? null : Number(v.free), v.unlimited || v.pass === "" ? null : Number(v.pass));
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    toast(`저장 · ${row.label}`);
    setDraft((prev) => { const next = { ...prev }; delete next[row.key]; return next; });
    reload();
  };
  const flip = async (key: string) => {
    if (!flags) return;
    const next = !flags[key];
    setBusy(true);
    const result = await setMeetFlag(db, key, next);
    setBusy(false);
    if (!result.ok) { toast(result.error.text); return; }
    setFlags({ ...flags, [key]: next });
    toast(`${MEET_FLAGS.find((flag) => flag.key === key)?.title} ${next ? "켬" : "끔"}`);
  };
  return (
    <section className="ad-sec" id="ad-limit" aria-labelledby="ad-limit-h">
      <div className="ad-sh"><h2 id="ad-limit-h">한도 · 스위치</h2><small>배포 없이 바로 · 바꾸면 기록 남음</small></div>
      {error && <p className="ad-err" role="alert">{error}</p>}
      <div className="ad-grid2">
        <div className="ad-tw">
          <table className="ad-tbl ad-lim">
            <thead><tr><th scope="col">항목</th><th scope="col">plan_limits 키</th><th scope="col">무료</th><th scope="col">프리미엄</th><th scope="col">무제한</th><th scope="col"><span className="sr-only">저장</span></th></tr></thead>
            <tbody>
              {(rows ?? []).map((row) => {
                const v = valueOf(row);
                const set = (patch: Partial<typeof v>) => setDraft((prev) => ({ ...prev, [row.key]: { ...v, ...patch } }));
                return (
                  <tr key={row.key}>
                    <td>{row.label}</td>
                    <td className="ad-mono">{row.key}</td>
                    <td><input className="ad-num" inputMode="numeric" aria-label={`${row.label} 무료`} value={v.free} onChange={(event) => set({ free: event.target.value.replace(/\D/g, "") })} /></td>
                    <td><input className="ad-num" inputMode="numeric" aria-label={`${row.label} 프리미엄`} value={v.unlimited ? "" : v.pass} placeholder={v.unlimited ? "무제한" : ""} disabled={v.unlimited} onChange={(event) => set({ pass: event.target.value.replace(/\D/g, "") })} /></td>
                    <td><label className="ad-ck"><input type="checkbox" checked={v.unlimited} onChange={(event) => set({ unlimited: event.target.checked })} /><span className="sr-only">{row.label} 프리미엄 </span>무제한</label></td>
                    <td className="ad-end">{changed(row) && <button type="button" className="ad-btn ad-btn--xs ad-btn--dark" disabled={busy} onClick={() => void save(row)}>저장</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="ad-note">사전 체험 = 무료 숫자 · 무제한 = null</p>
        </div>
        <div className="ad-flags">
          {MEET_FLAGS.filter((flag) => !flags || flag.key in flags).map((flag) => (
            <div key={flag.key} className="ad-flag">
              <span><b>{flag.title} <code>{flag.key}</code></b><small>{flag.detail}</small></span>
              <button type="button" role="switch" className="ad-sw" aria-checked={Boolean(flags?.[flag.key])} aria-label={flag.title} disabled={!flags || busy} onClick={() => void flip(flag.key)}><i />{flags?.[flag.key] ? "켜짐" : "꺼짐"}</button>
            </div>
          ))}
          <p className="ad-note">처음엔 모두 꺼짐 · 사람이 모이면 켬</p>
        </div>
      </div>
    </section>
  );
}
