"use client";
// 장소 찾기: 왼쪽 목록(검색·종류·정렬) + 오른쪽 지도. 전국 보기는 시·도마다 묶음 핀 하나, 시·도를 고르면 그 지역 핀을 모두 보여 준다.
// 처음 그릴 때(서버·봇)는 전국, 브라우저에서는 고른 동네의 시·도가 기본이다. 후기·별점·편의 시설은 확인된 자료가 없어 싣지 않는다.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconArrowRight, IconChevronLeft, IconClose, IconExternal, IconPin, IconPlaces, IconSearch } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { A, Button, EmptyState, FilterChip, Segmented } from "@/components/ui";
import { KOREA_MAP_CREDIT, sidoLabelPoint } from "@/components/KoreaMap";
import { WebMap, type MapPin } from "@/components/WebMap";
import { naverMapUrl, PLACE_KINDS, PLACES, PLACES_AS_OF, type Place, type PlaceKind } from "@/data/places";
import { distanceKm, SIDO, sidoByName, type SidoName } from "@/data/regions";
import { formatFullDay } from "@/lib/dates";
import { useRegion } from "@/lib/region-store";
import { KIND_COLOR, kindStyle } from "./kinds";

type Scope = SidoName | "전국";
type Sort = "near" | "name";
type Row = { place: Place; km: number };

const SORTS = [{ value: "near", label: "내 동네 먼저" }, { value: "name", label: "이름 순" }] as const;
const GROUP_PREFIX = "sido:";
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

function kmText(km: number) {
  if (km < 10) return km.toFixed(1);
  return String(Math.round(km));
}

function PlaceFacts({ place }: { place: Place }) {
  return (
    <>
      <span className="pl-kind" style={kindStyle(place.kind)}>{place.kind}</span>
      <span>{place.sido === place.city.replace(/시$/, "") ? place.city : `${place.sido} ${place.city}`}</span>
      {place.course && <span>{place.course}</span>}
    </>
  );
}

