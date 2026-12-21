"use client";
// 정모 열기 1단계 — 장소(⑲ 19-M1 · REVISION_v24 §62-5 가 · 62-15 ⑨).
// 네이버 지도 가운데 핀(지도를 움직여 맞춤 · 한 번 누르면 그 점이 가운데) + 지도 위 찾기 칸(로봄 코스 · 장소 이름만 — 네이버 장소 검색은 쓰지 않음)
// + 그 자리의 구 · 동 칩(기기 안 판정) · "공공장소만" + 장소 이름(꼭 · 2~20자 · 로봄 장소 300m 안이면 채워 둠 · 500m 안 3곳 칩) + 눈에 띄는 것(골라서 · 30자).
// 핀 좌표는 정모 장소(사람 위치가 아님). 구 · 동 판정 파일은 시·군·구 코드로만 받는다.
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { PLACES, type Place } from "@/data/places";
import { distanceKm } from "@/data/regions";
import { dongFromPoint } from "@/lib/dong-data";
import { locAutoSnapshot } from "@/lib/loc-auto-site";
import { regionFromPoint } from "@/lib/region-store";
import { useHere } from "@/lib/here";
import { PIN_HINT_INPUT_MAX } from "@/lib/live/meet-find";
import { PinPicker, type LatLng } from "./PinPicker";
import { IcCheck, IcPin, IcSearch, IcShield } from "./parts";

export const PLACE_NAME_MIN = 2;
export const PLACE_NAME_MAX = 20;
/** 로봄 장소 이름을 채워 주는 거리 · 칩으로 보여 주는 거리(km). */
export const FILL_KM = 0.3;
export const CHIP_KM = 0.5;

export type PlaceDraft = { pin: LatLng; name: string; hint: string; regionKey: string | null; dong: string | null; place: Place | null };

/** 핀 둘레 로봄 장소(가까운 순). */
export function placesNear(pin: LatLng, km: number, list: readonly Place[] = PLACES) {
  return list.map((place) => ({ place, km: distanceKm(pin, place) })).filter((row) => row.km <= km).sort((a, b) => a.km - b.km);
}
export const nameOk = (name: string) => { const n = [...name.trim()].length; return n >= PLACE_NAME_MIN && n <= PLACE_NAME_MAX; };

