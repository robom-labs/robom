"use client";
// 장소 찾기(LAYOUT_MAP 8, 틀 C 전체 폭): 위 띠(머리줄 + 지역 바로가기) → 왼쪽 목록 칸 400px(검색·종류 칩·개수·정렬·카드) + 가운데 지도 + 지도 위 오른쪽에 뜬 고른 장소 칸 360px.
// 처음 그릴 때(서버·봇)와 동네를 안 고른 사람은 전국에서 시작한다. 동네를 골랐으면 그 시·도가 기본이고 가까운 순이다.
// 후기·별점·편의 시설은 확인된 자료가 없어 싣지 않는다(고른 장소 칸에 "후기 · 아직 없어요").
// 지도는 네이버 지도 JS v3(WebMap: 휠 바로 확대·배율별 보기·지도에 더 보기, §15-19). 열쇠가 없거나 못 불러오면 그린 지도(SVG)로 대신한다.
// 목록은 지도 안 장소만("지도 안 n곳") 따라 바뀌고, 지도 자리(가운데·배율)는 주소(?c=위도,경도&z=배율)에 남아 새로고침·공유해도 같은 자리.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconClose, IconMail, IconPin, IconPlaces, IconSearch } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { OfflineBand } from "@/components/states/States";
import { A, Button, EmptyState, FilterChip, Segmented } from "@/components/ui";
import { KOREA_MAP_CREDIT } from "@/components/KoreaMap";
import { WebMap, type MapFrame, type MapLine, type MapPin, type MapViewState } from "@/components/WebMap";
import { boundsOf, inBounds, parseViewQuery, viewQuery } from "@/components/map/lod";
import { amenitiesOf } from "@/data/place-info";
import { PLACES_AS_OF, placesOn, type Place } from "@/data/places";
import { COURSE_CREDIT, DURUNUBI_CREDIT, courseText, placeCourse, placeCourseCard } from "@/data/places-courses";
import { distanceKm, SIDO, type SidoName } from "@/data/regions";
import { formatFullDay } from "@/lib/dates";
import { useLocation, useRegion } from "@/lib/region-store";
import { useToday } from "@/lib/use-today";
import { mailto } from "@/lib/site";
import { CourseText, KIND_COLOR, KIND_FILTERS, KIND_GLYPH, KindIcon, KindLabel, PlaceCardExtras, kindFilter, kindIconOf, type KindFilterId } from "./kinds";
import { kmText, placeArea, PlaceDetail } from "./PlacePanel";
import { PlaceThumb } from "./PlacePhotos";
import { useRegionChosen } from "./use-region-chosen";

type Scope = SidoName | "전국";
type Sort = "near" | "name";
type Row = { place: Place; km: number };

