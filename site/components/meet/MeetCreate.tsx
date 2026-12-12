"use client";
// 정모 열기 두 단계(⑮ 흐름 · ⑲ 19-M1 · REVISION_v24 §62-5 가): ① 장소 = 가운데 핀 + 장소 이름 + 눈에 띄는 것(MeetPlaceStep) ② 거리 · 페이스 조 · 2주 날짜 · 시각 · 인원 · 초보 환영.
// 최소 3명(만든 사람 포함), 출발 2시간 전까지 3명 미만이면 자동 취소. 인원 4~30명. 모이는 시각 05:00~22:00. 러닝 온도 38°부터(서버 스위치가 켜졌을 때만).
// 로그인 회원(live): create_meetup_at(핀 + 장소 이름 + 눈에 띄는 것 · 화면이 아는 시·군·구). 서버에 그 함수가 아직 없으면(운영 적용 전)
//   핀 300m 안 로봄 장소로 옛 create_meetup — 그것도 없으면 이유 한 줄. "눈에 띄는 것" 칸은 서버에 pin_hint 가 있을 때만 보임(가짜 동작 금지).
import { usePreviewClock } from "@/lib/use-preview-clock";
import { useEffect, useState } from "react";
import { Modal, buttonClass } from "@/components/ui";
import {
  DISTANCE_CHOICES, MEET_RULES, PACE_CHOICES, TIME_CHOICES, meetPreview, whenOf, type Meet,
} from "@/data/meet-preview";
import { maskContacts } from "@/data/meet-mask";
import { flagOn } from "@/data/meet-config";
import { SIDO, findRegion } from "@/data/regions";
import { createMeetup, errorText, resolvePlace } from "@/lib/live";
import { createMeetupHere, hintSupported } from "@/lib/live/meet-find";
import { clock12 } from "@/lib/meet-find";
import { useBasePoint } from "@/lib/here";
import type { LiveMeetState } from "./live";
import { MeetPlaceStep, FILL_KM, placesNear, type PlaceDraft } from "./MeetPlaceStep";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"] as const;
type Tile = { month: number; day: number; weekday: (typeof WEEK)[number]; label: string; dateKey?: string; diff?: number };

/** 진짜 오늘(한국)부터 2주 날짜 타일. */
function realTiles(): Tile[] {
  const today = Date.parse(new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10));
  return Array.from({ length: 14 }, (_, index) => {
    const at = new Date(today + index * 86_400_000);
    const weekday = WEEK[at.getUTCDay()];
    return { month: at.getUTCMonth() + 1, day: at.getUTCDate(), weekday, label: index === 0 ? "오늘" : index === 1 ? "내일" : weekday, dateKey: at.toISOString().slice(0, 10), diff: index };
  });
}

/** 미리 보기의 첫 핀: 예시 동네(마포 망원) 가운데. */
const PREVIEW_PIN = { lat: 37.5547, lng: 126.8956 };

