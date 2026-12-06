"use client";
// 장소 찾기(LAYOUT_MAP 8, 틀 C 전체 폭): 위 띠(머리줄 + 지역 바로가기) → 왼쪽 목록 칸 400px(검색·종류 칩·개수·정렬·카드) + 가운데 지도 + 지도 위 오른쪽에 뜬 고른 장소 칸 360px.
// 처음 그릴 때(서버·봇)와 동네를 안 고른 사람은 전국에서 시작한다. 동네를 골랐으면 그 시·도가 기본이고 가까운 순이다.
// 후기·별점·편의 시설은 확인된 자료가 없어 싣지 않는다(고른 장소 칸에 "후기 · 아직 없어요").
// 지도는 네이버 지도 JS v3(WebMap: 마커·묶음·내 동네 가운데·코스 선). 열쇠가 없거나 못 불러오면 그린 지도(SVG)로 대신한다.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconChevronLeft, IconClose, IconMail, IconPin, IconPlaces, IconSearch } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { OfflineBand } from "@/components/states/States";
import { Button, EmptyState, FilterChip, Segmented } from "@/components/ui";
import { KOREA_MAP_CREDIT, sidoLabelPoint } from "@/components/KoreaMap";
import { WebMap, type MapFocus, type MapLine, type MapPin } from "@/components/WebMap";
import { PLACE_KINDS, PLACES_AS_OF, placesOn, type Place, type PlaceKind } from "@/data/places";
import { placeCourse } from "@/data/places-courses";
import { distanceKm, SIDO, type SidoName } from "@/data/regions";
import { formatFullDay } from "@/lib/dates";
import { useRegion } from "@/lib/region-store";
import { useToday } from "@/lib/use-today";
import { mailto } from "@/lib/site";
import { KIND_COLOR, KIND_GLYPH, KindIcon, KindLabel, PlaceCardExtras } from "./kinds";
import { kmText, placeArea, PlaceDetail } from "./PlacePanel";
import { useRegionChosen } from "./use-region-chosen";

type Scope = SidoName | "전국";
type Sort = "near" | "name";
type Row = { place: Place; km: number };

const SORTS = [{ value: "near", label: "내 동네 먼저" }, { value: "name", label: "이름 순" }] as const;
const GROUP_PREFIX = "sido:";
/** 전국 보기 묶음 핀: 가까이 붙은 시·도(서울·인천·경기, 대전·세종)는 숫자 동그라미가 겹치지 않게 조금 벌린다(위도, 경도 도). */
const CLUSTER_NUDGE: Partial<Record<SidoName, readonly [number, number]>> = {
  서울: [0.1, 0.02], 인천: [0, -0.2], 경기: [-0.18, 0.2], 세종: [0.12, -0.1], 대전: [-0.1, 0.1],
};
const noopSubscribe = () => () => {};

