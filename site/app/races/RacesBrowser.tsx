"use client";
// 대회 찾기 화면: 왼쪽 필터 · 가운데 목록(표)/달력/지도 · 오른쪽 고른 대회 요약. 필터와 고른 대회는 상태로 바로 바뀐다.
import { useMemo, useState } from "react";
import { IconCalendar, IconChevronRight, IconFilter, IconList, IconMap, IconPin } from "@/components/icons";
import { KoreaMap, type MapPin } from "@/components/KoreaMap";
import { RaceCard } from "@/components/RaceCard";
import { A, Button, Card, DataTable, DistanceChip, FilterChip, PageHeader, Segmented, StateLabel, type Column } from "@/components/ui";
import { DISTANCE_GROUPS, registrationState, regText, STATUS_LABEL, type DistanceGroup, type RaceRow, type RegState } from "@/data/races";
import { distanceKm, SIDO_NAMES, type SidoName } from "@/data/regions";
import { dayNumber, dday, daysUntil, formatDay, formatFullDay, monthKey, monthLabel, weekday } from "@/lib/dates";
import { useRegion } from "@/lib/region-store";
import { won } from "@/lib/site";
import { useToday } from "@/lib/use-today";

type View = "list" | "calendar" | "map";
type Reg = "all" | RegState["key"];
type Item = RaceRow & { reg: RegState; left: number | null; near: number };

const VIEWS = [
  { value: "list", label: "목록", icon: <IconList size={16} /> },
  { value: "calendar", label: "달력", icon: <IconCalendar size={16} /> },
  { value: "map", label: "지도", icon: <IconMap size={16} /> },
] as const;
const REG_OPTIONS: { key: Reg; label: string }[] = [
  { key: "all", label: "전체" }, { key: "open", label: "접수 중" }, { key: "soon", label: "접수 전" }, { key: "closed", label: "접수 마감" }, { key: "unknown", label: "공식 사이트 확인" },
];

function Dists({ race, max = 4 }: { race: RaceRow; max?: number }) {
  if (!race.distances.length) return <span className="ui-meta">종목은 공식 사이트</span>;
  return <span className="rc-dists">{race.distances.slice(0, max).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}{race.distances.length > max && <span className="ui-meta">+{race.distances.length - max}</span>}</span>;
}

function QuickView({ race, today }: { race: Item; today: string }) {
  return (
    <Card as="aside" className="rc-quick" aria-label="고른 대회">
      <p className="rc-quick-state">{race.date ? <StateLabel state={race.reg.key}>{regText(race.reg)}</StateLabel> : <span className="ui-chip">{STATUS_LABEL[race.status]}</span>}</p>
      <h2>{race.name}</h2>
      {race.date
        ? <p className="rc-quick-dday"><b className="num">{dday(race.date, today)}</b><span>{formatFullDay(race.date)}</span></p>
        : <p className="rc-quick-dday"><b>날짜 미정</b><span>{race.prevDate ? `지난 대회 ${formatFullDay(race.prevDate)}` : "공식 발표 전"}</span></p>}
      <dl className="ui-dl">
        <dt>장소</dt><dd>{race.sido}{race.city ? ` ${race.city}` : ""}{race.venue ? ` · ${race.venue}` : ""}</dd>
        <dt>종목</dt><dd><Dists race={race} max={6} /></dd>
        <dt>참가비</dt><dd>{race.feeFrom != null ? `${won(race.feeFrom)}부터` : "공식 사이트에서 확인"}</dd>
        {race.regOpen && <><dt>접수 시작</dt><dd>{formatDay(race.regOpen)}</dd></>}
        {race.regClose && <><dt>접수 마감</dt><dd>{formatDay(race.regClose)}</dd></>}
      </dl>
      <Button variant="primary" block href={`/races/${race.id}/`}>자세히 보기 <IconChevronRight size={16} /></Button>
    </Card>
  );
}

