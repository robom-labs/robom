"use client";
// 정모 열기 두 단계(⑮ 흐름 · ⑲ 19-M1 · REVISION_v24 §62-5 가): ① 장소 = 가운데 핀 + 장소 이름 + 눈에 띄는 것(MeetPlaceStep) ② 거리 · 페이스 조 · 2주 날짜 · 시각 · 인원 · 초보 환영.
// 최소 3명(만든 사람 포함), 출발 2시간 전까지 3명 미만이면 자동 취소. 인원 4~30명. 모이는 시각 05:00~22:00. 러닝 온도 38°부터(서버 스위치가 켜졌을 때만).
// 로그인 회원(live): create_meetup_at(핀 + 장소 이름 + 눈에 띄는 것 · 화면이 아는 시·군·구). 서버에 그 함수가 아직 없으면(운영 적용 전)
//   핀 300m 안 로봄 장소로 옛 create_meetup — 그것도 없으면 이유 한 줄. "눈에 띄는 것" 칸은 서버에 pin_hint 가 있을 때만 보임(가짜 동작 금지).
import { usePreviewClock } from "@/lib/use-preview-clock";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui";
import type { Place } from "@/data/places";
import { SpotMap } from "./SpotMap";
import {
  DISTANCE_CHOICES, MEET_RULES, TIME_CHOICES, meetPlace, meetPreview, type Meet,
} from "@/data/meet-preview";
import { maskContacts } from "@/data/meet-mask";
import { flagOn } from "@/data/meet-config";
import { SIDO, findRegion } from "@/data/regions";
import { createMeetup, errorText, resolvePlace } from "@/lib/live";
import { createMeetupHere, hintSupported } from "@/lib/live/meet-find";
import { clock12 } from "@/lib/meet-find";
import { MEET_PIN_ANYWHERE_ON } from "@/lib/site";
import { useBasePoint } from "@/lib/here";
import type { LiveMeetState } from "./live";
import { MeetPlaceStep, FILL_KM, placesNear, type PlaceDraft } from "./MeetPlaceStep";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"] as const;
type Panel = "place" | "date" | "pace" | "dist" | "cap";
const PANEL_NAME: Record<Exclude<Panel, "place">, string> = { date: "날짜", pace: "페이스", dist: "거리", cap: "정원" };
const Go = () => <svg className="mk-go" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;

