"use client";
// 모임 화면(틀 B 목록 + 상세): 내 동네 정모 → 가까운 곳 → 전국(행정 순서 시·도 칩). 정모를 누르면 오른쪽 "고른 정모" 칸(좁은 화면은 시트).
// 산호 채움 "참석해요"는 고른 정모 칸에만. 목록 카드는 흰 바탕 산호 테두리 "참석", 참석한 뒤에는 초록 "참석함 ✓".
import { useMemo, useState } from "react";
import { NoticeButton } from "@/components/shell/OverlayButton";
import { A, Button, buttonClass, PageHeader, toast } from "@/components/ui";
import {
  AttendButton, Avatar, DateBlock, RoomLimit, GoingBar, IcCal, IcChat, IcPin, IcPlus, IcThumb, IcUmbrella, IcUsers, TempPill, meetWhen, naverDirectionsUrl, runnerOf, IcRoute,
} from "@/components/meet/parts";
import { Sheet } from "@/components/meet/Sheet";
import { SpotMap } from "@/components/meet/SpotMap";
import {
  DEFAULT_MEET, FEED, HOME, LOCAL_MEETS, NATION_MEETS, NEAR_MEETS, PREVIEW_JOINED_MEETS, PREVIEW_JOINED_ROOMS, ROOM_LIMIT, TEMP_START, TEMP_UNLOCKS,
  findMeet, findRoom, meetPlace, type Meet, type MeetTag,
} from "@/data/meet-preview";
import { naverMapUrl } from "@/data/places";
import { SIDO } from "@/data/regions";

const ME = runnerOf("피리");
const FILTERS: ("전체" | MeetTag)[] = ["전체", "주말", "평일 저녁", "초보 환영"];
const NOTIFY_APP = "알림은 새 로봄 앱에서 켤 수 있어요";
const myRooms = PREVIEW_JOINED_ROOMS.map((id) => findRoom(id)!);
const unreadTotal = myRooms.reduce((sum, room) => sum + room.unread, 0);

function useJoin() {
  const [joined, setJoined] = useState<Set<string>>(() => new Set(PREVIEW_JOINED_MEETS));
  const toggle = (meet: Meet) => {
    setJoined((prev) => {
      const next = new Set(prev);
      if (next.has(meet.id)) next.delete(meet.id); else next.add(meet.id);
      return next;
    });
    toast(joined.has(meet.id) ? `${meet.title} 참석을 취소했어요` : `${meet.title}에 참석해요`);
  };
  const going = (meet: Meet) => meet.going + (joined.has(meet.id) ? 1 : 0) - (PREVIEW_JOINED_MEETS.includes(meet.id) ? 1 : 0);
  return { joined, toggle, going };
}