/** live 가 있으면(로그인 회원) 서버로 연다. 없으면 미리 보기 그대로. */
export function MeetCreate({ open, onClose, onCreate, temp, live }: { open: boolean; onClose: () => void; onCreate: (meet: Meet) => void; temp: number; live?: LiveMeetState }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [openSeq, setOpenSeq] = useState(0);
  const [km, setKm] = useState<number | "custom">(5);
  const [customKm, setCustomKm] = useState("8");
  const [paces, setPaces] = useState<string[]>(["6:30"]);
  const [dateIdx, setDateIdx] = useState(1);
  const [time, setTime] = useState("07:00");
  const [customTime, setCustomTime] = useState("");
  const [cap, setCap] = useState(10);
  const [beginner, setBeginner] = useState(true);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // 첫 핀 = 기준점(62-A ③ · 동 가운데 · 시·군·구 가운데) → 없으면 가입 동네 가운데 → 미리 보기 예시 동네.
  // 지금 위치로 보는 중이면 그 점 대신 그 시·군·구 가운데(손대지 않은 핀이 내 자리를 서버로 보내지 않게 · 내 자리는 ◎ 를 눌렀을 때만).
  const base = useBasePoint();
  const baseAt = base ? (base.level === "here" ? findRegion(base.key) ?? null : base) : null;
  const home = live ? findRegion(live.me.regionKey ?? "") ?? null : null;
  const homeCenter = baseAt ?? (home ? { lat: home.lat, lng: home.lng } : live ? SIDO.find((item) => item.name === live.me.sido) ?? null : null) ?? PREVIEW_PIN;
  const [draft, setDraft] = useState<PlaceDraft>(() => ({ pin: { lat: homeCenter.lat, lng: homeCenter.lng }, name: "", hint: "", regionKey: null, dong: null, place: null }));
  // 눈에 띄는 것: 미리 보기는 보임 · 회원은 서버에 칸이 있을 때만.
  const [hintOn, setHintOn] = useState(!live);
  useEffect(() => {
    if (!open || !live) return;
    let alive = true;
    void hintSupported(live.db).then((ok) => { if (alive) setHintOn(ok); });
    return () => { alive = false; };
  }, [open, live]);
  // 열 때마다 새로: 첫 핀은 그때의 기준점(회원 자료가 늦게 와도 내 동네에서 시작). 열림이 바뀐 그 렌더에서 바로.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) { setStep(1); setError(""); }
    else {
      setDraft({ pin: { lat: homeCenter.lat, lng: homeCenter.lng }, name: "", hint: "", regionKey: null, dong: null, place: null });
      setOpenSeq((n) => n + 1);
    }
  }

  const [liveTiles] = useState(() => (live ? realTiles() : null));
  // 미리 보기 날짜 타일은 미리 보기 시계의 오늘부터 14일(meetPreview).
  const previewTiles = meetPreview(usePreviewClock()).DATE_TILES;
  const tiles: Tile[] = liveTiles ?? previewTiles;
  const placeName = draft.name.trim().replace(/\s+/g, " ");
  const tile = tiles[dateIdx];
  const pickedTime = customTime || time;
  const timeOk = pickedTime >= MEET_RULES.openFrom && pickedTime <= MEET_RULES.openTo;
  const distance = km === "custom" ? Number(customKm) : km;
  const distanceOk = Number.isFinite(distance) && distance >= 1 && distance <= 42;
  // 러닝 온도 조건은 서버 스위치 meet.create_min_temp 가 켜졌을 때만(처음엔 꺼짐).
  const tempOk = !(live ? live.eligibility?.meetMinTempOn : flagOn("meet.create_min_temp")) || temp >= MEET_RULES.tempToOpen;
  const ready = placeName.length >= 2 && tempOk && timeOk && distanceOk && paces.length > 0 && !busy;
  const preview = whenOf({ month: tile.month, day: tile.day, weekday: tile.weekday, time: pickedTime, diff: tile.diff });
  const hint = hintOn ? draft.hint.trim().replace(/\s+/g, " ") : "";
  const region = draft.regionKey ? findRegion(draft.regionKey) ?? null : null;

  const submit = async () => {
    if (!ready) return;
    const name = maskContacts(title.trim()).parts.map((part) => (part.t === "text" ? part.v : part.label)).join("") || `${tile.label === "오늘" || tile.label === "내일" ? tile.label : `${tile.weekday}요일`} ${placeName} ${distance}K`;
    const startsAt = `${tile.dateKey}T${pickedTime}:00+09:00`;
    if (live) {
      setBusy(true);
      setError("");
      // 1) 핀 + 장소 이름 + 눈에 띄는 것(create_meetup_at · 좌표는 정모 장소 · 소수 넷째 자리는 서버가 줄임)
      const at = await createMeetupHere(live.db, {
        pin: { lat: draft.pin.lat, lon: draft.pin.lng, label: placeName }, regionCode: draft.regionKey, startsAt, title: name.slice(0, 40), capacity: cap,
        description: paces.length > 1 ? `페이스 조 ${paces.join(" · ")}` : "", distanceM: Math.round(distance * 1000), paceGroups: paces, beginnerWelcome: beginner,
      }, hint || null);
      let meetupId: string | null = at.ok ? at.data.meetupId : null;
      if (!at.ok && !at.missing) { setBusy(false); setError(at.error.text); return; }
      // 2) 서버에 create_meetup_at 이 아직 없으면: 핀 300m 안 로봄 장소로 옛 길
      if (!at.ok) {
        const place = draft.place ?? placesNear(draft.pin, FILL_KM)[0]?.place ?? null;
        if (!place) { setBusy(false); setError("로봄 장소 300m 안에서만"); return; }
        const found = await resolvePlace(live.db, place.id);
        if (!found.ok || !found.data) { setBusy(false); setError(found.ok ? errorText("PLACE_NOT_READY") : found.error.text); return; }
        const result = await createMeetup(live.db, {
          placeId: found.data.id, startsAt, capacity: cap, title: name.slice(0, 40),
          description: paces.length > 1 ? `페이스 조 ${paces.join(" · ")}` : "", distanceM: Math.round(distance * 1000), paceLabel: paces[0] ?? null, beginnerWelcome: beginner,
        });
        if (!result.ok) { setBusy(false); setError(result.error.text); return; }
        meetupId = result.data.meetupId;
      }
      setBusy(false);
      await live.refresh();
      onCreate(madeMeet(meetupId!, name, live.me.nickname));
      return;
    }
    onCreate(madeMeet(`my-${tile.month}-${tile.day}-${pickedTime}-${draft.pin.lat}-${draft.pin.lng}`, name, "피리"));
  };
  /** 방금 연 정모(목록 맨 앞 · 상세). 장소 = 핀 자리 · 핀 이름. */
  const madeMeet = (id: string, name: string, host: string): Meet & { hint: string | null; livePlace: unknown } => ({
    id, title: name, month: tile.month, day: tile.day, weekday: tile.weekday, time: pickedTime, placeId: draft.place?.id ?? `pin-${id}`, spot: hint,
    sido: region?.sido ?? "서울", city: region?.city ?? "마포구", km: distance, paces, host, going: 1, cap, room: "",
    tags: [...(beginner ? (["초보 환영"] as const) : []), ...(tile.weekday === "토" || tile.weekday === "일" ? (["주말"] as const) : []), ...(pickedTime >= "18:00" && tile.weekday !== "토" && tile.weekday !== "일" ? (["평일 저녁"] as const) : [])],
    away: "내가 연 정모", recruiting: true, diff: tile.diff, hint: hint || null,
    livePlace: { id: draft.place?.id ?? `pin-${id}`, name: placeName, kind: draft.place?.kind ?? "공원", sido: region?.sido ?? "서울", city: region?.city ?? "마포구", lat: draft.pin.lat, lng: draft.pin.lng, course: null },
  });

  return (
    <Modal open={open} onClose={onClose} title="정모 열기" wide labelledBy="mt-create-title">
      <div className="mc-steps" role="tablist" aria-label="정모 열기 단계">
        <button type="button" role="tab" aria-selected={step === 1} onClick={() => setStep(1)}><b className="num">1</b>장소</button>
        <button type="button" role="tab" aria-selected={step === 2} disabled={placeName.length < 2} onClick={() => setStep(2)}><b className="num">2</b>시간 · 페이스</button>
      </div>
      {step === 1 && <MeetPlaceStep key={openSeq} draft={draft} setDraft={setDraft} hintOn={hintOn} onNext={() => setStep(2)} />}
      {step === 2 && <form className="mt-create" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        {!tempOk && <p className="mt-create-block">러닝 온도 {MEET_RULES.tempToOpen}°부터 · 지금 {temp.toFixed(1)}°</p>}

        <fieldset className="mt-fs">
          <legend>거리</legend>
          <div className="mt-chiprow" role="radiogroup" aria-label="거리">
            {DISTANCE_CHOICES.map((value) => <button key={value} type="button" role="radio" aria-checked={km === value} className="mt-fchip" onClick={() => setKm(value)}>{value}km</button>)}
            <button type="button" role="radio" aria-checked={km === "custom"} className="mt-fchip" onClick={() => setKm("custom")}>직접</button>
            {km === "custom" && <label className="mt-inline"><input className="ui-input" inputMode="decimal" value={customKm} onChange={(event) => setCustomKm(event.target.value.replace(/[^\d.]/g, ""))} aria-label="거리 직접 입력(km)" />km</label>}
          </div>
        </fieldset>

        <fieldset className="mt-fs">
          <legend>페이스 조 <small>여러 개 선택</small></legend>
          <div className="mt-chiprow">
            {PACE_CHOICES.map((pace) => {
              const on = paces.includes(pace);
              return <button key={pace} type="button" aria-pressed={on} className="mt-fchip" onClick={() => setPaces((prev) => (on ? prev.filter((item) => item !== pace) : [...prev, pace].sort()))}>{pace}</button>;
            })}
          </div>
        </fieldset>

        <fieldset className="mt-fs">
          <legend>날짜</legend>
          <div className="mt-tiles" role="radiogroup" aria-label="날짜 2주">
            {tiles.map((item, index) => (
              <button key={item.day} type="button" role="radio" aria-checked={index === dateIdx} className="mt-tile" data-weekend={item.weekday === "토" || item.weekday === "일" || undefined} onClick={() => setDateIdx(index)} aria-label={`${item.month}월 ${item.day}일 ${item.weekday}요일`}>
                <small>{item.label}</small><b className="num">{item.day}</b>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-fs">
          <legend>시각 <small>05:00~22:00</small></legend>
          <div className="mt-chiprow" role="radiogroup" aria-label="시각">
            {TIME_CHOICES.map((item) => <button key={item.value} type="button" role="radio" aria-checked={!customTime && time === item.value} className="mt-fchip" onClick={() => { setTime(item.value); setCustomTime(""); }}>{item.label}</button>)}
            <label className="mt-inline">직접<input className="ui-input" type="time" min={MEET_RULES.openFrom} max={MEET_RULES.openTo} step={900} value={customTime} onChange={(event) => setCustomTime(event.target.value)} aria-label="시각 직접 입력" aria-invalid={customTime && !timeOk ? true : undefined} /></label>
          </div>
          {!timeOk && <p className="mt-create-block">모이는 시각 05:00~22:00</p>}
        </fieldset>

        <div className="mt-create-row">
          <fieldset className="mt-fs">
            <legend>인원 <small>{MEET_RULES.capMin}~{MEET_RULES.capMax}명</small></legend>
            <div className="mt-stepper">
              <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setCap((value) => Math.max(MEET_RULES.capMin, value - 1))} aria-label="인원 줄이기" disabled={cap <= MEET_RULES.capMin}>−</button>
              <b className="num" aria-live="polite">{cap}명</b>
              <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setCap((value) => Math.min(MEET_RULES.capMax, value + 1))} aria-label="인원 늘리기" disabled={cap >= MEET_RULES.capMax}>+</button>
            </div>
          </fieldset>
          <fieldset className="mt-fs">
            <legend>초보</legend>
            <button type="button" className="mt-fchip" aria-pressed={beginner} onClick={() => setBeginner((value) => !value)}>초보 환영</button>
          </fieldset>
        </div>

        <label className="mt-fs mt-fs--name">
          <span className="mt-legend">이름 <small>선택 · 연락처 자동 가림</small></span>
          <input className="ui-input" value={title} maxLength={24} onChange={(event) => setTitle(event.target.value)} placeholder={`${tile.label === "오늘" || tile.label === "내일" ? tile.label : `${tile.weekday}요일`} ${placeName} ${distanceOk ? distance : ""}K`} />
        </label>

        <div className="mt-create-sum">
          <p><b>{preview.big}</b><small>{preview.small}</small></p>
          <p>{placeName}{hint ? ` · ${hint}` : ""} · {distanceOk ? `${distance}km` : "거리 확인"} · {paces.join(" · ") || "페이스 조 선택"}</p>
          <p className="mt-create-rule">최소 {MEET_RULES.minPeople}명 · 출발 {MEET_RULES.cancelBeforeHours}시간 전 {MEET_RULES.minPeople}명 미만이면 자동 취소</p>
          {error && <p className="mt-create-block" role="alert">{error}</p>}
        </div>
        <div className="mt-create-acts">
          <button type="button" className={buttonClass({ size: "lg" })} onClick={onClose}>취소</button>
          <button type="submit" className="ui-btn ui-btn--primary ui-btn--lg" disabled={!ready}>{busy ? "여는 중" : `열기 · ${clock12(pickedTime)}`}</button>
        </div>
      </form>}
    </Modal>
  );
}
