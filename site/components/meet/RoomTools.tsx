"use client";
// 방장 화면 세 가지(보드 PcChat 4~6): 톡방 정보 편집(방장) · 내보낸 사람 · 해제(방장·부방장) · 방장 활동 기록(멤버 모두, 행동마다 신고 → 운영팀).
// 로그인 회원은 서버(update_room_settings · list_room_bans · lift_room_ban · get_room_action_log · report_room_action), 손님은 미리 보기(이 화면 안에서만).
import { useCallback, useEffect, useState } from "react";
import { Modal, buttonClass, toast } from "@/components/ui";
import { PACE_CHOICES } from "@/data/meet-preview";
import { MASK_NAMES, maskContacts } from "@/data/meet-mask";
import { REGIONS, SIDO_NAMES } from "@/data/regions";
import {
  KICK_REASONS, ROOM_ACTION_REPORT_REASONS, ROOM_RULE_LINES, ROOM_RULE_MAX, getRoomActionLog, liftBan, listRoomBans, reportRoomAction, roomSettingsProblem, updateRoomSettings,
  type LiveDb, type RoomActionLine, type RoomActionReportReason, type RoomBan, type RoomSettingsInput,
} from "@/lib/live";
import { IcCheck, IcExit, IcFlag, IcLock, IcPin, IcShield, IcUsers } from "./parts";

const KST = 9 * 3_600_000;
/** "12월 5일 오후 9:10" */
export function stampWord(iso: string) {
  const at = new Date(Date.parse(iso) + KST);
  const hour = at.getUTCHours();
  return `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일 ${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(at.getUTCMinutes()).padStart(2, "0")}`;
}
const dayOnly = (iso: string) => { const at = new Date(Date.parse(iso) + KST); return `${at.getUTCMonth() + 1}월 ${at.getUTCDate()}일`; };
const ROLE_WORD: Record<string, string> = { leader: "방장", co_leader: "부방장", member: "멤버", admin: "운영팀", system: "자동", former: "전 멤버" };
const kickLabel = (key: string) => KICK_REASONS.find((item) => item.key === key)?.label ?? "기타";

