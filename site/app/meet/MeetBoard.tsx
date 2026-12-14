"use client";
// 모임 화면: 정모 탭 = 정모 찾기(⑲ 19-M1 · MeetFind — 가까운 순 · 거르기 6 · 목록 | 지도 · PC 나란히) · 피드 탭.
// 정모를 누르면 상세 시트(모든 폭 · 장소 · 눈에 띄는 것 · 길찾기 · 참석). 손님은 동네별 개수만(62-15 ⑩). /meet/?mine=1 = 내 정모.
// 내 톡방 · 모임에서 보이는 나 · 모임 규칙은 찾기 아래.
import { useUnits } from "@/lib/prefs/display";
import { Fragment, useState } from "react";
import { A, buttonClass, PageHeader, toast } from "@/components/ui";
import {
  AgeLock, AttendButton, Avatar, IcCal, IcChat, IcMap, IcPin, IcPlus, IcRoute, IcThumb, IcUmbrella, IcUsers, RoomLimit, SanctionBar, TempPill, When,
  naverDirectionsUrl, runnerOf, type PreviewState,
} from "@/components/meet/parts";
import { OverlayButton } from "@/components/shell/OverlayButton";
import { useQueryParam } from "@/components/auth/hooks";
import { MeetFind, type FindMeet } from "@/components/meet/MeetFind";
import { useLiveDb } from "@/components/meet/live-db";
import { useWhere } from "@/lib/here";
import { usePreviewStateParam } from "@/components/meet/preview-state";
import { LiveAppeal, LiveBirthday, LiveStatus, TempAppeal, liveMeetSource, sanctionInfo, type MeetSource, type WhyLine } from "@/components/meet/live-source";
import { MeetStatus } from "@/components/meet/MeetStatus";
import { useGuestAsk, useGuestView } from "@/components/meet/guest-ask";
import { InfoDot } from "@/components/InfoDot";
import { atLimit, errorText } from "@/lib/live";
import { useLiveMeet } from "@/components/meet/live";
import { MeetCreate } from "@/components/meet/MeetCreate";
import { Sheet } from "@/components/meet/Sheet";
import { SpotMap } from "@/components/meet/SpotMap";
import {
  DEFAULT_MEET, HOME, PREVIEW_UNREAD, MEET_RULES, PREVIEW_JOINED_MEETS, PREVIEW_JOINED_ROOMS, ROOM_LIMIT, ROOM_LIMIT_PREMIUM,
  RUN_LIMIT, RUN_LIMIT_PREMIUM, meetPlace, meetPreview, whenOf, type Meet,
} from "@/data/meet-preview";
import { PLACES, naverMapUrl } from "@/data/places";
import { PREVIEW_LEDGER, TEMP_LABELS, TEMP_START, computeTemp, tempBand } from "@/data/meet-temp";
import { flagOn } from "@/data/meet-config";
import { sidoByName } from "@/data/regions";
import { RAIN_POP_LINE, rainForDay, rainIntensity } from "@/lib/weather/rain-text";
import { PREVIEW_ANCHOR, type PreviewClock } from "@/lib/preview-clock";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { useIsClient } from "@/lib/use-today";
import { byDistance, useMeetHome, type MeetHome } from "@/lib/meet-near";
import { openRoomWindow, roomHref } from "@/lib/meet-room-window";

const ME = runnerOf("피리");
/** 피리의 러닝 온도는 원장에서 계산한다(이야기 날짜 12/6 기준 — 화면의 날짜만 미리 보기 시계로 민다). */
const LEDGER = computeTemp(PREVIEW_LEDGER, { today: PREVIEW_ANCHOR });
const BAND_RANGE = { blue: "~35.9°", green: "36.0~37.9°", orange: "38.0~41.9°", coral: "42.0°~" } as const;
const unreadTotal = PREVIEW_UNREAD;