const SORTS = [{ value: "near", label: "내 동네 먼저" }, { value: "name", label: "이름 순" }] as const;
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
  const here = useLocation().status === "on";
  // 직접 고른 동네나 찾은 현재 위치가 있으면 그 동네에서, 아니면 전국에서 시작한다.
  const chosen = useRegionChosen() || here;
  const hydrated = useHydrated();
  const wide = useMedia("(min-width: 768px)");
  const desk = useMedia("(min-width: 1200px)");
  const [picked, setPicked] = useState<Scope | null>(null);
  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<readonly KindFilterId[]>([]);
  // 지역 칩을 누를 때마다 늘림(같은 칩을 다시 눌러도 지도가 그 지역으로 돌아가게).
  const [pickN, setPickN] = useState(0);
  // 지도가 멈췄을 때의 자리·범위(목록이 지도 안 장소로 따라 바뀜).
  const [mapState, setMapState] = useState<MapViewState | null>(null);
  // 주소의 ?c=&z=: 들어올 때 한 번 읽고(그 뒤로는 지도가 고쳐 씀), 하이드레이션이 끝난 뒤에 쓴다(서버 렌더와 같게).
  const [initialSearch] = useState(() => (typeof window === "undefined" ? "" : window.location.search));
  const urlView = useMemo(() => (hydrated ? parseViewQuery(initialSearch) : null), [hydrated, initialSearch]);
  const [sortPick, setSort] = useState<Sort | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 고른 장소 코스: "코스 전체 보기"(누를 때마다 n 이 늘어 다시 맞춤) · "크게 보기"(지도만 화면 가득, §15-23).
  const [courseFit, setCourseFit] = useState<{ id: string; n: number } | null>(null);
  const [big, setBig] = useState(false);
  const bigBarRef = useRef<HTMLDivElement>(null);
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
  const pool = useMemo(() => (kinds.length ? searched.filter(({ place }) => kinds.includes(kindFilter(place.kind).id)) : searched), [searched, kinds]);
  // 지도 안(지도가 한 번 멈춘 뒤부터). 그 전(서버 렌더·첫 렌더)에는 고른 지역 안.
  const inMap = useCallback(({ place }: Row) => (mapState ? inBounds(place, mapState.bounds) : scope === "전국" || place.sido === scope), [mapState, scope]);
  const perSido = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { place } of pool) counts.set(place.sido, (counts.get(place.sido) ?? 0) + 1);
    return counts;
  }, [pool]);
  // 종류 칩의 숫자: 지금 지도 안·검색 안에서 칩마다 몇 곳인지.
  const perKind = useMemo(() => {
    const counts = new Map<KindFilterId, number>();
    for (const row of searched) if (inMap(row)) { const id = kindFilter(row.place.kind).id; counts.set(id, (counts.get(id) ?? 0) + 1); }
    return counts;
  }, [searched, inMap]);
  const list = useMemo(() => [...pool.filter(inMap)].sort((a, b) => (sort === "near" ? a.km - b.km : 0) || a.place.name.localeCompare(b.place.name, "ko")), [pool, inMap, sort]);
  const selected = pool.find(({ place }) => place.id === selectedId) ?? null;

  // 지도에는 거른 장소 전부(지도가 배율에 맞춰 시·도 동그라미·묶음·핀으로 보인다). 핀 색·그림 = 종류 칩 색·그림.
  const pins = useMemo<MapPin[]>(() => pool.map(({ place }) => ({
    id: place.id, lat: place.lat, lng: place.lng, label: place.name, caption: place.name, group: place.sido, rank: place.course ? 1 : 0,
    color: KIND_COLOR[kindIconOf(place.kind)], glyph: KIND_GLYPH[kindIconOf(place.kind)], amenities: amenitiesOf(place),
  })), [pool]);

  const filtered = Boolean(needle) || kinds.length > 0;
  const clearFilters = () => { setQuery(""); setKinds([]); };
  const chooseScope = useCallback((next: Scope) => {
    setPicked(next);
    setPickN((n) => n + 1);
    setSelectedId(null);
    setCourseFit(null);
    // 휴대폰에서는 지도가 쪽 위에 있으니 지역을 바꾸면 위로 올라가 지도부터 보이게 한다.
    if (!window.matchMedia("(min-width: 768px)").matches) window.scrollTo({ top: 0 });
  }, []);
  const toggleKind = (kind: KindFilterId) => setKinds((prev) => (prev.includes(kind) ? prev.filter((item) => item !== kind) : [...prev, kind]));

  const selectFromMap = useCallback((id: string) => {
    setSelectedId(id);
    // 지도에서 고르면 목록의 그 카드가 보이게 한다.
    requestAnimationFrame(() => cardRefs.current.get(id)?.scrollIntoView({ block: "nearest" }));
  }, []);

  // 지도가 멈추면: 목록을 지도 안으로, 주소에 자리 저장(새로고침·공유해도 같은 자리).
  const urlTimer = useRef(0);
  const onMapView = useCallback((next: MapViewState) => {
    setMapState(next);
    window.clearTimeout(urlTimer.current);
    urlTimer.current = window.setTimeout(() => {
      const url = `${window.location.pathname}?${viewQuery(next.view)}${window.location.hash}`;
      if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(window.history.state, "", url);
    }, 250);
  }, []);
  useEffect(() => () => window.clearTimeout(urlTimer.current), []);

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
    if (kinds.length && searched.some(inMap)) return { label: "종류 거르기 빼기", run: () => setKinds([]) };
    if (pool.length) return { label: `전국에서 ${pool.length}곳 보기`, run: () => chooseScope("전국") };
    if (filtered) return { label: "필터 지우기", run: clearFilters };
    return { label: "전국 보기", run: () => chooseScope("전국") };
  })();

  const korea = scope === "전국";
  const open = Boolean(selected) && wide;
  // 지도 자리: 고른 지역(칩) → 주소에 저장된 자리 → 내 동네 가운데(배율 12) → 전국. key 가 바뀔 때만 지도가 옮겨 간다.
  const frame = useMemo<MapFrame>(() => {
    const fitCourse = courseFit ? placeCourse(courseFit.id) : null;
    if (courseFit && fitCourse) return { key: `course:${courseFit.id}:${courseFit.n}`, bounds: boundsOf(fitCourse.path.map(([lat, lng]) => ({ lat, lng })), 0.0015) ?? undefined, maxZoom: 17 };
    // 실내 트랙(선 없음): 건물 위치로 당긴다.
    const indoor = courseFit ? places.find((place) => place.id === courseFit.id) : undefined;
    if (courseFit && indoor) return { key: `course:${courseFit.id}:${courseFit.n}`, view: { lat: indoor.lat, lng: indoor.lng, zoom: 17 } };
    if (picked === "전국") return { key: `korea:${pickN}`, korea: true };
    if (picked) return { key: `sido:${picked}:${pickN}`, bounds: boundsOf(places.filter((place) => place.sido === picked)) ?? undefined, maxZoom: 13 };
    if (urlView) return { key: "url", view: urlView };
    if (hydrated && chosen) return { key: `near:${region.lat},${region.lng}`, view: { lat: region.lat, lng: region.lng, zoom: 12 } };
    return { key: "korea", korea: true };
  }, [courseFit, picked, pickN, places, urlView, hydrated, chosen, region]);
  // 코스 선: 고른 장소의 선은 늘, "코스 선" 층을 켜면 15배율부터 다른 장소 선도(확인한 OSM·두루누비 선만 싣는다). 그리는 동안 지도 출처 줄에 그 선의 출처.
  const lines = useMemo<MapLine[]>(() => pool.flatMap(({ place }) => { const course = placeCourse(place.id); return course ? [{ id: place.id, path: course.path, credit: course.credit }] : []; }), [pool]);
  const myKm = (km: number) => (chosen ? km : null);
  const mapLabel = `러닝 코스 지도. 지도 안 ${list.length}곳, 전체 ${pool.length}곳. 휠로 확대, 끌어서 이동`;
  // 지도 가장자리는 출처 표시와 고른 장소 칸이 덮는다. 핀이 그 밑에 들어가지 않게 그만큼 비워 둔다(px).
  const mapPadding = useMemo(() => {
    if (!wide) return korea ? { bottom: 10 } : { top: 44, bottom: 30 };
    const credit = desk ? 30 : 46;
    if (desk) return { top: korea ? 0 : 56, right: open ? 392 : 0, bottom: credit };
    return { top: korea ? 0 : 56, bottom: open ? 300 : credit };
  }, [wide, desk, korea, open]);

  const fitCourse = useCallback((id: string) => setCourseFit((prev) => ({ id, n: (prev?.n ?? 0) + 1 })), []);
  // 크게 보기: 선이 있는 곳은 코스, 실내 트랙은 건물 위치(같은 막대).
  const bigCourse = selected && big ? placeCourseCard(selected.place) : null;
  const closeBig = useCallback(() => {
    setBig(false);
    requestAnimationFrame(() => { window.dispatchEvent(new Event("resize")); document.querySelector<HTMLElement>(".pl-course-big")?.focus(); });
  }, []);
  // 크게 보기: 쪽 스크롤 멈춤, 네이버 지도에 새 크기 알림, 처음 초점은 닫기. Esc 로 닫고 초점은 지도·막대 안에서만 돈다.
  useEffect(() => {
    if (!big) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    requestAnimationFrame(() => { window.dispatchEvent(new Event("resize")); bigBarRef.current?.querySelector<HTMLElement>(".pl-big-close")?.focus(); });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); closeBig(); return; }
      if (event.key !== "Tab") return;
      const box = document.querySelector<HTMLElement>(".pl-map");
      if (!box) return;
      const items = [...box.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]')].filter((node) => node.offsetParent !== null && !node.closest(".pl-panel"));
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (!box.contains(document.activeElement)) { event.preventDefault(); first.focus(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => { root.style.overflow = before; window.removeEventListener("keydown", onKey, true); };
  }, [big, closeBig]);

  return (
    <div className="pl" data-scope={korea ? "korea" : "region"} data-open={open || undefined} data-big={bigCourse ? "" : undefined}>
      <OfflineBand />
      <header className="pl-band">
        <div className="pl-head">
          <div>
            <h1 id="page-title">러닝 코스</h1>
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
              {KIND_FILTERS.map((filter) => (
                <FilterChip key={filter.id} pressed={kinds.includes(filter.id)} onClick={() => toggleKind(filter.id)}>
                  <KindIcon kind={filter.icon} size={18} />{filter.id}<span className="pl-n">{perKind.get(filter.id) ?? 0}</span>
                </FilterChip>
              ))}
              {filtered && <button type="button" className="pl-clear" onClick={clearFilters}><IconClose size={15} />필터 지우기</button>}
            </div>
            <div className="pl-bar">
              <p className="pl-count" role="status">
                {mapState ? <>지도 안 <b className="num">{list.length}</b>곳</> : <><b className="num">{list.length}</b>곳</>}<span>{mapState ? "" : scope}{filtered ? `${mapState ? "" : " · "}거른 결과` : ""}</span>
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
                        <PlaceThumb place={place} />
                        <span className="pl-card-main">
                          <b className="pl-card-name">{place.name}</b>
                          <span className="pl-card-meta">
                            <KindLabel kind={place.kind} />
                            <span>{placeArea(place)}</span>
                          </span>
                          {(place.course || place.fee || place.sharedRoad || place.checkedAt) && (
                            <span className="pl-card-meta pl-card-more">
                              {place.course && <CourseText text={place.course} />}
                              <PlaceCardExtras place={place} />
                            </span>
                          )}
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
                {mapState ? "지도 안" : scope} · {query.trim() ? `‘${query.trim()}’ · ` : ""}맞는 곳 없음
              </EmptyState>
            )}
            <div className="pl-foot">
              <p className="pl-note">자료 기준일 {formatFullDay(PLACES_AS_OF)} · 거리는 곧게 잰 대략 · 후기·별점 준비 중</p>
              <p className="pl-note"><A className="pl-tell" href="/places/photo-credits/">사진·코스 선 출처</A></p>
              <p className="pl-note"><a className="pl-tell" href={mailto("장소 알려 주기")}>빠진 곳 알려 주기</a></p>
              {/* 휴대폰에서는 지도가 좁아 출처 글이 지도를 가리므로 여기(목록 아래)에 적고, 지도에는 이리로 오는 링크만 둔다. */}
              <p className="pl-note pl-credit" id="map-credit">{COURSE_CREDIT}(ODbL) · {DURUNUBI_CREDIT} · {KOREA_MAP_CREDIT}</p>
            </div>
          </div>
        </section>

        <section className="pl-map" aria-label={bigCourse ? `${selected!.place.name} 코스 크게 보기` : "지도"} role={bigCourse ? "dialog" : undefined} aria-modal={bigCourse ? true : undefined}>
          <WebMap pins={pins} selectedId={selected?.place.id ?? null} onSelect={selectFromMap} sido={korea ? null : scope} names padding={mapPadding} label={mapLabel} lod wheel="direct" layers frame={frame} onView={onMapView} onHome={() => chooseScope("전국")} lines={lines} />
          <a className="pl-credit-link" href="#map-credit">지도 출처</a>
          {selected && wide && <PlaceDetail key={selected.place.id} place={selected.place} km={myKm(selected.km)} onClose={() => setSelectedId(null)} variant={desk ? "panel" : "sheet"} onFitCourse={() => fitCourse(selected.place.id)} onBig={() => { fitCourse(selected.place.id); setBig(true); }} />}
          {bigCourse && selected && (
            <div className="pl-bigbar" ref={bigBarRef}>
              <b>{selected.place.name}</b>
              <span className="pl-bigbar-km">{bigCourse.kind === "line" ? `코스 ${courseText(bigCourse.course)}` : bigCourse.text}</span>
              <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => fitCourse(selected.place.id)}>{bigCourse.kind === "line" ? "코스 전체 보기" : "건물 위치 보기"}</button>
              <button type="button" className="ui-btn ui-btn--sm pl-big-close" onClick={closeBig}><IconClose size={16} />닫기<kbd>Esc</kbd></button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
