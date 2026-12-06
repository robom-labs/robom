"use client";
// 정모 열기(24판 §15-5·§15-7): 거점(네이버 지도 공공장소 핀) · 거리 칩 · 페이스 조 · 2주 날짜 타일 · 시각 칩 · 인원 · 초보 환영.
// 최소 3명(만든 사람 포함), 출발 2시간 전까지 3명 미만이면 자동 취소. 인원 4~30명. 모이는 시각 05:00~22:00. 러닝 온도 38°부터.
import { useState } from "react";
import { Modal, buttonClass } from "@/components/ui";
import {
  DATE_TILES, DISTANCE_CHOICES, MEET_PLACE_CHOICES, MEET_RULES, PACE_CHOICES, TIME_CHOICES, clockWord, whenOf, type Meet,
} from "@/data/meet-preview";
import { PLACES } from "@/data/places";
import { maskContacts } from "@/data/meet-mask";
import { flagOn } from "@/data/meet-config";
import { SpotMap } from "./SpotMap";

const placeById = (id: string) => PLACES.find((place) => place.id === id)!;

export function MeetCreate({ open, onClose, onCreate, temp }: { open: boolean; onClose: () => void; onCreate: (meet: Meet) => void; temp: number }) {
  const [placeIdx, setPlaceIdx] = useState(0);
  const [km, setKm] = useState<number | "custom">(5);
  const [customKm, setCustomKm] = useState("8");
  const [paces, setPaces] = useState<string[]>(["6:30"]);
  const [dateIdx, setDateIdx] = useState(1);
  const [time, setTime] = useState("07:00");
  const [customTime, setCustomTime] = useState("");
  const [cap, setCap] = useState(10);
  const [beginner, setBeginner] = useState(true);
  const [title, setTitle] = useState("");

  const choice = MEET_PLACE_CHOICES[placeIdx];
  const place = placeById(choice.placeId);
  const tile = DATE_TILES[dateIdx];
  const pickedTime = customTime || time;
  const timeOk = pickedTime >= MEET_RULES.openFrom && pickedTime <= MEET_RULES.openTo;
  const distance = km === "custom" ? Number(customKm) : km;
  const distanceOk = Number.isFinite(distance) && distance >= 1 && distance <= 42;
  // 러닝 온도 조건은 서버 스위치 meet.create_min_temp 가 켜졌을 때만(처음엔 꺼짐).
  const tempOk = !flagOn("meet.create_min_temp") || temp >= MEET_RULES.tempToOpen;
  const ready = tempOk && timeOk && distanceOk && paces.length > 0;
  const preview = whenOf({ month: tile.month, day: tile.day, weekday: tile.weekday, time: pickedTime });

  const submit = () => {
    if (!ready) return;
    const name = maskContacts(title.trim()).parts.map((part) => (part.t === "text" ? part.v : part.label)).join("") || `${tile.label === "오늘" || tile.label === "내일" ? tile.label : `${tile.weekday}요일`} ${place.name} ${distance}K`;
    onCreate({
      id: `my-${Date.now()}`, title: name, month: tile.month, day: tile.day, weekday: tile.weekday, time: pickedTime, placeId: place.id, spot: choice.spot,
      sido: "서울", city: "마포구", km: distance, paces, host: "피리", going: 1, cap, room: "", tags: [...(beginner ? (["초보 환영"] as const) : []), ...(tile.weekday === "토" || tile.weekday === "일" ? (["주말"] as const) : []), ...(pickedTime >= "18:00" && tile.weekday !== "토" && tile.weekday !== "일" ? (["평일 저녁"] as const) : [])],
      away: "내가 연 정모", recruiting: true,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title="정모 열기" wide labelledBy="mt-create-title">
      <form className="mt-create" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        {!tempOk && <p className="mt-create-block">러닝 온도 {MEET_RULES.tempToOpen}°부터 · 지금 {temp.toFixed(1)}°</p>}

        <fieldset className="mt-fs">
          <legend>거점 <small>네이버 지도 공공장소 · 집·건물 안 불가</small></legend>
          <div className="mt-create-place">
            <div className="mt-chiprow" role="radiogroup" aria-label="거점">
              {MEET_PLACE_CHOICES.map((item, index) => (
                <button key={item.placeId} type="button" role="radio" aria-checked={index === placeIdx} className="mt-fchip" onClick={() => setPlaceIdx(index)}>{placeById(item.placeId).name}</button>
              ))}
            </div>
            <SpotMap place={place} spot={choice.spot} height={150} />
          </div>
        </fieldset>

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
            {DATE_TILES.map((item, index) => (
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
          <input className="ui-input" value={title} maxLength={24} onChange={(event) => setTitle(event.target.value)} placeholder={`${tile.label === "오늘" || tile.label === "내일" ? tile.label : `${tile.weekday}요일`} ${place.name} ${distanceOk ? distance : ""}K`} />
        </label>

        <div className="mt-create-sum">
          <p><b>{preview.big}</b><small>{preview.small}</small></p>
          <p>{place.name} · {choice.spot} · {distanceOk ? `${distance}km` : "거리 확인"} · {paces.join(" · ") || "페이스 조 선택"}</p>
          <p className="mt-create-rule">최소 {MEET_RULES.minPeople}명 · 출발 {MEET_RULES.cancelBeforeHours}시간 전 {MEET_RULES.minPeople}명 미만이면 자동 취소</p>
        </div>
        <div className="mt-create-acts">
          <button type="button" className={buttonClass({ size: "lg" })} onClick={onClose}>취소</button>
          <button type="submit" className="ui-btn ui-btn--primary ui-btn--lg" disabled={!ready}>열기 · {clockWord(pickedTime)}</button>
        </div>
      </form>
    </Modal>
  );
}