/** 미리 보기 자료(손님). 로그인 회원은 liveMeetSource 가 같은 모양으로 서버 자료를 준다. 날짜는 미리 보기 시계로 민 값(meetPreview). */
const PREVIEW_CACHE = new Map<number, MeetSource>();
function previewSource(clock: PreviewClock): MeetSource {
  const hit = PREVIEW_CACHE.get(clock.offset);
  if (hit) return hit;
  const view = meetPreview(clock);
  const source: MeetSource = {
    live: false,
    home: HOME,
    local: view.LOCAL_MEETS,
    near: view.NEAR_MEETS,
    nation: view.NATION_MEETS,
    defaultId: DEFAULT_MEET,
    myRooms: PREVIEW_JOINED_ROOMS.map((id) => view.findRoom(id)!),
    unread: unreadTotal,
    me: { name: ME.name, area: ME.area, meets: ME.meets, temp: LEDGER.value },
    why: LEDGER.lines.slice(-5).reverse().map((line, index) => ({ key: `${line.date}-${index}`, date: clock.at(line.date), label: TEMP_LABELS[line.kind], note: line.note, applied: line.applied })),
    findMeet: view.findMeet,
    findRoom: view.findRoom,
    roomLimit: { limit: ROOM_LIMIT, runLimit: RUN_LIMIT, run: 0 },
    joined: PREVIEW_JOINED_MEETS,
  };
  PREVIEW_CACHE.set(clock.offset, source);
  return source;
}

function useJoin(src: MeetSource) {
  const live = useLiveMeet();
  const [joined, setJoined] = useState<Set<string>>(() => new Set(PREVIEW_JOINED_MEETS));
  const [busy, setBusy] = useState<string | null>(null);
  if (src.live && live) {
    const mine = new Set(src.joined);
    const toggle = (meet: Meet) => {
      if (busy) return;
      setBusy(meet.id);
      void src.toggleJoin!(meet, mine.has(meet.id)).finally(() => setBusy(null));
    };
    return { joined: mine, toggle, going: (meet: Meet) => meet.going };
  }
  const toggle = (meet: Meet) => {
    setJoined((prev) => {
      const next = new Set(prev);
      if (next.has(meet.id)) next.delete(meet.id); else next.add(meet.id);
      return next;
    });
    toast(joined.has(meet.id) ? `참석 취소 · ${meet.title}` : `참석 · ${meet.title}`);
  };
  const going = (meet: Meet) => meet.going + (joined.has(meet.id) ? 1 : 0) - (PREVIEW_JOINED_MEETS.includes(meet.id) ? 1 : 0);
  return { joined, toggle, going };
}

/** 정모 장소 → 러닝 코스 상세(§55: 장소는 러닝 코스로 모음). 로봄 장소 목록에 있는 곳만. */
const courseHref = (place: { id: string; sido: string }) => {
  const slug = PLACES.some((item) => item.id === place.id) ? sidoByName(place.sido)?.slug : undefined;
  return slug ? `/places/${slug}/${place.id}/` : null;
};