export function MeetBoard() {
  const [tab, setTab] = useState<"meet" | "feed">("meet");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("전체");
  const [sido, setSido] = useState<string>("전체");
  const [selectedId, setSelectedId] = useState(DEFAULT_MEET);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { joined, toggle, going } = useJoin();
  const selected = findMeet(selectedId)!;

  const select = (meet: Meet) => {
    setSelectedId(meet.id);
    if (window.matchMedia("(max-width: 1099px)").matches) setSheetOpen(true);
  };

  const local = useMemo(() => (filter === "전체" ? LOCAL_MEETS : LOCAL_MEETS.filter((meet) => meet.tags.includes(filter))), [filter]);
  const otherSido = SIDO.filter((item) => item.name !== HOME.sido);
  const nation = sido === "전체" ? NATION_MEETS : NATION_MEETS.filter((meet) => meet.sido === sido);

  const card = (meet: Meet) => {
    const place = meetPlace(meet);
    const room = findRoom(meet.room);
    const host = runnerOf(meet.host);
    const on = meet.id === selectedId;
    return (
      <article key={meet.id} className="mt-card" data-on={on || undefined}>
        <div className="mt-card-top">
          <DateBlock meet={meet} />
          <div className="mt-card-t">
            <h3><button type="button" className="mt-pickbtn" aria-pressed={on} onClick={() => select(meet)}>{meet.title}</button></h3>
            <p>{meet.time} · {place.name}</p>
          </div>
        </div>
        <div className="mt-chips">
          {room && <span className="mt-chip mt-chip--room">{room.name}</span>}
          {meet.away && <span className="mt-chip">{meet.away}</span>}
          {meet.paces.map((pace) => <span key={pace} className="mt-chip mt-chip--pace num">{pace}</span>)}
          {meet.rain && <span className="mt-rain"><IcUmbrella size={14} />{meet.rain.when} 비 · 가능성 {meet.rain.level}<small>{meet.rain.pct}%</small></span>}
        </div>
        <div className="mt-host"><Avatar name={host.name} size={26} /><span>연 사람 <b>{host.name}</b></span><TempPill value={host.temp} /></div>
        <div className="mt-card-foot">
          <GoingBar going={going(meet)} cap={meet.cap} />
          <span className="mt-card-acts">
            <A className={buttonClass({ size: "sm" })} href="/meet/chat/" aria-label={`${meet.title} 톡방`}><IcChat size={15} />톡방</A>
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
      <li key={meet.id} className="mt-row" data-on={on || undefined}>
        <DateBlock meet={meet} small />
        <div className="mt-row-t">
          <p className="mt-row-name"><button type="button" className="mt-pickbtn" aria-pressed={on} onClick={() => select(meet)}>{meet.title}</button><span className="mt-chip mt-chip--where">{where}</span></p>
          <p className="mt-row-sub">{meet.weekday} {meet.time} · {place.name} {meet.spot}</p>
        </div>
        <span className="mt-row-go">참석 <b>{going(meet)}</b>/{meet.cap}</span>
        <AttendButton joined={joined.has(meet.id)} onClick={() => toggle(meet)} name={meet.title} />
      </li>
    );
  };

  const pick = (inSheet: boolean) => {
    const place = meetPlace(selected);
    const host = runnerOf(selected.host || "");
    const room = findRoom(selected.room);
    return (
      <div className="mt-pick-in">
        <div className="mt-pick-top">
          <DateBlock meet={selected} />
          <div>
            <p className="mt-pick-title">{selected.title}</p>
            <p className="mt-pick-sub">{selected.time} · {selected.km}km</p>
          </div>
        </div>
        <SpotMap place={place} spot={selected.spot} height={inSheet ? 180 : 150} />
        <span className="mt-maplinks">
          <A className="mt-maplink" href={naverMapUrl(place)}><IcPin size={14} />네이버 지도</A>
          <A className="mt-maplink" href={naverDirectionsUrl(place)}><IcRoute size={14} />길찾기</A>
        </span>
        <dl className="mt-dl">
          <dt>장소</dt><dd>{place.name} · {selected.spot}<small>{selected.sido} {selected.city}</small></dd>
          <dt>날짜</dt><dd>{meetWhen(selected)}</dd>
          {selected.paces.length > 0 && <><dt>페이스</dt><dd><span className="num">{selected.paces.join(" · ")}</span> 페이스 조</dd></>}
          {selected.host && <><dt>연 사람</dt><dd className="mt-dd-host">{host.name} <TempPill value={host.temp} /></dd></>}
          {room && <><dt>톡방</dt><dd>{room.name}</dd></>}
          <dt>참석</dt><dd>{going(selected)} / {selected.cap}명</dd>
          {selected.rain && <><dt>날씨</dt><dd className="mt-dd-rain"><IcUmbrella size={14} />{selected.rain.when} 비 · 가능성 {selected.rain.level} {selected.rain.pct}%</dd></>}
        </dl>
        {!inSheet && (
          <div className="mt-pick-acts">
            <Button href="/meet/chat/" size="lg"><IcChat size={17} />톡방 열기</Button>
            <AttendButton joined={joined.has(selected.id)} onClick={() => toggle(selected)} primary size="lg" label="참석해요" name={selected.title} />
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="모임"
        meta={<>{HOME.label} · 이번 주 내 동네 정모 <b>{LOCAL_MEETS.length}</b> · 내 톡방 <b>{myRooms.length}</b> · 안 읽은 톡 <b>{unreadTotal}</b></>}
        action={
          <>
            <NoticeButton className={buttonClass({})} message="미리 보기는 서울 마포구 예시예요. 새 앱에서는 내 동네로 바뀌어요"><IcPin size={16} />{HOME.label}</NoticeButton>
            <NoticeButton className={buttonClass({})} message={`정모 열기는 새 로봄 앱에서 해요 · 러닝 온도 38°부터`}><IcCal size={16} />정모 열기</NoticeButton>
            <NoticeButton className={buttonClass({})} message="글쓰기는 새 로봄 앱에서 해요"><IcPlus size={16} />글쓰기</NoticeButton>
          </>
        }
      />

      <nav className="mt-tabs" aria-label="모임 보기">
        <button type="button" aria-current={tab === "meet" ? "page" : undefined} onClick={() => setTab("meet")}>정모 <small>{LOCAL_MEETS.length}</small></button>
        <button type="button" aria-current={tab === "feed" ? "page" : undefined} onClick={() => setTab("feed")}>피드</button>
        <A href="/meet/chat/">톡방 <span className="mt-badge">{unreadTotal}</span></A>
        <A href={`/places/${SIDO.find((item) => item.name === HOME.sido)?.slug ?? ""}/`}>장소</A>
      </nav>

      <div className="mt-layout">
        <div className="mt-main">
          {tab === "meet" ? (
            <>
              <section className="mt-l1" aria-labelledby="mt-local">
                <div className="ui-section-head">
                  <h2 className="ui-h2" id="mt-local">내 동네 정모 <small className="mt-h2-meta">{HOME.label} · 날짜순</small></h2>
                  <div className="mt-filters" role="group" aria-label="정모 거르기">
                    {FILTERS.map((item) => {
                      const n = item === "전체" ? LOCAL_MEETS.length : LOCAL_MEETS.filter((meet) => meet.tags.includes(item)).length;
                      return <button key={item} type="button" className="mt-fchip" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item} <small>{n}</small></button>;
                    })}
                  </div>
                </div>
                {local.length > 0 ? (
                  <div className="mt-cards">{local.map(card)}</div>
                ) : (
                  <div className="mt-empty">
                    <p>이번 주 마포구에 {filter} 정모가 없어요</p>
                    <button type="button" className={buttonClass({ size: "sm" })} onClick={() => setFilter("전체")}>전체 보기</button>
                  </div>
                )}
              </section>

              <section className="mt-l2 ui-card" aria-labelledby="mt-near">
                <div className="ui-section-head"><h2 className="ui-h2" id="mt-near">가까운 곳 <small className="mt-h2-meta">{HOME.sido} 다른 구</small></h2></div>
                <ul className="mt-rows">{NEAR_MEETS.map((meet) => row(meet, meet.city))}</ul>
              </section>

              <section className="mt-l3 ui-card" aria-labelledby="mt-nation">
                <div className="ui-section-head"><h2 className="ui-h2" id="mt-nation">전국 정모 <small className="mt-h2-meta">{HOME.sido} 밖 · {NATION_MEETS.length}개</small></h2></div>
                <div className="mt-sido" role="group" aria-label="시·도 고르기">
                  <button type="button" className="mt-fchip" aria-pressed={sido === "전체"} onClick={() => setSido("전체")}>전체 <small>{NATION_MEETS.length}</small></button>
                  {otherSido.map((item) => {
                    const n = NATION_MEETS.filter((meet) => meet.sido === item.name).length;
                    return <button key={item.name} type="button" className="mt-fchip" data-zero={n === 0 || undefined} aria-pressed={sido === item.name} onClick={() => setSido(item.name)}>{item.name} <small>{n}</small></button>;
                  })}
                </div>
                {nation.length > 0 ? (
                  <ul className="mt-rows">{nation.map((meet) => row(meet, `${meet.sido} ${meet.city}`))}</ul>
                ) : (
                  <div className="mt-empty">
                    <p>{sido} 정모는 아직 0개예요</p>
                    <NoticeButton className={buttonClass({ size: "sm" })} message={NOTIFY_APP}>생기면 알림</NoticeButton>
                  </div>
                )}
              </section>
            </>
          ) : (
            <section className="mt-feed" aria-labelledby="mt-feed-h">
              <div className="ui-section-head"><h2 className="ui-h2" id="mt-feed-h">피드 <small className="mt-h2-meta">{HOME.label} 러너</small></h2></div>
              <FeedList />
            </section>
          )}
        </div>

        <aside className="mt-side" aria-label="고른 정모와 내 톡방">
          <section className="mt-pick ui-card" aria-labelledby="mt-pick-h">
            <div className="mt-side-head"><h2 id="mt-pick-h">고른 정모</h2><span className="mt-side-tag">{selected.sido} {selected.city}</span></div>
            {pick(false)}
          </section>

          <section className="mt-rooms ui-card" aria-labelledby="mt-rooms-h">
            <div className="mt-side-head"><h2 id="mt-rooms-h">내 톡방</h2><A className="mt-more" href="/meet/chat/">톡방 열기</A></div>
            <RoomLimit used={myRooms.length} />
            <ul className="mt-roomlist">
              {myRooms.map((room) => {
                const next = room.meetId ? findMeet(room.meetId) : undefined;
                return (
                  <li key={room.id}>
                    <A href="/meet/chat/" className="mt-roomlink">
                      <span className="mt-room-ic" data-type={room.type}>{room.type === "크루" ? <IcUsers size={20} /> : <IcPin size={20} />}</span>
                      <span className="mt-room-t">
                        <b>{room.name}</b>
                        <small>{room.last.who}: {room.last.text}</small>
                        {next && <small className="mt-room-next"><IcCal size={12} />다음 정모 {next.day}일 ({next.weekday}) {next.time}</small>}
                      </span>
                      {room.unread > 0 && <span className="mt-badge" aria-label={`안 읽은 톡 ${room.unread}`}>{room.unread}</span>}
                    </A>
                  </li>
                );
              })}
            </ul>
            {myRooms.length < ROOM_LIMIT && <A href="/meet/chat/" className="mt-slot"><span><IcPlus size={18} /></span>빈자리 {ROOM_LIMIT - myRooms.length}개 · 톡방 찾기</A>}
          </section>

          <section className="mt-me ui-card" aria-labelledby="mt-me-h">
            <div className="mt-side-head"><h2 id="mt-me-h">모임에서 보이는 나</h2></div>
            <div className="mt-me-who"><Avatar name="피리" size={44} /><span><b>{ME.name}</b><small>{ME.area} · 정모 {ME.meets}번</small></span></div>
            <TempMeter value={ME.temp} />
            <ul className="mt-unlocks">
              {TEMP_UNLOCKS.map((item) => {
                const open = ME.temp >= item.at;
                return <li key={item.at} data-open={open || undefined}><b className="num">{item.at}°</b><span>{item.label}</span><em>{open ? "열림" : `${(item.at - ME.temp).toFixed(1)}° 남음`}</em></li>;
              })}
            </ul>
          </section>
        </aside>
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="고른 정모"
        footer={
          <>
            <Button href="/meet/chat/" size="lg"><IcChat size={17} />톡방</Button>
            <AttendButton joined={joined.has(selected.id)} onClick={() => toggle(selected)} primary size="lg" label="참석해요" name={selected.title} block />
          </>
        }
      >
        {pick(true)}
      </Sheet>
    </>
  );
}

/** 러닝 온도(여기서는 크게). 막대는 30°~45°, 처음 온도 36.5° 눈금. */
function TempMeter({ value }: { value: number }) {
  const at = (v: number) => `${((v - 30) / 15) * 100}%`;
  return (
    <div className="mt-meter">
      <div className="mt-meter-top"><TempPill value={value} big label /></div>
      <div className="mt-meter-bar" aria-hidden="true"><i style={{ width: at(value) }} /><span style={{ left: at(TEMP_START) }} /></div>
      <p className="mt-meter-start" style={{ paddingLeft: `calc(${at(TEMP_START)} - 28px)` }}>처음 {TEMP_START}°</p>
    </div>
  );
}

function FeedList() {
  const [cheered, setCheered] = useState<Set<string>>(() => new Set());
  return (
    <ul className="mt-feedlist">
      {FEED.map((post) => {
        const runner = runnerOf(post.who);
        const on = cheered.has(post.id);
        return (
          <li key={post.id} className="ui-card">
            <div className="mt-host"><Avatar name={post.who} size={36} /><span><b>{runner.name}</b><small>{post.when} · {post.where}</small></span><TempPill value={runner.temp} /></div>
            <p className="mt-feed-text">{post.text}</p>
            <p className="mt-feed-stat"><span><b className="num">{post.km}</b> km</span><span><b className="num">{post.pace}</b> /km</span></p>
            <button type="button" className={buttonClass({ size: "sm" })} aria-pressed={on} onClick={() => setCheered((prev) => { const next = new Set(prev); if (on) next.delete(post.id); else next.add(post.id); return next; })}>
              <IcThumb size={15} />{on ? "응원했어요" : "응원하기"} <b>{post.cheers + (on ? 1 : 0)}</b>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

