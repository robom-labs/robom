"use client";
// 시안 2판 RaceC(휴대폰 코스): [대회 | 코스] 아래 → [동네 칩 ⌄] ··· [지도] → 가까운 코스 줄(코스 그림 · 이름 · 길이 · ›).
// 줄을 누르면 그 코스 쪽(/places/<시·도>/<id>/). [지도]를 누르면 예전 지도 찾기(PlacesBrowser)를 그대로 보여 준다.
// PC · 태블릿(768 이상)은 지도 찾기를 늘 그대로 쓴다(이 목록은 CSS 로 숨김).
// 기준점은 지도 찾기와 같다(lib/here useBasePoint → 고른 동네 → 서울). 좌표는 이 화면 메모리에만.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { A } from "@/components/ui";
import { IconChevronRight, IconMap } from "@/components/icons";
import { openOverlay } from "@/components/shell/overlay-bus";
import { chipOf } from "@/components/region/RegionChip";
import { placesOn } from "@/data/places";
import { distanceKm, sidoByName } from "@/data/regions";
import { useBasePoint, useWhere } from "@/lib/here";
import { useRegion } from "@/lib/region-store";
import { useToday } from "@/lib/use-today";
import { lengthText, type PlaceCardData } from "./card-types";
import { CourseLine, PlaceThumb } from "./thumb";

const STEP = 20;
const SEOUL = { lat: 37.5665, lng: 126.978 };

export function PlacesV3({ cards, children }: { cards: Readonly<Record<string, PlaceCardData>>; children: ReactNode }) {
  const [map, setMap] = useState(false);
  const [shown, setShown] = useState(STEP);
  // 지도 자리를 담은 주소(?c=위도,경도&z=배율 — 지도에서 나눈 링크)로 오면 폰도 지도부터.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 주소는 브라우저에서만 읽을 수 있다(정적 내보내기).
    if (new URLSearchParams(window.location.search).has("c")) setMap(true);
  }, []);
  const today = useToday();
  const region = useRegion();
  const base = useBasePoint();
  const where = useWhere();
  const chip = chipOf(where);
  // 동네를 아직 안 정했으면 전국 한가운데(속리산)가 아니라 서울부터(지도 찾기의 "서울 근처"와 같게).
  const none = chip.mode === "none";
  const dong = none ? "서울" : chip.label;
  const origin = base ?? (none ? SEOUL : region);
  const rows = useMemo(
    () => placesOn(today).map((place) => ({ place, km: distanceKm(origin, place) })).sort((a, b) => a.km - b.km),
    [today, origin],
  );
  return (
    <div className="pl3" data-map={map ? "on" : undefined}>
      <div className="pl3-tools">
        <button type="button" className="r3-chip pl3-dong" onClick={() => openOverlay("region")} aria-label={`동네 ${dong}, 바꾸기`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21c-4.5-5-6.5-8-6.5-11a6.5 6.5 0 0 1 13 0c0 3-2 6-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></svg>
          <span>{dong}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
        <button type="button" className="r3-chip pl3-map-btn" aria-pressed={map} onClick={() => setMap(!map)}><IconMap size={17} />{map ? "목록" : "지도"}</button>
      </div>
      {!map && (
        <ul className="pl3-list" aria-label="가까운 코스">
          {rows.slice(0, shown).map(({ place }) => {
            const card = cards[place.id];
            const slug = sidoByName(place.sido)?.slug;
            const len = card?.len && !card.len.open ? lengthText(card.len.km) : null;
            const thumb = card?.thumb;
            return (
              <li key={place.id}>
                <A className="pl3-row" href={slug ? `/places/${slug}/${place.id}/` : "/places/"}>
                  <span className="pl3-art">{card?.art ? <CourseLine line={card.art} w={96} h={64} /> : <PlaceThumb place={place} thumb={thumb} />}</span>
                  <span className="pl3-txt"><b>{place.name}</b>{len && <span className="num">{len}</span>}</span>
                  <IconChevronRight size={20} />
                </A>
              </li>
            );
          })}
        </ul>
      )}
      {!map && shown < rows.length && <button type="button" className="pl3-more" onClick={() => setShown(shown + STEP)}>더 보기</button>}
      <div className="pl3-browser">{children}</div>
    </div>
  );
}