export function PlacesBrowser() {
  const region = useRegion();
  const hydrated = useHydrated();
  const wide = useMedia("(min-width: 768px)");
  const desk = useMedia("(min-width: 1200px)");
  const [picked, setPicked] = useState<Scope | null>(null);
  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<readonly PlaceKind[]>([]);
  const [sort, setSort] = useState<Sort>("near");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cardRefs = useRef(new Map<string, HTMLLIElement>());
  const regionsRef = useRef<HTMLDivElement>(null);

  const scope: Scope = picked ?? (hydrated ? region.sido : "전국");

  const rows = useMemo<Row[]>(() => PLACES.map((place) => ({ place, km: distanceKm(region, place) })), [region]);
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
    const one = ({ place }: Row): MapPin => ({ id: place.id, lat: place.lat, lng: place.lng, label: place.name, caption: place.name, color: KIND_COLOR[place.kind] });
    if (scope !== "전국") return list.map(one);
    const groups: MapPin[] = [];
    for (const sido of SIDO) {
      const count = perSido.get(sido.name) ?? 0;
      const point = sidoLabelPoint(sido.name) ?? sido;
      if (count) groups.push({ id: `${GROUP_PREFIX}${sido.name}`, lat: point.lat, lng: point.lng, label: `${sido.name} ${count}곳`, count, caption: sido.name });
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

  const selectedSlug = selected ? sidoByName(selected.place.sido)?.slug : undefined;
  const mapLabel = scope === "전국" ? `전국 달리기 좋은 곳 지도. 시·도 ${pins.filter((pin) => pin.id.startsWith(GROUP_PREFIX)).length}곳에 장소 ${pool.length}곳` : `${scope} 달리기 좋은 곳 지도. 장소 ${list.length}곳`;
  // 지도 가장자리는 출처 표시와 고른 장소 카드가 덮는다. 핀이 그 밑에 들어가지 않게 그만큼 비워 둔다(px).
  const korea = scope === "전국";
  const open = Boolean(selected);
  const barOver = !korea || !desk;
  const mapPadding = useMemo(() => {
    if (!wide) return korea ? { bottom: 10 } : { top: 44, bottom: 30 };
    const credit = desk ? 30 : 46;
    if (korea) return desk ? { right: open ? 364 : 0, bottom: credit } : { bottom: open ? 196 : credit };
    return { top: 44, bottom: open ? (desk ? 136 : 196) : credit };
  }, [wide, desk, korea, open]);

  return (
    <div className="pl" data-scope={korea ? "korea" : "region"}>
      <header className="pl-band">
        <div className="pl-head">
          <div>
            <h1 id="page-title">달리기 좋은 곳</h1>
            <p className="pl-head-meta">
              장소 <b className="num">{PLACES.length}</b>곳<span className="pl-head-home"><i aria-hidden="true" />내 동네 {region.label}</span>
            </p>
          </div>
          <OverlayButton overlay="region" className="ui-btn ui-btn--primary pl-head-btn"><IconPin size={18} />내 동네 고르기</OverlayButton>
        </div>
        <div className="pl-regions" role="group" aria-label="지역" ref={regionsRef}>
          <button type="button" className="pl-region" aria-pressed={scope === "전국"} onClick={() => chooseScope("전국")}>
            <b>전국</b><span className="num">{pool.length}</span>
          </button>
          {SIDO.map((sido) => (
            <button key={sido.name} type="button" className="pl-region" aria-pressed={scope === sido.name} onClick={() => chooseScope(sido.name)}>
              <b>{sido.name}</b><span className="num">{perSido.get(sido.name) ?? 0}</span>
            </button>
          ))}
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
                  <i className="pl-dot" style={kindStyle(kind)} aria-hidden="true" />{kind}<span className="pl-n">{perKind.get(kind) ?? 0}</span>
                </FilterChip>
              ))}
              {filtered && <button type="button" className="pl-clear" onClick={clearFilters}><IconClose size={15} />필터 지우기</button>}
            </div>
            <div className="pl-bar">
              <p className="pl-count" role="status">
                <span>{scope}</span><b className="num">{list.length}</b>곳
              </p>
              <Segmented label="정렬" options={SORTS} value={sort} onChange={setSort} />
            </div>
          </div>

          <div className="pl-scroll">
          {list.length ? (
            <ul className="pl-list">
              {list.map(({ place, km }) => {
                const on = place.id === selectedId;
                const slug = sidoByName(place.sido)?.slug;
                return (
                  <li key={place.id} className="pl-item" data-on={on || undefined} ref={(node) => { if (node) cardRefs.current.set(place.id, node); else cardRefs.current.delete(place.id); }}>
                    <button type="button" className="pl-card" aria-pressed={on} onClick={() => setSelectedId(on ? null : place.id)}>
                      <span className="pl-card-main">
                        <b className="pl-card-name">{place.name}</b>
                        <span className="pl-card-meta"><PlaceFacts place={place} /></span>
                      </span>
                      <span className="pl-km"><b className="num">{kmText(km)}</b>km</span>
                    </button>
                    {on && (
                      <div className="pl-more">
                        <A className="ui-btn ui-btn--secondary ui-btn--sm" href={naverMapUrl(place)}>네이버 지도에서 보기<IconExternal size={15} /></A>
                        {slug && <A className="ui-btn ui-btn--quiet ui-btn--sm" href={`/places/${slug}/#${place.id}`}>{place.sido} 장소 모두<IconArrowRight size={15} /></A>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={<IconPlaces size={28} />} title="맞는 곳이 없어요" action={filtered ? <Button onClick={clearFilters}>필터 지우기</Button> : <Button onClick={() => chooseScope("전국")}>전국 보기</Button>} />
          )}
          <p className="pl-note">자료 기준일 {formatFullDay(PLACES_AS_OF)} · 거리는 대략이에요</p>
          {/* 휴대폰에서는 지도가 좁아 출처 글이 지도를 가리므로 여기(목록 아래)에 적고, 지도에는 이리로 오는 링크만 둔다. */}
          <p className="pl-note pl-credit" id="map-credit">{KOREA_MAP_CREDIT}</p>
          </div>
        </section>

        <section className="pl-map" aria-label="지도">
          <WebMap pins={pins} selectedId={selected?.place.id ?? null} onSelect={selectFromMap} sido={scope === "전국" ? null : scope} fit={scope === "전국" ? "korea" : "pins"} names={scope !== "전국"} padding={mapPadding} label={mapLabel} />
          <a className="pl-credit-link" href="#map-credit">지도 출처</a>
          {scope !== "전국" && (
            <div className="pl-map-top">
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => chooseScope("전국")}><IconChevronLeft size={15} />전국 보기</button>
            </div>
          )}
          {selected && (
            <aside className="pl-over" aria-label="고른 장소" data-wide={barOver || undefined}>
              <div className="pl-over-main">
                <h2>{selected.place.name}</h2>
                <p className="pl-card-meta"><PlaceFacts place={selected.place} /><span>내 동네에서 약 {kmText(selected.km)}km</span></p>
              </div>
              <div className="pl-over-actions">
                <A className="ui-btn ui-btn--secondary" href={naverMapUrl(selected.place)}>네이버 지도에서 보기<IconExternal size={16} /></A>
                {selectedSlug && <A className="ui-btn ui-btn--quiet" href={`/places/${selectedSlug}/#${selected.place.id}`}>{selected.place.sido} 장소 모두<IconArrowRight size={16} /></A>}
                <button type="button" className="pl-over-close" onClick={() => setSelectedId(null)} aria-label="고른 장소 닫기" title="닫기"><IconClose size={18} /></button>
              </div>
            </aside>
          )}
        </section>
      </div>
    </div>
  );
}