/** 돌림판(시안 2판 MeetB 페이스): 위 · 아래 흐린 값 + 가운데 큰 값. 흐린 값을 누르거나 ↑↓ 로 바꿔요. */
function Wheel({ label, value, min, max, step, pad, onChange }: { label: string; value: number; min: number; max: number; step: number; pad?: boolean; onChange: (value: number) => void }) {
  const show = (n: number) => (pad ? String(n).padStart(2, "0") : String(n));
  const prev = value - step >= min ? value - step : null;
  const next = value + step <= max ? value + step : null;
  return (
    <div className="mk-wh" role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
      onKeyDown={(event) => { if (event.key === "ArrowUp" && prev !== null) { event.preventDefault(); onChange(prev); } if (event.key === "ArrowDown" && next !== null) { event.preventDefault(); onChange(next); } }}>
      <button type="button" tabIndex={-1} aria-hidden="true" disabled={prev === null} onClick={() => prev !== null && onChange(prev)}>{prev === null ? "" : show(prev)}</button>
      <b className="num">{show(value)}<small>{label}</small></b>
      <button type="button" tabIndex={-1} aria-hidden="true" disabled={next === null} onClick={() => next !== null && onChange(next)}>{next === null ? "" : show(next)}</button>
    </div>
  );
}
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
export function MeetCreate({ open, onClose, onCreate, temp, live, edit }: { open: boolean; onClose: () => void; onCreate: (meet: Meet) => void; temp: number; live?: LiveMeetState; /** 고치기(시안 2판 MeetB2): 이 정모 값으로 채워 열고 같은 id 로 돌려줘요 */ edit?: Meet | null }) {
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
  const [panel, setPanel] = useState<Panel | null>(null);
  const [more, setMore] = useState(false);
  const [wheel, setWheel] = useState({ m: 5, s: 30 });
  const addPace = () => { const pace = `${wheel.m}:${String(wheel.s).padStart(2, "0")}`; setPaces((prev) => (prev.includes(pace) || prev.length >= 5 ? prev : [...prev, pace].sort())); };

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
  const [liveTiles] = useState(() => (live ? realTiles() : null));
  // 미리 보기 날짜 타일은 미리 보기 시계의 오늘부터 14일(meetPreview).
  const previewTiles = meetPreview(usePreviewClock()).DATE_TILES;
  const tiles: Tile[] = liveTiles ?? previewTiles;
  // 열 때마다 새로: 첫 핀은 그때의 기준점(회원 자료가 늦게 와도 내 동네에서 시작). 열림이 바뀐 그 렌더에서 바로.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) { setPanel(null); setError(""); }
    else {
      setDraft({ pin: { lat: homeCenter.lat, lng: homeCenter.lng }, name: "", hint: "", regionKey: null, dong: null, place: null });
      setOpenSeq((n) => n + 1);
      if (edit) {
        const at = meetPlace(edit);
        setDraft({ pin: { lat: at.lat, lng: at.lng }, name: at.name, hint: edit.spot ?? "", regionKey: null, dong: null, place: null });
        setPaces(edit.paces.length ? [...edit.paces] : ["6:30"]);
        setKm((DISTANCE_CHOICES as readonly number[]).includes(edit.km) ? edit.km : "custom");
        setCustomKm(String(edit.km));
        setTime(edit.time); setCustomTime(TIME_CHOICES.some((item) => item.value === edit.time) ? "" : edit.time);
        setCap(edit.cap); setTitle(edit.title);
        const index = tiles.findIndex((item) => item.month === edit.month && item.day === edit.day);
        if (index >= 0) setDateIdx(index);
      }
    }
  }

  const placeName = draft.name.trim().replace(/\s+/g, " ");
  const tile = tiles[dateIdx];
  const pickedTime = customTime || time;
  const timeOk = pickedTime >= MEET_RULES.openFrom && pickedTime <= MEET_RULES.openTo;
  const distance = km === "custom" ? Number(customKm) : km;
  const distanceOk = Number.isFinite(distance) && distance >= 1 && distance <= 42;
  // 러닝 온도 조건은 서버 스위치 meet.create_min_temp 가 켜졌을 때만(처음엔 꺼짐).
  const tempOk = !(live ? live.eligibility?.meetMinTempOn : flagOn("meet.create_min_temp")) || temp >= MEET_RULES.tempToOpen;
  const ready = placeName.length >= 2 && tempOk && timeOk && distanceOk && paces.length > 0 && !busy;
  const hint = hintOn ? draft.hint.trim().replace(/\s+/g, " ") : "";
  const region = draft.regionKey ? findRegion(draft.regionKey) ?? null : null;

  const submit = async () => {
    if (!ready) return;
    const name = maskContacts(title.trim()).parts.map((part) => (part.t === "text" ? part.v : part.label)).join("") || `${tile.label === "오늘" || tile.label === "내일" ? tile.label : `${tile.weekday}요일`} ${placeName} ${distance}K`;
    const startsAt = `${tile.dateKey}T${pickedTime}:00+09:00`;
    if (live) {
      setBusy(true);
      setError("");
      // 0) 스위치가 꺼져 있으면 로봄 장소에서만(약관 제14조): 고른 장소나 핀 300m 안 장소로 정한다.
      let placeId: string | null = null;
      if (!MEET_PIN_ANYWHERE_ON) {
        const spot = draft.place ?? placesNear(draft.pin, FILL_KM)[0]?.place ?? null;
        if (!spot) { setBusy(false); setError("로봄 장소 300m 안에서만"); return; }
        const listed = await resolvePlace(live.db, spot.id);
        if (!listed.ok || !listed.data) { setBusy(false); setError(listed.ok ? errorText("PLACE_NOT_READY") : listed.error.text); return; }
        if (spot.name !== placeName) { setBusy(false); setDraft((prev) => ({ ...prev, place: spot, pin: { lat: spot.lat, lng: spot.lng }, name: spot.name })); setError(`모이는 곳: ${spot.name}`); return; } // 이름이 다르면 보여 주고 한 번 더 누르게
        placeId = listed.data.id;
      }
      // 1) 핀 + 장소 이름 + 눈에 띄는 것(create_meetup_at · 좌표는 정모 장소 · 소수 넷째 자리는 서버가 줄임)
      const at = await createMeetupHere(live.db, {
        ...(placeId ? { placeId } : { pin: { lat: draft.pin.lat, lon: draft.pin.lng, label: placeName } }), minMembers: MEET_RULES.minPeople, regionCode: draft.regionKey, startsAt, title: name.slice(0, 40), capacity: cap,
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
    onCreate(madeMeet(edit?.id ?? `my-${tile.month}-${tile.day}-${pickedTime}-${draft.pin.lat}-${draft.pin.lng}`, name, "피리"));
  };
  /** 방금 연 정모(목록 맨 앞 · 상세). 장소 = 핀 자리 · 핀 이름. */
  const madeMeet = (id: string, name: string, host: string): Meet & { hint: string | null; livePlace: unknown } => ({
    id, title: name, month: tile.month, day: tile.day, weekday: tile.weekday, time: pickedTime, placeId: draft.place?.id ?? `pin-${id}`, spot: hint,
    sido: region?.sido ?? "서울", city: region?.city ?? "마포구", km: distance, paces, host, going: 1, cap, room: "",
    tags: [...(beginner ? (["초보 환영"] as const) : []), ...(tile.weekday === "토" || tile.weekday === "일" ? (["주말"] as const) : []), ...(pickedTime >= "18:00" && tile.weekday !== "토" && tile.weekday !== "일" ? (["평일 저녁"] as const) : [])],
    away: "내가 연 정모", recruiting: true, diff: tile.diff, hint: hint || null,
    livePlace: { id: draft.place?.id ?? `pin-${id}`, name: placeName, kind: draft.place?.kind ?? "공원", sido: region?.sido ?? "서울", city: region?.city ?? "마포구", lat: draft.pin.lat, lng: draft.pin.lng, course: null },
  });

  // 시안 2판 MeetB: 한 화면(날짜 · 장소 · 페이스 · 더 넣기) + 누르면 아래 판(날짜 · 페이스 · 거리 · 정원) · 장소는 온 화면 지도.
  const placeLike = { id: "pin", name: placeName || "장소", lat: draft.pin.lat, lng: draft.pin.lng } as unknown as Place;
  const close = () => setPanel(null);
  const dateText = `${tile.month}월 ${tile.day}일 ${tile.weekday} ${clock12(pickedTime)}`;
  return (
    <Modal open={open} onClose={onClose} title={edit ? "정모 고치기" : "정모 만들기"} wide labelledBy="mt-create-title" className="mk">
      {panel === "place" ? (
        <div className="mk-place">
          <button type="button" className="mk-back" onClick={close} aria-label="정모 만들기로"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>장소 찍기</button>
          <MeetPlaceStep key={openSeq} draft={draft} setDraft={setDraft} hintOn={hintOn} onNext={close} nextLabel="여기로" />
        </div>
      ) : (
        <form className="mk-form" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          {!tempOk && <p className="mt-create-block">러닝 온도 {MEET_RULES.tempToOpen}°부터 · 지금 {temp.toFixed(1)}°</p>}
          <button type="button" className="mk-card" onClick={() => setPanel("date")}>
            <span><small>날짜</small><b>{dateText}</b></span><Go />
          </button>
          <div className="mk-card mk-card--map">
            <button type="button" className="mk-card-top" onClick={() => setPanel("place")}>
              <span><small>장소</small><b>{placeName || "장소 찍기"}</b></span><Go />
            </button>
            {placeName.length >= 2 && <SpotMap place={placeLike} spot={hint} height={120} />}
          </div>
          <button type="button" className="mk-card" onClick={() => setPanel("pace")}>
            <span><small>페이스</small><span className="mk-chips">{paces.map((pace) => <i key={pace} className="num">{pace}</i>)}</span></span><Go />
          </button>
          <button type="button" className="mk-more" aria-expanded={more} onClick={() => setMore((value) => !value)}>
            더 넣기<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={more ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} /></svg>
          </button>
          {more && (
            <div className="mk-more-in">
              <div className="mk-two">
                <button type="button" className="mk-card" onClick={() => setPanel("dist")}><span><small>거리</small><b className="num">{distanceOk ? `${distance}km` : "거리"}</b></span><Go /></button>
                <button type="button" className="mk-card" onClick={() => setPanel("cap")}><span><small>정원</small><b className="num">{cap}명</b></span><Go /></button>
              </div>
              <label className="mk-say">
                <span className="sr-only">한마디</span>
                <textarea value={title} maxLength={24} rows={2} placeholder="한마디" onChange={(event) => setTitle(event.target.value)} />
              </label>
              <button type="button" className="mt-fchip" aria-pressed={beginner} onClick={() => setBeginner((value) => !value)}>초보 환영</button>
            </div>
          )}
          {!timeOk && <p className="mt-create-block">모이는 시각 05:00~22:00</p>}
          {error && <p className="mt-create-block" role="alert">{error}</p>}
          <div className="mk-dock"><button type="submit" className="ui-btn ui-btn--primary ui-btn--lg ui-btn--block" disabled={!ready}>{busy ? "만드는 중" : edit ? "고치기" : "만들기"}</button></div>
        </form>
      )}
      {panel && panel !== "place" && (
        <div className="mk-sheet-wrap">
          <button type="button" className="mk-scrim" aria-label="닫기" tabIndex={-1} onClick={close} />
          <section className="mk-sheet" aria-label={PANEL_NAME[panel]}>
            <div className="mk-sheet-head"><h3>{PANEL_NAME[panel]}</h3><button type="button" className="mk-x" aria-label="닫기" onClick={close}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
            {panel === "date" && (
              <>
                <div className="mt-tiles" role="radiogroup" aria-label="날짜 2주">
                  {tiles.map((item, index) => (
                    <button key={item.day} type="button" role="radio" aria-checked={index === dateIdx} className="mt-tile" data-weekend={item.weekday === "토" || item.weekday === "일" || undefined} onClick={() => setDateIdx(index)} aria-label={`${item.month}월 ${item.day}일 ${item.weekday}요일`}>
                      <small>{item.label}</small><b className="num">{item.day}</b>
                    </button>
                  ))}
                </div>
                <div className="mt-chiprow" role="radiogroup" aria-label="시각">
                  {TIME_CHOICES.map((item) => <button key={item.value} type="button" role="radio" aria-checked={!customTime && time === item.value} className="mt-fchip" onClick={() => { setTime(item.value); setCustomTime(""); }}>{item.label}</button>)}
                  <label className="mt-inline">직접<input className="ui-input" type="time" min={MEET_RULES.openFrom} max={MEET_RULES.openTo} step={900} value={customTime} onChange={(event) => setCustomTime(event.target.value)} aria-label="시각 직접 입력" aria-invalid={customTime && !timeOk ? true : undefined} /></label>
                </div>
              </>
            )}
            {panel === "pace" && (
              <>
                <div className="mk-chiprow">
                  {paces.map((pace) => <button key={pace} type="button" className="mt-fchip" aria-pressed="true" aria-label={`${pace} 빼기`} disabled={paces.length <= 1} onClick={() => setPaces(paces.filter((item) => item !== pace))}>{pace}</button>)}
                  <button type="button" className="mk-plus" aria-label={`${wheel.m}:${String(wheel.s).padStart(2, "0")} 넣기`} disabled={paces.length >= 5} onClick={addPace}>+</button>
                </div>
                <div className="mk-wheel">
                  <Wheel label="분" value={wheel.m} min={3} max={9} step={1} onChange={(m) => setWheel({ ...wheel, m })} />
                  <Wheel label="초" value={wheel.s} min={0} max={55} step={5} pad onChange={(sec) => setWheel({ ...wheel, s: sec })} />
                </div>
              </>
            )}
            {panel === "dist" && (
              <div className="mt-chiprow" role="radiogroup" aria-label="거리">
                {DISTANCE_CHOICES.map((value) => <button key={value} type="button" role="radio" aria-checked={km === value} className="mt-fchip" onClick={() => setKm(value)}>{value}km</button>)}
                <button type="button" role="radio" aria-checked={km === "custom"} className="mt-fchip" onClick={() => setKm("custom")}>직접</button>
                {km === "custom" && <label className="mt-inline"><input className="ui-input" inputMode="decimal" value={customKm} onChange={(event) => setCustomKm(event.target.value.replace(/[^\d.]/g, ""))} aria-label="거리 직접 입력(km)" />km</label>}
              </div>
            )}
            {panel === "cap" && (
              <div className="mk-wheel">
                <Wheel label="명" value={cap} min={MEET_RULES.capMin} max={MEET_RULES.capMax} step={1} onChange={setCap} />
              </div>
            )}
            <button type="button" className="ui-btn ui-btn--primary ui-btn--lg ui-btn--block" onClick={() => { if (panel === "pace") addPace(); close(); }}>{panel === "pace" ? "넣기" : "확인"}</button>
          </section>
        </div>
      )}
    </Modal>
  );
}