// ── 1. 톡방 정보 편집 ──
export type RoomSettingsValue = RoomSettingsInput;
export function RoomSettingsModal({ open, onClose, roomId, initial, db, onSaved }: {
  open: boolean; onClose: () => void; roomId: string; initial: RoomSettingsValue; db: LiveDb | null; onSaved: (value: RoomSettingsValue, changed: string[]) => void;
}) {
  const [value, setValue] = useState<RoomSettingsValue>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastKey, setLastKey] = useState("");
  // 열 때마다 지금 값으로 다시(렌더 중 비교 — effect 안 setState 대신).
  const key = `${open}:${roomId}`;
  if (key !== lastKey) { setLastKey(key); if (open) { setValue({ ...initial, rules: [...initial.rules, "", "", ""].slice(0, ROOM_RULE_LINES) }); setError(""); } }
  const masked = [...new Set([...maskContacts(value.description).kinds, ...maskContacts(value.title).kinds, ...value.rules.flatMap((rule) => maskContacts(rule).kinds)])];
  const problem = roomSettingsProblem(value);
  const rules = value.rules.map((rule) => rule.trim()).filter(Boolean);
  const save = async () => {
    if (problem || busy) return;
    if (!db) {
      const changed = [value.title !== initial.title && "이름", value.description !== initial.description && "소개", value.regionCode !== initial.regionCode && "지역", value.paceLabel !== initial.paceLabel && "페이스 조", rules.join("\n") !== initial.rules.join("\n") && "규칙"].filter(Boolean) as string[];
      onSaved({ ...value, rules }, changed);
      toast(changed.length ? `저장 · ${changed.join(" · ")} · 미리 보기` : "바뀐 것 없음");
      onClose();
      return;
    }
    setBusy(true);
    setError("");
    const result = await updateRoomSettings(db, roomId, value);
    setBusy(false);
    if (!result.ok) { setError(result.error.text); return; }
    onSaved({ ...value, rules }, result.data.changed);
    toast(result.data.changed.length ? `저장 · ${result.data.changed.join(" · ")}${result.data.masked ? " · 연락처 가림" : ""}` : "바뀐 것 없음");
    onClose();
  };
  const sidoOf = (code: string | null) => REGIONS.find((region) => region.key === code)?.sido ?? null;
  return (
    <Modal open={open} onClose={onClose} title="톡방 정보 편집" wide labelledBy="rt-set-title">
      <form className="rt-set" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <div className="rt-col">
          <label className="ui-field">
            <span className="ui-label">방 이름 <small>{value.title.trim().length}/30</small></span>
            <input className="ui-input" value={value.title} maxLength={30} onChange={(event) => setValue({ ...value, title: event.target.value })} />
          </label>
          <label className="ui-field">
            <span className="ui-label">소개 <small>300자 · 연락처 자동 가림</small></span>
            <textarea className="ui-textarea" rows={3} value={value.description} maxLength={300} onChange={(event) => setValue({ ...value, description: event.target.value })} />
          </label>
          {masked.length > 0 && <p className="rt-warn" role="status"><IcShield size={14} />연락처는 톡방 안에서만 · 저장 때 가림 · {masked.map((kind) => MASK_NAMES[kind]).join("·")}</p>}
          <label className="ui-field">
            <span className="ui-label">지역</span>
            <select className="ui-input" value={value.regionCode ?? ""} onChange={(event) => setValue({ ...value, regionCode: event.target.value || null })}>
              {!value.regionCode && <option value="">지역 고르기</option>}
              {SIDO_NAMES.map((sido) => (
                <optgroup key={sido} label={sido}>
                  {REGIONS.filter((region) => region.sido === sido).map((region) => <option key={region.key} value={region.key}>{region.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          {value.regionCode && sidoOf(value.regionCode) !== sidoOf(initial.regionCode) && initial.regionCode && <p className="rt-note">시·도가 바뀌면 추천 톡방 지역도 바뀜</p>}
          <fieldset className="rt-fs">
            <legend className="ui-label">페이스 조</legend>
            <div className="rt-chips" role="radiogroup" aria-label="페이스 조">
              {PACE_CHOICES.map((pace) => <button key={pace} type="button" role="radio" aria-checked={value.paceLabel === pace} className="mt-fchip rt-pace num" onClick={() => setValue({ ...value, paceLabel: pace })}>{pace}</button>)}
              <button type="button" role="radio" aria-checked={!value.paceLabel} className="mt-fchip" onClick={() => setValue({ ...value, paceLabel: null })}>정하지 않음</button>
            </div>
          </fieldset>
        </div>
        <div className="rt-col">
          <fieldset className="rt-fs">
            <legend className="ui-label">들어오기 규칙 3줄 <small>줄마다 {ROOM_RULE_MAX}자</small></legend>
            <ol className="rt-rules">
              {value.rules.map((rule, index) => (
                <li key={index}>
                  <span className="rt-n" aria-hidden="true">{index + 1}</span>
                  <input className="ui-input" aria-label={`규칙 ${index + 1}줄`} value={rule} maxLength={ROOM_RULE_MAX} placeholder={["예: 정모 10분 전 도착", "예: 페이스 조 지키기", "예: 사진은 동의 뒤"][index]} onChange={(event) => setValue({ ...value, rules: value.rules.map((item, i) => (i === index ? event.target.value : item)) })} />
                  <small className="num">{rule.trim().length}/{ROOM_RULE_MAX}</small>
                </li>
              ))}
            </ol>
          </fieldset>
          <div className="rt-join" aria-label="새 멤버에게 보이는 모습">
            <p className="rt-join-h"><b>{value.title.trim() || "방 이름"}</b><small>{[value.regionCode, value.paceLabel && `페이스 ${value.paceLabel}`].filter(Boolean).join(" · ") || "지역·페이스 없음"}</small></p>
            {rules.length ? <ol className="rt-join-list">{rules.map((rule, index) => <li key={index}><span className="rt-n" aria-hidden="true">{index + 1}</span>{rule}</li>)}</ol> : <p className="rt-note">방 규칙 없음 · 기본 규칙만</p>}
          </div>
          {(error || problem) && <p className="mt-create-block" role="alert">{error || problem}</p>}
          <div className="mc-rep-acts">
            <button type="button" className={buttonClass({ size: "lg" })} onClick={onClose}>취소</button>
            <button type="submit" className="ui-btn ui-btn--primary ui-btn--lg" disabled={Boolean(problem) || busy}>{busy ? "저장 중" : "저장"}</button>
          </div>
          <p className="rt-note">방장만 · 바꾸면 활동 기록에 남음</p>
        </div>
      </form>
    </Modal>
  );
}

// ── 2. 내보낸 사람 · 해제 ──
export function BanListModal({ open, onClose, roomId, db, preview, onLifted }: {
  open: boolean; onClose: () => void; roomId: string; db: LiveDb | null; preview: RoomBan[]; onLifted?: (ban: RoomBan) => void;
}) {
  const [rows, setRows] = useState<RoomBan[] | null>(null);
  const [error, setError] = useState("");
  const [ask, setAsk] = useState<RoomBan | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewRows, setPreviewRows] = useState(preview);
  const load = useCallback(async () => {
    if (!db) return;
    const result = await listRoomBans(db, roomId);
    if (!result.ok) { setError(result.error.text); return; }
    setError("");
    setRows(result.data);
  }, [db, roomId]);
  useEffect(() => {
    if (!open || !db) return;
    let alive = true;
    void listRoomBans(db, roomId).then((result) => { if (!alive) return; if (result.ok) { setRows(result.data); setError(""); } else setError(result.error.text); });
    return () => { alive = false; };
  }, [open, db, roomId]);
  const list = db ? rows ?? [] : previewRows;
  const lift = async (ban: RoomBan) => {
    setBusy(true);
    if (db) {
      const result = await liftBan(db, roomId, ban.userId);
      setBusy(false);
      if (!result.ok) { toast(result.error.text); return; }
      await load();
    } else {
      setBusy(false);
      setPreviewRows((prev) => prev.map((row) => (row.userId === ban.userId ? { ...row, liftedAt: new Date().toISOString(), liftedBy: "나" } : row)));
    }
    setAsk(null);
    toast(`해제 · ${ban.nickname}님 다시 들어오기 가능`);
    onLifted?.(ban);
  };
  return (
    <Modal open={open} onClose={() => { setAsk(null); onClose(); }} title="내보낸 사람" wide labelledBy="rt-ban-title">
      <div className="rt-ban">
        <p className="rt-note"><IcLock size={14} />방장 · 부방장만 · 사유는 멤버에게 안 보임{!db && " · 미리 보기"}</p>
        {error && <p className="mt-create-block" role="alert">{error}</p>}
        {db && rows === null && !error && <p className="rt-note" role="status">불러오는 중</p>}
        {list.length === 0 && (db ? rows !== null : true) ? <p className="rt-empty"><IcUsers size={18} />내보낸 사람 없음</p> : (
          <div className="rt-tblwrap">
            <table className="rt-tbl">
              <thead><tr><th scope="col">사람</th><th scope="col">사유</th><th scope="col">내보낸 때</th><th scope="col">내보낸 사람</th><th scope="col"><span className="sr-only">해제</span></th></tr></thead>
              <tbody>
                {list.map((ban) => (
                  <tr key={ban.userId} data-off={ban.liftedAt ? "" : undefined}>
                    <td><b>{ban.nickname}</b></td>
                    <td><span className="rt-rs">{kickLabel(ban.reason)}</span></td>
                    <td>{stampWord(ban.createdAt)}</td>
                    <td>{ban.bannedBy ?? "운영팀"} <small>{ROLE_WORD[ban.bannedByRole] ?? ""}</small></td>
                    <td className="rt-end">{ban.liftedAt ? <span className="rt-done"><IcCheck size={13} strokeWidth={2.6} />{dayOnly(ban.liftedAt)} 해제함</span> : <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setAsk(ban)} aria-label={`${ban.nickname} 해제`}>해제</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {ask && (
          <div className="rt-ask" role="alertdialog" aria-labelledby="rt-ask-t">
            <span><b id="rt-ask-t">{ask.nickname}님 해제</b><small>다시 들어오기 가능 · 활동 기록에 남음</small></span>
            <span className="row">
              <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setAsk(null)}>취소</button>
              <button type="button" className={buttonClass({ size: "sm", variant: "dark" })} disabled={busy} onClick={() => void lift(ask)}>해제</button>
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ── 3. 방장 활동 기록 · 신고 ──
const FILTERS: { key: string; label: string; actions: string[] }[] = [
  { key: "all", label: "전체", actions: [] },
  { key: "kick", label: "내보내기", actions: ["kick", "unban"] },
  { key: "mute", label: "말 막기", actions: ["mute", "unmute"] },
  { key: "pin", label: "공지", actions: ["pin", "unpin"] },
  { key: "edit", label: "설정", actions: ["edit_info", "close_notice", "close_cancel", "close", "open", "pause"] },
  { key: "lead", label: "방장 넘김", actions: ["transfer", "auto_transfer", "admin_revoke", "co_leader_add", "co_leader_remove"] },
];
export function actionSentence(line: Pick<RoomActionLine, "action" | "actorNickname" | "targetNickname" | "detail">) {
  const a = line.actorNickname ?? "운영팀";
  const t = line.targetNickname ?? "멤버";
  switch (line.action) {
    case "kick": return `${a}님이 ${t}님을 내보냈어요`;
    case "unban": return `${a}님이 ${t}님 내보내기 해제`;
    case "mute": return `${a}님이 ${t}님 말 막기 ${line.detail === "1h" ? "1시간" : "1일"}`;
    case "unmute": return `${a}님이 ${t}님 말 막기 풂`;
    case "pin": return `${a}님이 공지를 고정했어요`;
    case "unpin": return `${a}님이 공지 고정을 풀었어요`;
    case "co_leader_add": return `${a}님이 ${t}님 부방장 지정`;
    case "co_leader_remove": return `${a}님이 ${t}님 부방장 해제`;
    case "transfer": return `${a}님이 ${t}님에게 방장 넘김`;
    case "auto_transfer": return `방장 자동 넘김 · ${t}님`;
    case "admin_revoke": return "운영팀이 방장 권한 회수";
    case "edit_info": return `${a}님이 방 정보를 바꿨어요`;
    case "close_notice": return `${a}님이 방 닫기 예고`;
    case "close_cancel": return `${a}님이 방 닫기 예고 취소`;
    case "close": return "방 닫힘";
    case "open": return "3명 모여 대화 시작";
    case "pause": return "3명 미만 · 대화 멈춤";
    default: return `${a}님 방 관리`;
  }
}
const ICON_KIND: Record<string, string> = { kick: "k", unban: "k", mute: "m", unmute: "m", pin: "s", unpin: "s", edit_info: "s", transfer: "l", auto_transfer: "l", admin_revoke: "l", co_leader_add: "l", co_leader_remove: "l" };
function LogIcon({ action }: { action: string }) {
  const kind = ICON_KIND[action] ?? "";
  return <span className="rt-ic" data-k={kind || undefined}>{kind === "k" ? <IcExit size={16} /> : kind === "m" ? <IcLock size={16} /> : kind === "l" ? <IcUsers size={16} /> : action === "pin" || action === "unpin" ? <IcPin size={16} /> : <IcShield size={16} />}</span>;
}
function subLine(line: RoomActionLine) {
  const parts = [stampWord(line.createdAt), ROLE_WORD[line.actorRole] ?? ""];
  if (line.action === "edit_info" && line.detail) parts.push(line.detail);
  if (line.action === "close" && line.detail) parts.push(line.detail === "recruit_timeout" ? "7일 안 3명 안 됨" : "닫기 예고 끝");
  return parts.filter(Boolean).join(" · ");
}

export function LogList({ lines, onReport, reasons }: { lines: RoomActionLine[]; onReport: (line: RoomActionLine) => void; reasons: boolean }) {
  return (
    <ul className="rt-log">
      {lines.map((line) => (
        <li key={line.id}>
          <LogIcon action={line.action} />
          <span className="rt-lt"><b>{actionSentence(line)}</b><small>{subLine(line)}{reasons && line.reason && line.action === "kick" && <em> · 사유 {kickLabel(line.reason)}</em>}</small></span>
          {line.reported ? <span className="rt-repd">신고함</span> : line.reportable ? <button type="button" className="rt-rep" onClick={() => onReport(line)} aria-label={`신고: ${actionSentence(line)}`}><IcFlag size={13} />신고</button> : <span />}
        </li>
      ))}
    </ul>
  );
}

export function ActionLog({ roomId, db, isManager, preview, reloadKey, onReport }: {
  roomId: string; db: LiveDb | null; isManager: boolean; preview: RoomActionLine[]; reloadKey: number; onReport: (line: RoomActionLine) => void;
}) {
  const [rows, setRows] = useState<RoomActionLine[] | null>(null);
  const [error, setError] = useState("");
  const [full, setFull] = useState(false);
  const [filter, setFilter] = useState("all");
  useEffect(() => {
    if (!db) return;
    let alive = true;
    void getRoomActionLog(db, roomId, { limit: 50 }).then((result) => { if (!alive) return; if (result.ok) { setRows(result.data); setError(""); } else setError(result.error.text); });
    return () => { alive = false; };
  }, [db, roomId, reloadKey]);
  const lines = db ? rows ?? [] : preview;
  const picked = FILTERS.find((item) => item.key === filter)!;
  const filtered = picked.actions.length ? lines.filter((line) => picked.actions.includes(line.action)) : lines;
  return (
    <section className="mc-isec" aria-labelledby="mc-i-log">
      <div className="mc-isec-head"><h3 id="mc-i-log">방장 활동 기록</h3><small className="mc-isec-meta">멤버 모두{!db && " · 미리 보기"}</small></div>
      {error && <p className="rt-note" role="alert">{error}</p>}
      {db && rows === null && !error && <p className="rt-note" role="status">불러오는 중</p>}
      {lines.length === 0 && (rows !== null || !db) ? <p className="rt-note">기록 없음</p> : <LogList lines={lines.slice(0, 3)} onReport={onReport} reasons={isManager} />}
      {lines.length > 0 && <button type="button" className={`${buttonClass({ size: "sm", block: true })} rt-more`} onClick={() => setFull(true)}>전체 보기 · {lines.length}개</button>}
      <Modal open={full} onClose={() => setFull(false)} title="방장 활동 기록" wide labelledBy="rt-log-title">
        <div className="rt-logfull">
          <p className="rt-note">멤버 모두 · 사유는 방장만 · 행동마다 신고 → 운영팀</p>
          <div className="rt-chips" role="group" aria-label="기록 거르기">
            {FILTERS.map((item) => <button key={item.key} type="button" className="mt-fchip" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label}</button>)}
          </div>
          {filtered.length ? <LogList lines={filtered} onReport={(line) => { setFull(false); onReport(line); }} reasons={isManager} /> : <p className="rt-empty">이 칸 기록 없음</p>}
        </div>
      </Modal>
    </section>
  );
}

export function ReportActionModal({ target, onClose, db, onDone }: { target: { id: string; sentence: string; when: string } | null; onClose: () => void; db: LiveDb | null; onDone?: (id: string) => void }) {
  const [reason, setReason] = useState<RoomActionReportReason | "">("");
  const [detail, setDetail] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);
  if ((target?.id ?? null) !== lastId) { setLastId(target?.id ?? null); setReason(""); setDetail(""); setStep(1); setError(""); }
  const send = async () => {
    if (!target || !reason) return;
    if (db) {
      setBusy(true);
      const result = await reportRoomAction(db, target.id, reason, detail);
      setBusy(false);
      if (!result.ok) { setError(result.error.text); return; }
    }
    setStep(2);
    onDone?.(target.id);
  };
  return (
    <Modal open={Boolean(target)} onClose={onClose} title={step === 2 ? "신고했어요" : "방장 행동 신고"} labelledBy="rt-rep-title">
      {target && step === 1 && (
        <div className="mc-rep">
          <p className="mc-rep-target"><IcFlag size={18} /><span><b>{target.sentence}</b><small>{target.when}</small></span></p>
          <fieldset className="mc-reasons">
            <legend>어떤 점이 문제인가요?</legend>
            {ROOM_ACTION_REPORT_REASONS.map((item) => (
              <label key={item.key} className="mc-reason"><input type="radio" name="rt-rep" checked={reason === item.key} onChange={() => setReason(item.key)} /><span>{item.label}</span></label>
            ))}
          </fieldset>
          <label className="ui-label" htmlFor="rt-rep-detail">자세한 내용 · 선택 <small>{detail.length}/500</small></label>
          <textarea id="rt-rep-detail" className="ui-textarea" rows={3} maxLength={500} value={detail} onChange={(event) => setDetail(event.target.value)} />
          {error && <p className="mt-create-block" role="alert">{error}</p>}
          <p className="mc-limit-pm">운영팀으로 · 신고자 비공개 · 확인되면 방장 권한 회수</p>
          <div className="mc-rep-acts">
            <button type="button" className={buttonClass({ size: "lg" })} onClick={onClose}>취소</button>
            <button type="button" className="ui-btn ui-btn--primary ui-btn--lg" disabled={!reason || busy} onClick={() => void send()}>신고 보내기</button>
          </div>
        </div>
      )}
      {target && step === 2 && (
        <div className="mc-rep">
          <p className="mc-rep-done"><span className="mc-rep-ok"><IcCheck size={26} strokeWidth={2.6} /></span><b>운영팀 검토 뒤 결과 알림</b><small>신고자 비공개</small></p>
          <ol className="mc-rep-steps"><li data-on>접수</li><li>운영팀 검토</li><li>결과 알림</li></ol>
          {!db && <p className="mc-rep-note">미리 보기 · 실제 접수 없음</p>}
          <button type="button" className="ui-btn ui-btn--primary ui-btn--block ui-btn--lg" onClick={onClose}>확인</button>
        </div>
      )}
    </Modal>
  );
}

// ── 미리 보기 자료(손님 · 예시 러너 피리가 방장인 "합정 새벽 크루") ──
// 시각은 이야기 날짜(12월 5일 밤) 기준으로 고정하고 미리 보기 시계의 offset(날수)만큼 민다 — 지금 시각을 쓰지 않음.
const PREVIEW_NOW = Date.parse("2026-12-05T12:00:00Z");
export function previewBans(offsetDays = 0): RoomBan[] {
  const now = PREVIEW_NOW + offsetDays * 86_400_000;
  const iso = (days: number) => new Date(now - days * 86_400_000).toISOString();
  return [
    { userId: "pv-1", nickname: "러닝마켓", reason: "ad", bannedBy: "피리", bannedByRole: "leader", createdAt: iso(1), liftedAt: null, liftedBy: null },
    { userId: "pv-2", nickname: "빠른토끼", reason: "contact_request", bannedBy: "연남새벽", bannedByRole: "co_leader", createdAt: iso(8), liftedAt: null, liftedBy: null },
    { userId: "pv-3", nickname: "늦잠러너", reason: "rule_violation", bannedBy: "피리", bannedByRole: "leader", createdAt: iso(16), liftedAt: iso(5), liftedBy: "피리" },
  ];
}
export function previewLog(leader: string, me: string, offsetDays = 0): RoomActionLine[] {
  const now = PREVIEW_NOW + offsetDays * 86_400_000;
  const iso = (hours: number) => new Date(now - hours * 3_600_000).toISOString();
  const line = (id: string, action: string, actor: string, role: string, target: string | null, hours: number, extra: Partial<RoomActionLine> = {}): RoomActionLine =>
    ({ id, action, actorNickname: actor, actorRole: role, targetNickname: target, reason: null, detail: null, createdAt: iso(hours), reportable: actor !== me, reported: false, ...extra });
  return [
    line("pl-1", "kick", leader, "leader", "러닝마켓", 22, { reason: "ad" }),
    line("pl-2", "pin", leader, "leader", null, 46),
    line("pl-3", "mute", "연남새벽", "co_leader", "빠른토끼", 70, { detail: "1d" }),
    line("pl-4", "edit_info", leader, "leader", null, 96, { detail: "소개 · 페이스 조" }),
    line("pl-5", "co_leader_add", leader, "leader", "연남새벽", 150),
  ];
}