export function MeetPlaceStep({ draft, setDraft, hintOn, onNext, nextLabel = "다음" }: { draft: PlaceDraft; setDraft: Dispatch<SetStateAction<PlaceDraft>>; hintOn: boolean; onNext: () => void; nextLabel?: string }) {
  const here = useHere();
  const [query, setQuery] = useState("");
  // 이름을 사람이 썼나(2단계에서 돌아오면 쓴 이름 그대로 — 핀이 멈춰도 덮지 않음).
  const [typed, setTypedState] = useState(() => draft.name.trim() !== "");
  // 동네 찾기가 늦게 끝나도 그 사이 손으로 쓴 이름을 덮지 않게 지금 값을 ref 로도 들고 있어요.
  const typedRef = useRef(typed);
  const setTyped = (value: boolean) => { typedRef.current = value; setTypedState(value); };
  const [jump, setJump] = useState<LatLng | null>(null);
  const near = useMemo(() => placesNear(draft.pin, CHIP_KM).slice(0, 3), [draft.pin]);
  const fill = near.find((row) => row.km <= FILL_KM)?.place ?? null;

  // 핀 자리의 구 · 동(기기 안). 이름을 아직 손대지 않았으면 300m 안 로봄 장소 → 아니면 "○○동".
  useEffect(() => {
    let alive = true;
    void (async () => {
      const region = await regionFromPoint(draft.pin.lat, draft.pin.lng);
      // 동 단계는 동네 자동 찾기 스위치가 켜졌을 때만(lib/region-store 와 같은 문) — 꺼짐이면 동 파일을 묻지 않음(없는 파일 404 0).
      const dong = region && locAutoSnapshot() ? await dongFromPoint(region.key, draft.pin.lat, draft.pin.lng) : null;
      if (!alive) return;
      setDraft((prev) => {
        const mine = typedRef.current;
        const auto = mine ? prev.name : fill ? fill.name : dong?.name ?? "";
        return { ...prev, regionKey: region?.key ?? null, dong: dong?.name ?? null, place: mine ? prev.place : fill, name: [...auto].slice(0, PLACE_NAME_MAX).join("") };
      });
    })();
    return () => { alive = false; };
    // 핀이 멈출 때만(이름 칸은 사람이 고침)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.pin.lat, draft.pin.lng, fill?.id]);

  const results = useMemo(() => {
    const q = query.trim();
    if (q.length < 1) return [];
    return PLACES.filter((place) => place.name.includes(q) || `${place.city} ${place.name}`.includes(q))
      .map((place) => ({ place, km: distanceKm(draft.pin, place) })).sort((a, b) => a.km - b.km).slice(0, 5);
  }, [query, draft.pin]);
  const pickPlace = (place: Place) => {
    setTyped(false);
    setQuery("");
    setJump({ lat: place.lat, lng: place.lng });
    setDraft((prev) => ({ ...prev, pin: { lat: place.lat, lng: place.lng }, name: [...place.name].slice(0, PLACE_NAME_MAX).join(""), place }));
  };
  const locate = async () => {
    const found = await here.locate();
    if (found.ok) setJump({ ...found.point });
  };
  const region = draft.regionKey?.split(" ").slice(1).join(" ") ?? "";
  const ok = nameOk(draft.name);

  return (
    <div className="mc1">
      <PinPicker value={draft.pin} onChange={(pin) => setDraft((prev) => (prev.pin.lat === pin.lat && prev.pin.lng === pin.lng ? prev : { ...prev, pin }))} label="정모 장소 핀" bare jump={jump} onLocate={() => void locate()}
        top={
          <div className="mc1-find">
            <label className="mc1-search"><IcSearch size={16} /><input className="ui-input" value={query} maxLength={30} onChange={(event) => setQuery(event.target.value)} placeholder="로봄 코스 · 장소 이름" aria-label="로봄 코스 · 장소 이름 찾기" /></label>
            {results.length > 0 && (
              <ul className="mc1-results" role="listbox" aria-label="로봄 장소">
                {results.map(({ place }) => <li key={place.id} role="none"><button type="button" role="option" aria-selected={false} onClick={() => pickPlace(place)}><IcPin size={14} /><span className="nowrap">{place.name}</span><small className="nowrap">{place.city}</small></button></li>)}
              </ul>
            )}
          </div>
        } />
      <p className="mc1-chips">
        {region && <span className="mc1-chip mc1-chip--dong nowrap"><IcPin size={14} />{draft.dong ? `${region} ${draft.dong}` : region}</span>}
        <span className="mc1-chip mc1-chip--pub nowrap"><IcShield size={14} />공공장소만</span>
      </p>
      <label className="ui-field mc1-field">
        <span className="ui-label">장소 이름 <b className="mc1-must">꼭</b></span>
        <span className="mc1-input">
          <input className="ui-input" value={draft.name} maxLength={PLACE_NAME_MAX} aria-label="장소 이름" aria-invalid={!ok || undefined} aria-describedby="mc1-name-why"
            onChange={(event) => { const name = event.target.value; setTyped(true); setDraft((prev) => ({ ...prev, name, place: null })); }} placeholder="망원나들목 앞" />
          <small className="num">{[...draft.name].length}/{PLACE_NAME_MAX}</small>
        </span>
      </label>
      {near.length > 0 && (
        <div className="mc1-near" role="group" aria-label="500m 안 로봄 장소">
          {near.map(({ place, km }) => (
            <button key={place.id} type="button" className="mc1-pchip" aria-pressed={draft.place?.id === place.id} onClick={() => pickPlace(place)}>
              {draft.place?.id === place.id && <IcCheck size={14} />}<span className="nowrap">{place.name}</span><small className="num nowrap">{Math.round(km * 1000)}m</small>
            </button>
          ))}
        </div>
      )}
      {hintOn && (
        <label className="ui-field mc1-field">
          <span className="ui-label">눈에 띄는 것 <small>골라서</small></span>
          <span className="mc1-input">
            <input className="ui-input" value={draft.hint} maxLength={PIN_HINT_INPUT_MAX} aria-label="눈에 띄는 것" onChange={(event) => { const hint = event.target.value; setDraft((prev) => ({ ...prev, hint })); }} placeholder="편의점 앞 · 2번 출구" />
            <small className="num">{[...draft.hint].length}/{PIN_HINT_INPUT_MAX}</small>
          </span>
        </label>
      )}
      {!ok && <p id="mc1-name-why" className="mt-create-block" role="status">장소 이름 {PLACE_NAME_MIN}~{PLACE_NAME_MAX}자</p>}
      <button type="button" className="ui-btn ui-btn--primary ui-btn--lg ui-btn--block mc1-next" disabled={!ok} onClick={onNext}>{nextLabel}</button>
    </div>
  );
}