/** 브라우저에서 하이드레이션이 끝났는지(서버 렌더와 첫 렌더는 false). */
function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/** 화면 폭 조건이 맞는지(서버 렌더와 첫 렌더는 false = 휴대폰 모양). */
function useMedia(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const squash = (text: string) => text.replace(/\s+/g, "").toLowerCase();

export function PlacesBrowser() {
  const region = useRegion();
  const chosen = useRegionChosen();
  const hydrated = useHydrated();
  const wide = useMedia("(min-width: 768px)");
  const desk = useMedia("(min-width: 1200px)");
  const [picked, setPicked] = useState<Scope | null>(null);
  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<readonly PlaceKind[]>([]);
  const [sortPick, setSort] = useState<Sort | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLLIElement>());
  const regionsRef = useRef<HTMLDivElement>(null);

  const scope: Scope = picked ?? (hydrated && chosen ? region.sido : "전국");
  const sort: Sort = chosen ? sortPick ?? "near" : "name";

  // 철 따라 실내인 곳(겨울 비닐하우스 트랙)은 오늘 날짜로 종류를 정한다(서버 렌더는 자료 기준일).
  const today = useToday();
  const places = useMemo(() => placesOn(today), [today]);
  const rows = useMemo<Row[]>(() => places.map((place) => ({ place, km: distanceKm(region, place) })), [places, region]);
  const needle = squash(query);
  const searched = useMemo(() => (needle ? rows.filter(({ place }) => squash(`${place.name}${place.sido}${place.city}${place.kind}`).includes(needle)) : rows), [rows, needle]);
  // 종류까지 거른 것(지역은 아직 안 거름): 지역 칩과 묶음 핀의 숫자에 쓴다.
  const pool = useMemo(() => (kinds.length ? searched.filter(({ place }) => kinds.includes(place.kind)) : searched), [searched, kinds]);
  const perSido = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { place } of pool) counts.set(place.sido, (counts.get(place.sido) ?? 0) + 1);
    return counts;
  }, [pool]);
  // 종류 칩의 숫자: 지금 지역·검색 안에서 종류마다 몇 곳인지.
  const perKind = useMemo(() => {
    const counts = new Map<PlaceKind, number>();
    for (const { place } of searched) if (scope === "전국" || place.sido === scope) counts.set(place.kind, (counts.get(place.kind) ?? 0) + 1);
    return counts;
  }, [searched, scope]);
  const list = useMemo(() => {
    const inScope = scope === "전국" ? pool : pool.filter(({ place }) => place.sido === scope);
    return [...inScope].sort((a, b) => (sort === "near" ? a.km - b.km : 0) || a.place.name.localeCompare(b.place.name, "ko"));
  }, [pool, scope, sort]);
  const selected = list.find(({ place }) => place.id === selectedId) ?? null;

  const pins = useMemo<MapPin[]>(() => {
    const one = ({ place }: Row): MapPin => ({ id: place.id, lat: place.lat, lng: place.lng, label: place.name, caption: place.name, color: KIND_COLOR[place.kind], glyph: KIND_GLYPH[place.kind] });
    if (scope !== "전국") return list.map(one);
    const groups: MapPin[] = [];
    for (const sido of SIDO) {
      const count = perSido.get(sido.name) ?? 0;
      const point = sidoLabelPoint(sido.name) ?? sido;
      const [dLat, dLng] = CLUSTER_NUDGE[sido.name] ?? [0, 0];
      if (count) groups.push({ id: `${GROUP_PREFIX}${sido.name}`, lat: point.lat + dLat, lng: point.lng + dLng, label: `${sido.name} ${count}곳`, count, caption: sido.name });
    }
    return selected ? [...groups, one(selected)] : groups;
  }, [scope, list, perSido, selected]);

  const filtered = Boolean(needle) || kinds.length > 0;
  const clearFilters = () => { setQuery(""); setKinds([]); };
  const chooseScope = useCallback((next: Scope) => {
    setPicked(next);
    setSelectedId(null);
    // 휴대폰에서는 지도가 쪽 위에 있으니 지역을 바꾸면 위로 올라가 지도부터 보이게 한다.
    if (!window.matchMedia("(min-width: 768px)").matches) window.scrollTo({ top: 0 });
  }, []);
  const toggleKind = (kind: PlaceKind) => setKinds((prev) => (prev.includes(kind) ? prev.filter((item) => item !== kind) : [...prev, kind]));

  const selectFromMap = useCallback((id: string) => {
    if (id.startsWith(GROUP_PREFIX)) { chooseScope(id.slice(GROUP_PREFIX.length) as SidoName); return; }
    setSelectedId(id);
    // 지도에서 고르면 목록의 그 카드가 보이게 한다.
    requestAnimationFrame(() => cardRefs.current.get(id)?.scrollIntoView({ block: "nearest" }));
  }, [chooseScope]);

  // 고른 지역 칩이 가로로 넘쳐 안 보이면 그 칩까지만 옆으로 민다(쪽은 움직이지 않는다).
  useEffect(() => {
    const strip = regionsRef.current;
    const chip = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!strip || !chip) return;
    const left = chip.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + chip.offsetWidth > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = Math.max(0, left - 16);
  }, [scope]);

  // 0-9 결과 0개: 결과를 가장 많이 늘리는 조건 하나를 버튼으로.
  const widen = (() => {
    if (list.length) return null;
    if (kinds.length && scope !== "전국") return { label: "종류 거르기 빼기", run: () => setKinds([]) };
    if (scope !== "전국" && pool.length) return { label: `전국에서 ${pool.length}곳 보기`, run: () => chooseScope("전국") };
    if (filtered) return { label: "필터 지우기", run: clearFilters };
    return { label: "전국 보기", run: () => chooseScope("전국") };
  })();

  const korea = scope === "전국";
  const open = Boolean(selected) && wide;
  // 네이버 지도는 내 동네를 가운데로 시작한다(동네를 고르고, 그 시·도를 보고 있을 때). 그린 지도는 시·도에 맞춰 보인다.
  const focus = useMemo<MapFocus | null>(() => (chosen && scope === region.sido ? { lat: region.lat, lng: region.lng, zoom: 12 } : null), [chosen, scope, region]);
  const course = selected ? placeCourse(selected.place.id) : null;
  const lines = useMemo<MapLine[]>(() => (selected && course ? [{ id: selected.place.id, path: course.path }] : []), [selected, course]);
  const myKm = (km: number) => (chosen ? km : null);
  const mapLabel = korea ? `전국 좋은 장소 지도. 시·도 ${pins.filter((pin) => pin.id.startsWith(GROUP_PREFIX)).length}곳에 장소 ${pool.length}곳` : `${scope} 좋은 장소 지도. 장소 ${list.length}곳`;
  // 지도 가장자리는 출처 표시와 고른 장소 칸이 덮는다. 핀이 그 밑에 들어가지 않게 그만큼 비워 둔다(px).
  const mapPadding = useMemo(() => {
    if (!wide) return korea ? { bottom: 10 } : { top: 44, bottom: 30 };
    const credit = desk ? 30 : 46;
    if (desk) return { top: korea ? 0 : 44, right: open ? 392 : 0, bottom: credit };
    return { top: korea ? 0 : 44, bottom: open ? 300 : credit };
  }, [wide, desk, korea, open]);

  return (
    <div className="pl" data-scope={korea ? "korea" : "region"} data-open={open || undefined}>
      <OfflineBand />
      <header className="pl-band">
        <div className="pl-head">
          <div>
            <h1 id="page-title">좋은 장소</h1>
            <p className="pl-head-meta">{chosen ? <>내 동네 <b>{region.label}</b></> : "동네 고르면 가까운 순"}</p>
          </div>
          <div className="pl-head-actions">
            <OverlayButton overlay="region" className="ui-btn ui-btn--secondary pl-head-btn"><IconPin size={18} />{chosen ? "동네 바꾸기" : "내 동네 고르기"}</OverlayButton>
            <a className="ui-btn ui-btn--secondary pl-head-btn pl-head-tell" href={mailto("장소 알려 주기")}><IconMail size={18} />장소 알려 주기</a>
          </div>
        </div>
        <div className="pl-regions" role="group" aria-label="지역 바로가기" ref={regionsRef}>
          <button type="button" className="pl-region" aria-pressed={scope === "전국"} onClick={() => chooseScope("전국")}>
            <b>전국</b><span className="num">{pool.length}</span>
          </button>
          {SIDO.map((sido) => {
            const count = perSido.get(sido.name) ?? 0;
            return (
              <button key={sido.name} type="button" className="pl-region" data-zero={count ? undefined : true} aria-pressed={scope === sido.name} onClick={() => chooseScope(sido.name)}>
                <b>{sido.name}</b><span className="num">{count}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="pl-body">
        <section className="pl-pane" aria-label="장소 목록">
          <div className="pl-tools">
            <div className="ui-search">
              <IconSearch size={18} />
              <input className="ui-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="장소·동네 검색" aria-label="장소·동네 검색" enterKeyHint="search" autoComplete="off" />
            </div>
            <div className="pl-kinds" role="group" aria-label="종류">
              {PLACE_KINDS.filter((kind) => perKind.get(kind) || kinds.includes(kind)).map((kind) => (
                <FilterChip key={kind} pressed={kinds.includes(kind)} onClick={() => toggleKind(kind)}>
                  <KindIcon kind={kind} size={18} />{kind}<span className="pl-n">{perKind.get(kind) ?? 0}</span>
                </FilterChip>
              ))}
              {filtered && <button type="button" className="pl-clear" onClick={clearFilters}><IconClose size={15} />필터 지우기</button>}
            </div>
            <div className="pl-bar">
              <p className="pl-count" role="status">
                <b className="num">{list.length}</b>곳<span>{scope}{filtered ? " · 거른 결과" : ""}</span>
              </p>
              {chosen
                ? <Segmented label="정렬" options={SORTS} value={sort} onChange={setSort} />
                : <OverlayButton overlay="region" className="pl-near">가까운 순으로 보기</OverlayButton>}
            </div>
          </div>

          <div className="pl-scroll">
            {list.length ? (
              <ul className="pl-list">
                {list.map(({ place, km }) => {
                  const on = place.id === selectedId;
                  return (
                    <li key={place.id} className="pl-item" data-on={on || undefined} ref={(node) => { if (node) cardRefs.current.set(place.id, node); else cardRefs.current.delete(place.id); }}>
                      <button type="button" className="pl-card" aria-pressed={on} onClick={() => setSelectedId(on ? null : place.id)}>
                        <span className="pl-card-main">
                          <b className="pl-card-name">{place.name}</b>
                          <span className="pl-card-meta">
                            <KindLabel kind={place.kind} />
                            <span>{placeArea(place)}</span>
                            {place.course && <span>{place.course}</span>}
                            <PlaceCardExtras place={place} />
                          </span>
                        </span>
                        {chosen && <span className="pl-km"><b className="num">{kmText(km)}</b>km</span>}
                      </button>
                      {on && !wide && <PlaceDetail place={place} km={myKm(km)} onClose={() => setSelectedId(null)} variant="inline" />}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={<IconPlaces size={28} />} title="조건 하나를 빼 볼까요?" action={widen && <Button onClick={widen.run}>{widen.label}</Button>}>
                {scope} · {query.trim() ? `‘${query.trim()}’ · ` : ""}맞는 곳 없음
              </EmptyState>
            )}
            <div className="pl-foot">
              <p className="pl-note">자료 기준일 {formatFullDay(PLACES_AS_OF)} · 거리는 곧게 잰 대략 · 후기·별점 준비 중</p>
              <p className="pl-note"><a className="pl-tell" href={mailto("장소 알려 주기")}>빠진 곳 알려 주기</a></p>
              {/* 휴대폰에서는 지도가 좁아 출처 글이 지도를 가리므로 여기(목록 아래)에 적고, 지도에는 이리로 오는 링크만 둔다. */}
              <p className="pl-note pl-credit" id="map-credit">{KOREA_MAP_CREDIT}</p>
            </div>
          </div>
        </section>

        <section className="pl-map" aria-label="지도">
          <WebMap pins={pins} selectedId={selected?.place.id ?? null} onSelect={selectFromMap} sido={korea ? null : scope} fit={korea ? "korea" : "pins"} names={!korea} padding={mapPadding} label={mapLabel} cluster={!korea} focus={focus} lines={lines} />
          <a className="pl-credit-link" href="#map-credit">지도 출처</a>
          {!korea && (
            <div className="pl-map-top">
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => chooseScope("전국")}><IconChevronLeft size={15} />전국 보기</button>
            </div>
          )}
          {selected && wide && <PlaceDetail key={selected.place.id} place={selected.place} km={myKm(selected.km)} onClose={() => setSelectedId(null)} variant={desk ? "panel" : "sheet"} />}
        </section>
      </div>
    </div>
  );
}
