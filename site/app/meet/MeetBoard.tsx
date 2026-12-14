"use client";
// 모임 화면(틀 B 목록 + 상세): 내 동네 정모 → 가까운 곳 → 전국(행정 순서 시·도 칩). 정모를 누르면 오른쪽 "고른 정모" 칸(좁은 화면은 시트).
// 산호 채움 "참석해요"는 고른 정모 칸에만. 목록 카드는 흰 바탕 산호 테두리 "참석", 참석한 뒤에는 초록 "참석함 ✓".
import { useUnits } from "@/lib/prefs/display";
import { useState } from "react";
import { WhereBar } from "@/components/meet/WhereBar";
import { A, buttonClass, PageHeader, toast } from "@/components/ui";
import {
  AgeLock, AttendButton, Avatar, GoingBar, IcCal, IcChat, IcMap, IcPin, IcPlus, IcRoute, IcThumb, IcUmbrella, IcUsers, RoomLimit, SanctionBar, TempPill, When,
  naverDirectionsUrl, runnerOf, type PreviewState,
} from "@/components/meet/parts";
import { usePreviewStateParam } from "@/components/meet/preview-state";
import { LiveAppeal, LiveBirthday, LiveStatus, TempAppeal, liveMeetSource, sanctionInfo, type MeetSource, type WhyLine } from "@/components/meet/live-source";
import { MeetStatus } from "@/components/meet/MeetStatus";
import { useGuestAsk } from "@/components/meet/guest-ask";
import { InfoDot } from "@/components/InfoDot";
import { atLimit, errorText } from "@/lib/live";
import { useLiveMeet } from "@/components/meet/live";
import { MeetCreate } from "@/components/meet/MeetCreate";
import { Sheet } from "@/components/meet/Sheet";
import { SpotMap } from "@/components/meet/SpotMap";
import {
  DEFAULT_MEET, HOME, PREVIEW_UNREAD, MEET_RULES, PREVIEW_JOINED_MEETS, PREVIEW_JOINED_ROOMS, ROOM_LIMIT, ROOM_LIMIT_PREMIUM,
  RUN_LIMIT, RUN_LIMIT_PREMIUM, meetPlace, meetPreview, whenOf, type Meet, type MeetTag,
} from "@/data/meet-preview";
import { PLACES, naverMapUrl } from "@/data/places";
import { PREVIEW_LEDGER, TEMP_LABELS, TEMP_START, computeTemp, tempBand } from "@/data/meet-temp";
import { flagOn } from "@/data/meet-config";
import { SIDO, sidoByName } from "@/data/regions";
import { RAIN_POP_LINE, rainForDay, rainIntensity } from "@/lib/weather/rain-text";
import { PREVIEW_ANCHOR, type PreviewClock } from "@/lib/preview-clock";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { useIsClient } from "@/lib/use-today";
import { NEAR_KM, byDistance, kmFrom, kmWord, splitByHome, useMeetHome, type MeetHome } from "@/lib/meet-near";
import { openRoomWindow, roomHref } from "@/lib/meet-room-window";