/** view: 정모(/meet/) · 피드(/meet/feed/) — v2 틀 1차 진짜 주소. 위 탭은 두 주소를 잇는 링크. */
export function MeetBoard({ view = "meet" }: { view?: "meet" | "feed" }) {
  const units = useUnits();
  const live = useLiveMeet();
  const clock = usePreviewClock();
  const src = live ? liveMeetSource(live) : previewSource(clock);
  const { findMeet, findRoom, myRooms, unread: unreadTotal } = src;
  // 내 위치 기준(§55 · 62-A ③): 피드 거리 · 맨 위 기준 칩. 정모 찾기는 MeetFind 가 useBasePoint 로.
  const HOME: MeetHome = useMeetHome(src.home);
  const where = useWhere();
  const shown = where.shown;
  const baseLabel = shown ? (shown.dong ? `${shown.region.city} ${shown.dong.name}` : shown.region.label) : HOME.label;
  const mine = useQueryParam("mine") === "1";
  const guestView = useGuestView(src.live);
  const liveDb = useLiveDb();
  const tab = view;
  // ㉒ open 단계: /meet/feed/(v2 틀 1차로 새로 생긴 쪽)는 정모와 같은 곁칸을 그리되 프리미엄 한도 글 · 이름표는 뺀다(22-M1 몫이 쪽 하나 늘지 않게).
  const premiumCopy = PREMIUM_VISIBLE || view !== "feed";
  // /meet/feed/ 정적 HTML 엔 사람이 쓴 글(피드 글 · 톡 미리보기)과 온도 구간 글을 넣지 않는다 — 화면이 뜬 뒤 브라우저에서 그린다
  // (옛 /meet/ 피드 탭과 같음 · 설명 글 0). 자리는 같은 높이의 빈 틀로 잡아 둔다.
  const client = useIsClient();
  const later = view === "feed" && !client;
  const [opened, setOpened] = useState<FindMeet | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [created, setCreated] = useState<FindMeet[]>([]);
  const previewState = usePreviewStateParam();
  const state: PreviewState = src.state ?? previewState;
  const [appealedPreview, setAppealed] = useState(false);
  const appealed = src.live ? Boolean(src.sanction?.appealed) : appealedPreview;
  const [appealOpen, setAppealOpen] = useState(false);
  const [tempAppeal, setTempAppeal] = useState<WhyLine | null>(null);
  const { joined, toggle: toggleJoin, going } = useJoin(src);
  // 손님 문(3-1 B-9): 로그인 창구가 붙은 빌드에서 손님이 정모 열기 · 참석을 누르면 그 자리에서 로그인 시트.
  const askLogin = useGuestAsk(src.live);
  const toggle = (meet: Meet) => { if (askLogin("정모에 참석하려면")) return; toggleJoin(meet); };
  const selected: FindMeet | undefined = opened ?? undefined;
  const seen = new Set<string>();
  const allMeets: FindMeet[] = [...created, ...src.local, ...src.near, ...src.nation].filter((meet) => (seen.has(meet.id) ? false : (seen.add(meet.id), true)));
  const isJoined = (meet: FindMeet) => joined.has(meet.id) || meet.mine === "going" || meet.mine === "host" || created.some((item) => item.id === meet.id);
  const openMeet = (meet: FindMeet) => { setOpened(meet); setSheetOpen(true); };

  const openCreate = () => {
    if (askLogin("정모를 열려면")) return;
    if (state === "sanction") { toast("제재 중 · 정모 열기 막힘"); return; }
    // 회원: 서버가 막은 이유(여는 정모 한도 · 정모 막힘 · 온도 등)를 한 줄로. 숫자는 서버 상태 값만.
    const elig = live?.eligibility;
    if (elig && !elig.canOpenMeetup) {
      const hosting = elig.limits.meetupsHosting;
      toast(elig.meetupBlockers.includes("MEETUP_HOST_LIMIT") && hosting.limit !== null ? `여는 정모 ${hosting.limit}개까지 · 지금 ${hosting.used}개` : elig.meetupBlockers.map(errorText).join(" · "));
      return;
    }
    setCreateOpen(true);
  };
  const pick = () => {
    if (!selected) return null;
    const place = meetPlace(selected);
    const host = runnerOf(selected.host || "");
    const room = findRoom(selected.room);
    return (
      <div className="mt-pick-in">
        <div className="mt-pick-top">
          <When meet={selected} className="mt-when mt-when--pick" />
          <p className="mt-pick-title">{selected.title}</p>
          <p className="mt-pick-sub">{units.kmText(selected.km)}{selected.tags.includes("초보 환영") ? " · 초보 환영" : ""}{selected.recruiting ? ` · 모집 중 ${going(selected)}/${selected.cap}` : ""}</p>
        </div>
        <SpotMap place={place} spot={selected.hint ?? selected.spot} height={180} />
        <span className="mt-maplinks">
          <A className="mt-maplink" href={naverMapUrl(place)}><IcPin size={14} />네이버 지도</A>
          <A className="mt-maplink mt-maplink--way" href={naverDirectionsUrl(place)}><IcRoute size={14} />길찾기</A>
          {courseHref(place) && <A className="mt-maplink" href={courseHref(place)!}><IcMap size={14} />이 코스 보기</A>}
        </span>
        <dl className="mt-dl">
          <dt>장소</dt><dd>{place.name}{(selected.hint ?? selected.spot) ? ` · ${selected.hint ?? selected.spot}` : ""}<small>{selected.sido} {selected.city}</small></dd>
          <dt>날짜</dt><dd>{whenOf(selected).big}<small>{whenOf(selected).small}</small></dd>
          {selected.paces.length > 0 && <><dt>페이스</dt><dd><span className="num">{selected.paces.join(" · ")}</span> 페이스 조</dd></>}
          {selected.host && <><dt>연 사람</dt><dd className="mt-dd-host">{host.name} <TempPill value={host.temp} /></dd></>}
          {room && <><dt>톡방</dt><dd>{room.name}</dd></>}
          <dt>참석</dt><dd>{going(selected)} / {selected.cap}명<small>최소 {MEET_RULES.minPeople}명 · {MEET_RULES.cancelBeforeHours}시간 전</small></dd>
          {selected.rain && <><dt>날씨</dt><dd className="mt-dd-rain"><RainChip rain={selected.rain} daysAhead={whenOf(selected).diff} /><small>정모 시각 기상청 예보{rainIntensity(selected.rain.mm) ? ` · ${rainIntensity(selected.rain.mm)}` : ""}</small></dd></>}
        </dl>
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title={mine ? "내 정모" : tab === "meet" ? "정모" : "피드"}
        meta={<OverlayButton overlay="region" className="mf-base" aria-label={`기준 ${baseLabel} · 바꾸기`}><IcPin size={15} /><span className="nowrap">{baseLabel}</span></OverlayButton>}
        action={<button type="button" className={buttonClass({ variant: "primary" })} onClick={openCreate} disabled={state !== "normal"}><IcPlus size={16} />정모 열기</button>}
      />

      {live && <LiveStatus live={live} />}
      {state === "sanction" && <SanctionBar appealed={appealed} info={live ? sanctionInfo(live) : meetPreview(clock).SANCTION_PREVIEW} onAppeal={() => { if (live) { setAppealOpen(true); return; } setAppealed(true); toast("이의 신청 · 7일 안 결과 알림"); }} />}
      {live && <LiveAppeal live={live} open={appealOpen} onClose={() => setAppealOpen(false)} />}
      {live && <TempAppeal db={live.db} line={tempAppeal?.ledgerId ? { ledgerId: tempAppeal.ledgerId, label: tempAppeal.label, date: tempAppeal.date, applied: tempAppeal.applied } : null} onClose={() => setTempAppeal(null)} onDone={live.refresh} />}
      {state === "teen" ? <AgeLock>{live && <LiveBirthday live={live} />}</AgeLock> : <>
      {!mine && (
        <nav className="mt-tabs" aria-label="모임 보기">
          <A href="/meet/" aria-current={tab === "meet" ? "page" : undefined}>정모</A>
          <A href="/meet/feed/" aria-current={tab === "feed" ? "page" : undefined}>피드</A>
        </nav>
      )}

      {tab === "meet" || mine ? (
        <MeetFind mode={src.live ? "member" : guestView ? "guest" : "preview"} meets={allMeets} going={going} isJoined={isJoined}
          db={live?.db ?? liveDb ?? null} homeKey={live ? live.me.regionKey : `${src.home.sido} ${src.home.city}`} mine={mine}
          onOpen={openMeet} onCreate={openCreate} canCreate={state === "normal"} />
      ) : (
        <section className="mt-feed" aria-labelledby="mt-feed-h">
          <div className="ui-section-head">
            <h2 className="ui-h2" id="mt-feed-h">피드 <small className="mt-h2-meta">{HOME.city || HOME.label} 근처 · 가까운 순</small></h2>
          </div>
          {src.live ? <div className="mt-empty"><p>피드 · 새 앱과 함께</p></div> : <FeedList home={HOME} later={later} />}
        </section>
      )}

      <div className="mt-below mt-side">
        {!guestView && <>
          <section className="mt-rooms ui-card" aria-labelledby="mt-rooms-h">
            <div className="mt-side-head"><h2 id="mt-rooms-h">내 톡방</h2><A className="mt-more" href="/meet/chat/">톡방 목록{unreadTotal > 0 && <span className="mt-badge" aria-label={`안 읽은 톡 ${unreadTotal}`}>{unreadTotal}</span>}</A></div>
            <RoomLimit used={src.roomLimit.used ?? myRooms.length} run={src.roomLimit.run} limit={src.roomLimit.limit} runLimit={src.roomLimit.runLimit} premium={premiumCopy} />
            <ul className="mt-roomlist">
              {myRooms.map((room) => {
                const next = room.meetId ? findMeet(room.meetId) : undefined;
                return (
                  <li key={room.id}>
                    <A href={roomHref(room.id)} onClick={(event) => { event.preventDefault(); openRoomWindow(room.id); }} className="mt-roomlink">
                      <span className="mt-room-ic" data-type={room.type}>{room.type === "크루" ? <IcUsers size={20} /> : <IcPin size={20} />}</span>
                      <span className="mt-room-t">
                        <b>{room.name}</b>
                        {later ? <small aria-hidden="true">{"\u00a0"}</small> : <small>{room.last.who ? `${room.last.who}: ` : ""}{room.last.text}</small>}
                        {next && <small className="mt-room-next"><IcCal size={12} />다음 정모 {whenOf(next).big}</small>}
                      </span>
                      {room.unread > 0 && <span className="mt-badge" aria-label={`안 읽은 톡 ${room.unread}`}>{room.unread}</span>}
                    </A>
                  </li>
                );
              })}
            </ul>
            {!atLimit(src.roomLimit.used ?? myRooms.length, src.roomLimit.limit) && <A href="/meet/chat/" className="mt-slot"><span><IcPlus size={18} /></span>{src.roomLimit.limit === null ? "톡방 찾기" : `빈자리 ${src.roomLimit.limit - (src.roomLimit.used ?? myRooms.length)}개 · 톡방 찾기`}</A>}
          </section>
          <section className="mt-me ui-card" aria-labelledby="mt-me-h">
            <div className="mt-side-head"><h2 id="mt-me-h">모임에서 보이는 나</h2></div>
            <div className="mt-me-who"><Avatar name={src.me.name} size={44} /><span><b>{src.me.name}</b><small>{src.me.area}{src.me.meets !== null ? ` · 정모 ${src.me.meets}번` : ""}</small></span></div>
            <TempMeter value={src.me.temp} later={later} />
            <h3 className="mt-why-h">왜 바뀌었나</h3>
            {src.why.length === 0 && <p className="mt-why-rule">변화 없음 · 처음 {TEMP_START}°</p>}
            <ul className="mt-why">
              {src.why.map((line) => (
                <li key={line.key} data-dir={line.applied > 0 ? "up" : line.applied < 0 ? "down" : "zero"}>
                  <span className="mt-why-d">{Number(line.date.slice(5, 7))}월 {Number(line.date.slice(8, 10))}일</span>
                  <span className="mt-why-t">{line.label}{line.note && <small>{line.note}</small>}{line.appealable && <button type="button" className="mt-why-ap" onClick={() => setTempAppeal(line)}>이의 신청</button>}</span>
                  <b className="num">{line.applied > 0 ? "+" : line.applied < 0 ? "−" : "±"}{Math.abs(line.applied).toFixed(1)}</b>
                </li>
              ))}
            </ul>
            <InfoDot label="러닝 온도 규칙" className="mt-why-dot">하루 최대 +0.6 · 칭찬 30일 1번 · 제재 중 안 오름</InfoDot>
          </section>

        </>}
          <section className="mt-rules ui-card" aria-labelledby="mt-rules-h">
            <div className="mt-side-head">
              <h2 id="mt-rules-h">모임 규칙</h2>
              <InfoDot label="모임 규칙 더 보기" contentClassName="mt-rulemore">
                <span><b>정모 열기</b><span>{(live ? live.eligibility?.meetMinTempOn : flagOn("meet.create_min_temp")) ? `러닝 온도 ${MEET_RULES.tempToOpen}° · ` : ""}최소 {MEET_RULES.minPeople}명 · {MEET_RULES.capMin}~{MEET_RULES.capMax}명</span></span>
                <span><b>모이는 곳</b><span>네이버 지도 공공장소 · {MEET_RULES.openFrom}~{MEET_RULES.openTo}</span></span>
                <span><b>톡방 참여</b><span>{ROOM_LIMIT}개{premiumCopy && ` · 프리미엄 ${ROOM_LIMIT_PREMIUM}개`}</span></span>
                <span><b>크루방 운영</b><span>{RUN_LIMIT}개{premiumCopy && ` · 프리미엄 ${RUN_LIMIT_PREMIUM}개`}</span></span>
                <span><b>1:1 대화</b><span>없음</span></span>
              </InfoDot>
            </div>
            <ul className="mt-rulelist">
              <li><b>만 19세 이상</b><span>정모 · 크루방 · 톡방</span></li>
            </ul>
          </section>
      </div>

      {live && <MeetStatus live={live} />}

      </>}

      <MeetCreate open={createOpen} onClose={() => setCreateOpen(false)} temp={src.me.temp} live={live ?? undefined} onCreate={(meet) => {
        // 방금 연 정모는 목록에 바로(회원은 서버 목록이 다시 올 때까지) · 상세 시트.
        setCreated((prev) => [{ ...meet, mine: "host" }, ...prev.filter((item) => item.id !== meet.id)]);
        openMeet({ ...meet, mine: "host" });
        setCreateOpen(false);
        toast(`정모 열림 · 모집 중 1/${meet.cap} · ${MEET_RULES.minPeople}명부터 진행`);
      }} />

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="정모"
        footer={
          <>
            {selected?.room && <a className={buttonClass({ size: "lg" })} href={roomHref(selected.room)} onClick={(event) => { event.preventDefault(); openRoomWindow(selected.room); }}><IcChat size={17} />톡방</a>}
            {selected && <AttendButton joined={joined.has(selected.id)} onClick={() => toggle(selected)} primary size="lg" label="참석해요" name={selected.title} block />}
          </>
        }
      >
        {pick()}
      </Sheet>
    </>
  );
}

/** 러닝 온도(여기서는 크게). 막대는 30°~45°, 처음 온도 36.5° 눈금. */
function TempMeter({ value, later = false }: { value: number; later?: boolean }) {
  const at = (v: number) => `${((v - 30) / 15) * 100}%`;
  return (
    <div className="mt-meter">
      <div className="mt-meter-top"><TempPill value={value} big label /></div>
      {later
        ? <p className="mt-meter-band" aria-hidden="true">{"\u00a0"}</p>
        : <p className="mt-meter-band" data-band={tempBand(value).band}>{tempBand(value).word} 구간 · {BAND_RANGE[tempBand(value).band]}</p>}
      <div className="mt-meter-bar" aria-hidden="true"><i style={{ width: at(value) }} /><span style={{ left: at(TEMP_START) }} /></div>
      <p className="mt-meter-start" style={{ paddingLeft: `calc(${at(TEMP_START)} - 28px)` }}>처음 {TEMP_START}°</p>
    </div>
  );
}

/** later: 정적 HTML(브라우저가 그리기 전) — 글 칸은 같은 높이의 빈 틀(.mt-feed-skel)만. */
function FeedList({ home, later }: { home: MeetHome; later: boolean }) {
  const units = useUnits();
  const [cheered, setCheered] = useState<Set<string>>(() => new Set());
  const { FEED } = meetPreview(usePreviewClock());
  const posts = byDistance(FEED, home, (post) => post.area).map((entry) => entry.item);
  return (
    <ul className="mt-feedlist">
      {posts.map((post) => {
        const runner = runnerOf(post.who);
        const on = cheered.has(post.id);
        return (
          <li key={post.id} className="ui-card">
            <div className="mt-host"><Avatar name={post.who} size={36} /><span><b>{runner.name}</b><small>{[post.when, post.where, ...(post.area.startsWith(home.label) ? [] : [post.area])].map((part, index, list) => <Fragment key={index}>{index > 0 && " "}<span>{part}{index < list.length - 1 && " ·"}</span></Fragment>)}</small></span><TempPill value={runner.temp} /></div>
            {later ? <p className="mt-feed-text mt-feed-skel" aria-hidden="true"><i /><i /></p> : <p className="mt-feed-text">{post.text}</p>}
            <p className="mt-feed-stat"><span><b className="num">{units.km(Number(post.km)).value}</b> {units.km(Number(post.km)).unit}</span><span><b className="num">{units.pace(post.pace).value}</b> {units.pace(post.pace).unit}</span></p>
            <button type="button" className={buttonClass({ size: "sm" })} aria-pressed={on} onClick={() => setCheered((prev) => { const next = new Set(prev); if (on) next.delete(post.id); else next.add(post.id); return next; })}>
              <IcThumb size={15} />{on ? "응원함" : "응원하기"} <b>{post.cheers + (on ? 1 : 0)}</b>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** 정모 시각 예보 칩(§15-18): 비 확률이 RAIN_POP_LINE 이상이면 코랄(.mt-rain), 아니면 회색(.mt-fc).
 *  3일 안은 "비 60% · 2mm", 4일 뒤부터(중기예보, 양 없음)는 "비 60%" + 작은 "양은 3일 전부터"(rainForDay). */
function RainChip({ rain, daysAhead }: { rain: NonNullable<Meet["rain"]>; daysAhead: number }) {
  const wet = rain.pop >= RAIN_POP_LINE;
  const line = rainForDay(rain.pop, rain.mm, daysAhead, rain.snow);
  return <span className={wet ? "mt-rain" : "mt-fc"}><IcUmbrella size={14} />{line.text}{line.note && <small className="mt-rain-note">{line.note}</small>}</span>;
}