export function RacesBrowser({ rows, asOf }: { rows: RaceRow[]; asOf: string }) {
  const today = useToday();
  const region = useRegion();
  const [view, setView] = useState<View>("list");
  const [sido, setSido] = useState<SidoName | "all">("all");
  const [groups, setGroups] = useState<DistanceGroup[]>([]);
  const [reg, setReg] = useState<Reg>("all");
  const [month, setMonth] = useState<string>("all");
  const [withTba, setWithTba] = useState(false);
  const [nearFirst, setNearFirst] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  // 오늘 기준으로 지난 대회는 빼고, 접수 상태·남은 날·내 동네에서의 거리를 붙인다.
  const items: Item[] = useMemo(() => rows
    .filter((race) => !race.date || daysUntil(race.date, today) >= 0)
    .map((race) => ({ ...race, reg: registrationState(race, today), left: race.date ? daysUntil(race.date, today) : null, near: distanceKm(region, race) })), [rows, today, region]);

  const base = useMemo(() => items.filter((race) =>
    (withTba || race.date)
    && (sido === "all" || race.sido === sido)
    && (!groups.length || race.distances.some((item) => groups.includes(item.group)))
    && (reg === "all" || (race.date != null && race.reg.key === reg))), [items, withTba, sido, groups, reg]);
  const months = useMemo(() => [...new Set(base.filter((race) => race.date).map((race) => monthKey(race.date!)))].sort(), [base]);
  const shown = useMemo(() => {
    const list = base.filter((race) => month === "all" || (race.date && monthKey(race.date) === month));
    return nearFirst ? [...list].sort((a, b) => a.near - b.near) : list;
  }, [base, month, nearFirst]);

  const filtered = sido !== "all" || groups.length > 0 || reg !== "all" || month !== "all" || withTba || nearFirst;
  const clear = () => { setSido("all"); setGroups([]); setReg("all"); setMonth("all"); setWithTba(false); setNearFirst(false); setSpot(null); };
  const selected = shown.find((race) => race.id === picked) ?? shown[0] ?? null;
  const count = (key: RegState["key"]) => items.filter((race) => race.date && race.reg.key === key).length;

  const columns: Column<Item>[] = [
    { key: "date", label: "날짜", width: "84px", sort: (race) => (race.date ? dayNumber(race.date) : null), render: (race) => race.date
      ? <span className="rc-date"><b className="num">{`${Number(race.date.slice(5, 7))}.${Number(race.date.slice(8, 10))}`}</b><small data-sat={weekday(race.date) === "토" || undefined}>{weekday(race.date)}</small><em>{dday(race.date, today)}</em></span>
      : <span className="rc-date"><b>미정</b>{race.prevDate && <em>작년 {Number(race.prevDate.slice(5, 7))}월</em>}</span> },
    { key: "name", label: "대회", sort: (race) => race.name, render: (race) => <span className="rc-name"><A href={`/races/${race.id}/`} onClick={(event) => event.stopPropagation()}>{race.name}</A><Dists race={race} /></span> },
    { key: "sido", label: "지역", width: "72px", sort: (race) => race.sido, render: (race) => <span className="rc-where"><b>{race.sido}</b>{race.city && <small>{race.city}</small>}</span> },
    { key: "reg", label: "접수 상태", width: "118px", sort: (race) => (race.regClose ? dayNumber(race.regClose) : race.regOpen ? dayNumber(race.regOpen) + 10000 : null), render: (race) => race.date ? <span className="rc-reg"><StateLabel state={race.reg.key}>{race.reg.label}</StateLabel>{race.reg.detail && <small>{race.reg.detail}</small>}</span> : <span className="ui-meta">날짜 발표 전</span> },
    { key: "fee", label: "참가비", width: "96px", align: "right", sort: (race) => race.feeFrom, render: (race) => race.feeFrom != null ? <span className="rc-fee">{won(race.feeFrom)}~</span> : <span className="ui-meta">공식 사이트</span> },
  ];

  // 달력: 고른 달(없으면 첫 달)의 날짜 칸.
  const calMonth = month !== "all" ? month : months[0] ?? monthKey(today);
  const calRaces = base.filter((race) => race.date && monthKey(race.date) === calMonth);
  const calCells = useMemo(() => {
    const [year, mon] = calMonth.split("-").map(Number);
    const first = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7; // 월요일 시작
    const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
    return [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, index) => index + 1)];
  }, [calMonth]);

  // 지도: 같은 시군구 대회를 핀 하나로 묶는다.
  const spots = useMemo(() => {
    const map = new Map<string, { pin: MapPin; races: Item[] }>();
    for (const race of shown) {
      const key = `${race.sido} ${race.city ?? ""}`.trim();
      const entry = map.get(key) ?? { pin: { id: key, lat: race.lat, lng: race.lng, label: key, count: 0 }, races: [] };
      entry.races.push(race); entry.pin.count = entry.races.length; entry.pin.label = `${key} 대회 ${entry.races.length}개`;
      map.set(key, entry);
    }
    return [...map.values()];
  }, [shown]);
  const spotRaces = spots.find((item) => item.pin.id === spot)?.races ?? shown;

  return (
    <>
      <PageHeader
        title="대회"
        meta={<span className="rc-summary"><span>접수 중 <b>{count("open")}</b></span><span>접수 전 <b>{count("soon")}</b></span><span>날짜 나온 대회 <b>{items.filter((race) => race.date).length}</b></span><span>자료 기준일 {formatDay(asOf)}</span></span>}
        action={<Segmented label="보기 방식" options={VIEWS} value={view} onChange={(next) => setView(next)} />}
      />
      <div className="rc" data-view={view}>
        <Card as="section" className="rc-filter" aria-label="필터" id="race-filter" data-open={filterOpen}>
          <div className="rc-filter-head"><h2>필터</h2><button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={clear} disabled={!filtered}>필터 지우기</button></div>
          <details className="rc-fold" open>
            <summary>지역{sido !== "all" && <em>{sido}</em>}</summary>
            <div className="rc-chips rc-chips--grid" role="group" aria-label="지역">
              <FilterChip pressed={sido === "all"} onClick={() => setSido("all")}>전체</FilterChip>
              {SIDO_NAMES.map((name) => <FilterChip key={name} pressed={sido === name} onClick={() => setSido(name)}>{name}</FilterChip>)}
            </div>
            <label className="rc-check"><input type="checkbox" checked={nearFirst} onChange={(event) => setNearFirst(event.target.checked)} />내 동네({region.label})에서 가까운 순</label>
          </details>
          <details className="rc-fold" open>
            <summary>거리{groups.length > 0 && <em>{groups.length}개</em>}</summary>
            <div className="rc-chips" role="group" aria-label="거리">
              {DISTANCE_GROUPS.map((group) => (
                <button key={group.key} type="button" className="ui-dist rc-distbtn" data-g={group.key} aria-pressed={groups.includes(group.key)} onClick={() => setGroups((now) => (now.includes(group.key) ? now.filter((key) => key !== group.key) : [...now, group.key]))}>{group.label}</button>
              ))}
            </div>
          </details>
          <details className="rc-fold" open>
            <summary>접수 상태{reg !== "all" && <em>{REG_OPTIONS.find((item) => item.key === reg)?.label}</em>}</summary>
            <div className="rc-radios" role="group" aria-label="접수 상태">
              {REG_OPTIONS.map((option) => (
                <button key={option.key} type="button" aria-pressed={reg === option.key} onClick={() => setReg(option.key)}>
                  <span>{option.label}</span><b className="num">{option.key === "all" ? items.filter((race) => race.date).length : count(option.key)}</b>
                </button>
              ))}
            </div>
          </details>
          <details className="rc-fold" open>
            <summary>달{month !== "all" && <em>{Number(month.slice(5))}월</em>}</summary>
            <div className="rc-chips rc-chips--grid" role="group" aria-label="달">
              <FilterChip pressed={month === "all"} onClick={() => setMonth("all")}>전체</FilterChip>
              {months.map((key) => <FilterChip key={key} pressed={month === key} onClick={() => setMonth(key)}>{Number(key.slice(5))}월</FilterChip>)}
            </div>
          </details>
          <label className="rc-check"><input type="checkbox" checked={withTba} onChange={(event) => setWithTba(event.target.checked)} />날짜 미정 대회도 보기 ({items.filter((race) => !race.date).length})</label>
        </Card>

        <div className="rc-main">
          <div className="rc-count" role="status"><h2>대회 <b className="num">{shown.length}</b>개</h2><span className="row">{filtered && <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={clear}>필터 지우기</button>}<button type="button" className="ui-btn ui-btn--secondary ui-btn--sm rc-filter-toggle" aria-expanded={filterOpen} aria-controls="race-filter" onClick={() => setFilterOpen((now) => !now)}><IconFilter size={16} />필터{filtered ? " 켜짐" : ""}</button></span></div>

          {view === "list" && (
            <>
              <Card flush className="rc-table">
                <DataTable key={nearFirst ? "near" : "date"} caption="대회 목록" columns={columns} rows={shown} getKey={(race) => race.id} initialSort={nearFirst ? undefined : { key: "date", dir: "asc" }} selectedKey={selected?.id} onSelect={(race) => setPicked(race.id)} empty={<span className="rc-none">맞는 대회가 없어요. 필터를 지워 보세요.</span>} />
              </Card>
              <div className="rc-cards">
                {shown.map((race) => <RaceCard key={race.id} race={race} today={today} />)}
                {!shown.length && <p className="rc-none">맞는 대회가 없어요. 필터를 지워 보세요.</p>}
              </div>
            </>
          )}

          {view === "calendar" && (
            <Card className="rc-cal">
              <div className="rc-cal-months" role="group" aria-label="달 고르기">
                {months.map((key) => (
                  <button key={key} type="button" aria-pressed={key === calMonth} onClick={() => setMonth(key)}>
                    <b>{Number(key.slice(5))}월</b><small>{base.filter((race) => race.date && monthKey(race.date) === key).length}개</small>
                  </button>
                ))}
                {!months.length && <p className="rc-none">맞는 대회가 없어요. 필터를 지워 보세요.</p>}
              </div>
              <div className="rc-cal-body">
                <div className="rc-cal-grid" aria-label={monthLabel(calMonth)}>
                  {["월", "화", "수", "목", "금", "토", "일"].map((day) => <span key={day} className="rc-cal-wd" data-sun={day === "일" || undefined}>{day}</span>)}
                  {calCells.map((day, index) => {
                    if (!day) return <span key={`blank-${index}`} />;
                    const iso = `${calMonth}-${String(day).padStart(2, "0")}`;
                    const here = calRaces.filter((race) => race.date === iso);
                    return (
                      <span key={iso} className="rc-cal-day" data-has={here.length > 0 || undefined} data-today={iso === today || undefined}>
                        <b>{day}</b>
                        {here.slice(0, 2).map((race) => <button key={race.id} type="button" data-on={race.id === selected?.id || undefined} onClick={() => setPicked(race.id)} title={race.name}>{race.city?.replace(/[시군구]$/, "") ?? race.sido}</button>)}
                        {here.length > 2 && <small>+{here.length - 2}</small>}
                      </span>
                    );
                  })}
                </div>
                <div className="rc-cal-list">
                  <h3>{monthLabel(calMonth)} <small>대회 {calRaces.length}개</small></h3>
                  {calRaces.map((race) => (
                    <button key={race.id} type="button" className="rc-cal-item" aria-pressed={race.id === selected?.id} onClick={() => setPicked(race.id)}>
                      <small>{formatDay(race.date!)} · {race.sido}{race.city ? ` ${race.city}` : ""}</small>
                      <b>{race.name}</b>
                      <span><Dists race={race} /><StateLabel state={race.reg.key}>{regText(race.reg)}</StateLabel></span>
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {view === "map" && (
            <Card flush className="rc-map">
              <div className="rc-map-box"><KoreaMap pins={spots.map((item) => item.pin)} selectedId={spot} onSelect={(id) => setSpot(id === spot ? null : id)} sido={sido === "all" ? null : sido} fit={sido === "all" ? "korea" : "pins"} label={`대회 지도. ${spots.length}곳에서 대회 ${shown.length}개`} /></div>
              <div className="rc-map-list">
                <div className="rc-map-head"><h3><IconPin size={16} />{spot ?? "전체"} <small>대회 {spotRaces.length}개</small></h3>{spot && <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={() => setSpot(null)}>전체 보기</button>}</div>
                {spotRaces.slice(0, 40).map((race) => (
                  <button key={race.id} type="button" className="rc-cal-item" aria-pressed={race.id === selected?.id} onClick={() => { setPicked(race.id); setSpot(`${race.sido} ${race.city ?? ""}`.trim()); }}>
                    <small>{race.date ? formatDay(race.date) : "날짜 미정"} · {race.sido}{race.city ? ` ${race.city}` : ""}</small>
                    <b>{race.name}</b>
                    <span><Dists race={race} /></span>
                  </button>
                ))}
                {!spotRaces.length && <p className="rc-none">맞는 대회가 없어요. 필터를 지워 보세요.</p>}
                <p className="rc-map-note">핀은 대회가 열리는 시·군·구 자리예요.</p>
              </div>
            </Card>
          )}
        </div>

        {selected ? <QuickView race={selected} today={today} /> : <Card as="aside" className="rc-quick" aria-label="고른 대회"><p className="rc-none">맞는 대회가 없어요.</p><Button variant="secondary" block onClick={clear}>필터 지우기</Button></Card>}
      </div>
      <p className="rc-foot">대회 날짜·참가비·접수 일정은 각 대회 공식 사이트에서 확인한 값이에요. 신청 전에 공식 사이트를 한 번 더 확인해 주세요. <A className="link" href="/help/">틀린 정보 알리기</A></p>
    </>
  );
}