const ME = runnerOf("피리");
/** 피리의 러닝 온도는 원장에서 계산한다(이야기 날짜 12/6 기준 — 화면의 날짜만 미리 보기 시계로 민다). */
const LEDGER = computeTemp(PREVIEW_LEDGER, { today: PREVIEW_ANCHOR });
const BAND_RANGE = { blue: "~35.9°", green: "36.0~37.9°", orange: "38.0~41.9°", coral: "42.0°~" } as const;
const FILTERS: ("전체" | MeetTag)[] = ["전체", "주말", "평일 저녁", "초보 환영"];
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
  // 내 위치 기준(§55): 현재 위치 · 고른 동네 → 없으면 가입 동네/예시 동네. 정모를 내 동네 → 40km 안 → 전국으로 다시 나눈다.
  const HOME: MeetHome = useMeetHome(src.home);
  const { local: LOCAL_MEETS, near: NEAR_MEETS, nation: NATION_MEETS } = splitByHome([...src.local, ...src.near, ...src.nation], HOME);
  const homeDefault = LOCAL_MEETS.some((meet) => meet.id === src.defaultId) ? src.defaultId : LOCAL_MEETS[0]?.id ?? NEAR_MEETS[0]?.id ?? NATION_MEETS[0]?.id ?? null;
  const tab = view;
  // ㉒ open 단계: /meet/feed/(v2 틀 1차로 새로 생긴 쪽)는 정모와 같은 곁칸을 그리되 프리미엄 한도 글 · 이름표는 뺀다(22-M1 몫이 쪽 하나 늘지 않게).
  const premiumCopy = PREMIUM_VISIBLE || view !== "feed";
  // /meet/feed/ 정적 HTML 엔 사람이 쓴 글(피드 글 · 톡 미리보기)과 온도 구간 글을 넣지 않는다 — 화면이 뜬 뒤 브라우저에서 그린다
  // (옛 /meet/ 피드 탭과 같음 · 설명 글 0). 자리는 같은 높이의 빈 틀로 잡아 둔다.
  const client = useIsClient();
  const later = view === "feed" && !client;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("전체");
  const [sido, setSido] = useState<string>("전체");
  const [picked, setSelectedId] = useState<string | null>(null);
  const selectedId = picked ?? homeDefault;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [created, setCreated] = useState<Meet[]>([]);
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
  const selected = created.find((meet) => meet.id === selectedId) ?? (selectedId ? findMeet(selectedId) : undefined);
  const allLocal = [...created, ...LOCAL_MEETS];

  const select = (meet: Meet) => {
    setSelectedId(meet.id);
    if (window.matchMedia("(max-width: 1099px)").matches) setSheetOpen(true);
  };

  const local = filter === "전체" ? allLocal : allLocal.filter((meet) => meet.tags.includes(filter));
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
  const otherSido = SIDO;
  const away = (meet: Meet) => kmWord(kmFrom(HOME, meet.sido, meet.city));
  const nation = sido === "전체" ? NATION_MEETS : NATION_MEETS.filter((meet) => meet.sido === sido);

  const card = (meet: Meet) => {
    const place = meetPlace(meet);
    const room = findRoom(meet.room);
    const host = runnerOf(meet.host);
    const on = meet.id === selectedId;
    return (
      <article key={meet.id} className="mt-card" data-on={on || undefined} onClick={(event) => { if (!(event.target as HTMLElement).closest("a, button")) select(meet); }}>
        <div className="mt-card-top">
          <When meet={meet} />
          <h3><button type="button" className="mt-pickbtn" aria-pressed={on} onClick={() => select(meet)}>{meet.title}</button></h3>
          <p className="mt-card-place">{place.name} · {meet.spot}</p>
        </div>
        <div className="mt-chips">
          {!src.live && <span className="mt-chip mt-chip--sample">예시</span>}
          {meet.recruiting && <span className="mt-chip mt-chip--recruit">모집 중 {going(meet)}/{meet.cap} · {MEET_RULES.minPeople}명부터</span>}
          {room && <span className="mt-chip mt-chip--room">{room.name}</span>}
          {meet.away && <span className="mt-chip">{meet.away}</span>}
          {meet.paces.map((pace) => <span key={pace} className="mt-chip mt-chip--pace num">{pace}</span>)}
          {meet.rain && <RainChip rain={meet.rain} daysAhead={whenOf(meet).diff} />}
        </div>
        <div className="mt-host"><Avatar name={host.name} size={26} /><span>연 사람 <b>{host.name}</b></span><TempPill value={host.temp} />{meet.tags.includes("초보 환영") && <span className="mt-chip mt-chip--easy">초보 환영</span>}</div>
        <div className="mt-card-foot">
          <GoingBar going={going(meet)} cap={meet.cap} />
          <span className="mt-card-acts">
            <A className={buttonClass({ size: "sm" })} href={roomHref(meet.room)} onClick={(event) => { event.preventDefault(); openRoomWindow(meet.room); }} aria-label={`${meet.title} 톡방`}><IcChat size={15} />톡방</A>
            <AttendButton joined={joined.has(meet.id)} onClick={() => toggle(meet)} name={meet.title} />
          </span>
        </div>
      </article>
    );
  };

  const row = (meet: Meet, where: string) => {
    const place = meetPlace(meet);
    const on = meet.id === selectedId;
    return (
      <li key={meet.id} className="mt-row" data-on={on || undefined} onClick={(event) => { if (!(event.target as HTMLElement).closest("a, button")) select(meet); }}>
        <When meet={meet} className="mt-when mt-when--row" />
        <div className="mt-row-t">
          <p className="mt-row-name"><button type="button" className="mt-pickbtn" aria-pressed={on} onClick={() => select(meet)}>{meet.title}</button><span className="mt-chip mt-chip--where">{where}</span>{!src.live && <span className="mt-chip mt-chip--sample">예시</span>}</p>
          <p className="mt-row-sub">{place.name} · {meet.spot}</p>
        </div>
        <span className="mt-row-go">참석 <b>{going(meet)}</b>/{meet.cap}</span>
        <AttendButton joined={joined.has(meet.id)} onClick={() => toggle(meet)} name={meet.title} />
      </li>
    );
  };

  const pick = (inSheet: boolean) => {
    if (!selected) return <p className="mt-empty">{src.live ? "정모 0개 · 정모 열기로 시작" : "정모 0개"}</p>;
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
        <SpotMap place={place} spot={selected.spot} height={inSheet ? 180 : 150} />
        <span className="mt-maplinks">
          <A className="mt-maplink" href={naverMapUrl(place)}><IcPin size={14} />네이버 지도</A>
          <A className="mt-maplink" href={naverDirectionsUrl(place)}><IcRoute size={14} />길찾기</A>
          {courseHref(place) && <A className="mt-maplink" href={courseHref(place)!}><IcMap size={14} />이 코스 보기</A>}
        </span>
        <dl className="mt-dl">
          <dt>장소</dt><dd>{place.name} · {selected.spot}<small>{selected.sido} {selected.city}</small></dd>
          <dt>날짜</dt><dd>{whenOf(selected).big}<small>{whenOf(selected).small}</small></dd>
          {selected.paces.length > 0 && <><dt>페이스</dt><dd><span className="num">{selected.paces.join(" · ")}</span> 페이스 조</dd></>}
          {selected.host && <><dt>연 사람</dt><dd className="mt-dd-host">{host.name} <TempPill value={host.temp} /></dd></>}
          {room && <><dt>톡방</dt><dd>{room.name}</dd></>}
          <dt>참석</dt><dd>{going(selected)} / {selected.cap}명<small>최소 {MEET_RULES.minPeople}명 · {MEET_RULES.cancelBeforeHours}시간 전</small></dd>
          {selected.rain && <><dt>날씨</dt><dd className="mt-dd-rain"><RainChip rain={selected.rain} daysAhead={whenOf(selected).diff} /><small>정모 시각 기상청 예보{rainIntensity(selected.rain.mm) ? ` · ${rainIntensity(selected.rain.mm)}` : ""}</small></dd></>}
        </dl>
        {!inSheet && (
          <div className="mt-pick-acts">
            <a className={buttonClass({ size: "lg" })} href={roomHref(selected.room)} onClick={(event) => { event.preventDefault(); openRoomWindow(selected.room); }}><IcChat size={17} />톡방 열기</a>
            <AttendButton joined={joined.has(selected.id)} onClick={() => toggle(selected)} primary size="lg" label="참석해요" name={selected.title} />
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <WhereBar home={HOME} live={src.live} />
      <PageHeader
        title="모임"
        meta={<>이번 주 내 동네 정모 <b>{allLocal.length}</b> · 가까운 곳 <b>{NEAR_MEETS.length}</b></>}
        action={
          <>
            <A className={`${buttonClass({})} mt-chatbtn`} href="/meet/chat/"><IcChat size={16} />톡방{unreadTotal > 0 && <span className="mt-badge" aria-label={`안 읽은 톡 ${unreadTotal}`}>{unreadTotal}</span>}</A>
            <button type="button" className={buttonClass({})} onClick={openCreate} disabled={state !== "normal"}><IcCal size={16} />정모 열기</button>
          </>
        }
      />

      {live && <LiveStatus live={live} />}
      {state === "sanction" && <SanctionBar appealed={appealed} info={live ? sanctionInfo(live) : meetPreview(clock).SANCTION_PREVIEW} onAppeal={() => { if (live) { setAppealOpen(true); return; } setAppealed(true); toast("이의 신청 · 7일 안 결과 알림"); }} />}
      {live && <LiveAppeal live={live} open={appealOpen} onClose={() => setAppealOpen(false)} />}
      {live && <TempAppeal db={live.db} line={tempAppeal?.ledgerId ? { ledgerId: tempAppeal.ledgerId, label: tempAppeal.label, date: tempAppeal.date, applied: tempAppeal.applied } : null} onClose={() => setTempAppeal(null)} onDone={live.refresh} />}
      {state === "teen" ? <AgeLock>{live && <LiveBirthday live={live} />}</AgeLock> : <>
      <nav className="mt-tabs" aria-label="모임 보기">
        <A href="/meet/" aria-current={tab === "meet" ? "page" : undefined}>정모 <small>{allLocal.length}</small></A>
        <A href="/meet/feed/" aria-current={tab === "feed" ? "page" : undefined}>피드</A>
      </nav>

      <div className="mt-layout">
        <div className="mt-main">
          {tab === "meet" ? (
            <>
              <section className="mt-l1" aria-labelledby="mt-local">
                <div className="ui-section-head">
                  <h2 className="ui-h2" id="mt-local">내 동네 정모 <small className="mt-h2-meta">{HOME.city || HOME.label} · 날짜순</small></h2>
                  <div className="mt-filters" role="group" aria-label="정모 거르기">
                    {FILTERS.map((item) => {
                      const n = item === "전체" ? allLocal.length : allLocal.filter((meet) => meet.tags.includes(item)).length;
                      return <button key={item} type="button" className="mt-fchip" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item} <small>{n}</small></button>;
                    })}
                  </div>
                </div>
                {local.length > 0 ? (
                  <div className="mt-cards">{local.map(card)}</div>
                ) : (
                  <div className="mt-empty">
                    <p>이번 주 {HOME.city || HOME.label} {filter === "전체" ? "" : `${filter} `}정모 0개</p>
                    {filter !== "전체" ? <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setFilter("전체")}>전체 보기</button>
                      : NEAR_MEETS.length > 0 ? <a className={buttonClass({ size: "sm" })} href="#mt-near">가까운 곳 {NEAR_MEETS.length}개 보기</a>
                      : <button type="button" className={buttonClass({ size: "sm" })} onClick={openCreate} disabled={state !== "normal"}>정모 열기</button>}
                  </div>
                )}
              </section>

              <section className="mt-l2 ui-card" aria-labelledby="mt-near">
                <div className="ui-section-head"><h2 className="ui-h2" id="mt-near">가까운 곳 <small className="mt-h2-meta">{NEAR_KM}km 안 · 가까운 순</small></h2></div>
                {NEAR_MEETS.length > 0
                  ? <ul className="mt-rows">{NEAR_MEETS.map((meet) => row(meet, `${meet.sido === HOME.sido ? meet.city : `${meet.sido} ${meet.city}`} · ${away(meet)}`))}</ul>
                  : <div className="mt-empty"><p>{NEAR_KM}km 안 정모 0개</p></div>}
              </section>

              <section className="mt-l3 ui-card" aria-labelledby="mt-nation">
                <div className="ui-section-head"><h2 className="ui-h2" id="mt-nation">전국 정모 <small className="mt-h2-meta">{NEAR_KM}km 밖 · {NATION_MEETS.length}개</small></h2></div>
                {NATION_MEETS.length > 0 && <div className="mt-sido" role="group" aria-label="시·도 고르기">
                  <button type="button" className="mt-fchip" aria-pressed={sido === "전체"} onClick={() => setSido("전체")}>전체 <small>{NATION_MEETS.length}</small></button>
                  {otherSido.map((item) => {
                    const n = NATION_MEETS.filter((meet) => meet.sido === item.name).length;
                    // 0개 시·도는 접는다(고른 칩은 남김). 3-1 B-5.
                    if (n === 0 && sido !== item.name) return null;
                    return <button key={item.name} type="button" className="mt-fchip" data-zero={n === 0 || undefined} aria-pressed={sido === item.name} onClick={() => setSido(item.name)}>{item.name} <small>{n}</small></button>;
                  })}
                </div>}
                {nation.length > 0 ? (
                  <ul className="mt-rows">{nation.map((meet) => row(meet, `${meet.sido} ${meet.city} · ${away(meet)}`))}</ul>
                ) : (
                  <div className="mt-empty">
                    <p>{sido === "전체" ? "전국" : sido} 정모 0개</p>
                  </div>
                )}
              </section>
            </>
          ) : (
            <section className="mt-feed" aria-labelledby="mt-feed-h">
              <div className="ui-section-head">
                <h2 className="ui-h2" id="mt-feed-h">피드 <small className="mt-h2-meta">{HOME.city || HOME.label} 근처 · 가까운 순</small></h2>
              </div>
              {src.live ? <div className="mt-empty"><p>피드 · 새 앱과 함께</p></div> : <FeedList home={HOME} later={later} />}
            </section>
          )}
        </div>

        <aside className="mt-side" aria-label="고른 정모와 내 톡방">
          <section className="mt-pick ui-card" aria-labelledby="mt-pick-h">
            <div className="mt-side-head"><h2 id="mt-pick-h">고른 정모</h2>{selected && <span className="mt-side-tag">{selected.sido} {selected.city}</span>}</div>
            {pick(false)}
          </section>

          <section className="mt-rooms ui-card" aria-labelledby="mt-rooms-h">
            <div className="mt-side-head"><h2 id="mt-rooms-h">내 톡방</h2><A className="mt-more" href="/meet/chat/">톡방 목록</A></div>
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
        </aside>
      </div>

      {live && <MeetStatus live={live} />}

      </>}

      <MeetCreate open={createOpen} onClose={() => setCreateOpen(false)} temp={src.me.temp} live={live ?? undefined} onCreate={(meet) => {
        if (src.live) {
          setSelectedId(meet.id);
          setFilter("전체");
          setCreateOpen(false);
          toast(`정모 열림 · 모집 중 1/${meet.cap} · ${MEET_RULES.minPeople}명부터 진행`);
          return;
        }
        setCreated((prev) => [meet, ...prev]);
        setSelectedId(meet.id);
        setFilter("전체");
        setCreateOpen(false);
        toast(`정모 열림 · 모집 중 1/${meet.cap} · ${MEET_RULES.minPeople}명부터 진행`);
      }} />

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="고른 정모"
        footer={
          <>
            {selected && <a className={buttonClass({ size: "lg" })} href={roomHref(selected.room)} onClick={(event) => { event.preventDefault(); openRoomWindow(selected.room); }}><IcChat size={17} />톡방</a>}
            {selected && <AttendButton joined={joined.has(selected.id)} onClick={() => toggle(selected)} primary size="lg" label="참석해요" name={selected.title} block />}
          </>
        }
      >
        {pick(true)}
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
            <div className="mt-host"><Avatar name={post.who} size={36} /><span><b>{runner.name}</b><small>{post.when} · {post.where}{post.area.startsWith(home.label) ? "" : ` · ${post.area}`}</small></span><TempPill value={runner.temp} /></div>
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

