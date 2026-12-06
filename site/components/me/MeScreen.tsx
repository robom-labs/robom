// 내 정보(24판 PcMe·Me·MyLevel, LAYOUT_MAP §11). 틀 A: 위 띠(프로필 2/3 + 레벨 1/3) → 왼쪽 2/3(L1~L5) + 오른쪽 1/3(R1~R6) → 아래(레벨 길 접힘·바로가기).
// 레벨은 위 띠 오른쪽 카드에서만 크게, 러닝 온도는 "모임에서 보이는 나" 안에서만 작게 — 둘을 한 줄에 나란히 두지 않는다(24판 §7).
import { NoticeButton } from "@/components/shell/OverlayButton";
import { A, Button, DistanceChip, PageHeader } from "@/components/ui";
import { IconChevronDown, IconChevronRight, IconPhone, IconPin } from "@/components/icons";
import { BADGES_GOT, BADGES_TOTAL, LEVEL_TIERS, XP_RULES, badgeById, meBests, meDevices, meLevel, mePrivacy, meProfile, meShoes, meSocial, meYear, type BestRow } from "@/data/me-preview";
import { previewRunner } from "@/data/preview-runner";
import { PREMIUM_EVENT_CHIP } from "@/lib/site";
import { BadgeArt } from "./BadgeArt";
import { BadgeBoard } from "./BadgeBoard";
import { BadgeDetail } from "./BadgeDetail";
import { LevelFrame } from "./LevelFrame";
import { DDay, GoalCard, NextUp, RepBadges, SeasonCard, TotalsCard } from "./MeLive";
import { SkillCard } from "@/components/insights/Skill";

const n = (value: number) => value.toLocaleString("ko-KR");
const DIST_GROUP: Record<BestRow["group"], "5k" | "10k" | "half" | "full" | "etc"> = { "1k": "etc", "5k": "5k", "10k": "10k", half: "half", full: "full", long: "etc" };

function ProfileCard() {
  const title = badgeById(meProfile.titleBadge)!;
  return (
    <section className="ui-card me-prof" aria-labelledby="me-name">
      <div className="me-prof-top">
        <LevelFrame level={meLevel.level} initial={meProfile.nickname.slice(0, 1)} size={124} pct={(meLevel.xp.now / meLevel.xp.next) * 100} />
        <div className="me-prof-id">
          <p className="row"><span className="ui-pchip">사전 체험</span><span className="me-title-chip"><BadgeArt badge={title} size={20} />{title.title}</span></p>
          <h2 className="me-name" id="me-name">{meProfile.nickname}</h2>
          <p className="me-prof-meta"><IconPin size={15} />{meProfile.region}<span aria-hidden="true">·</span>{meProfile.together}</p>
          <div className="me-reps"><span className="ui-label">대표 배지</span><RepBadges /></div>
        </div>
      </div>
      <dl className="me-prof-tot">
        <div><dt>누적 거리</dt><dd><b className="num">{meProfile.totals.km}</b>km</dd></div>
        <div><dt>달린 횟수</dt><dd><b className="num">{meProfile.totals.runs}</b>번</dd></div>
        <div><dt>받은 배지</dt><dd><b className="num">{BADGES_GOT}</b>/ {BADGES_TOTAL}</dd></div>
      </dl>
    </section>
  );
}

function LevelCard() {
  const { level, xp } = meLevel;
  const pct = (xp.now / xp.next) * 100;
  return (
    <section className="ui-card me-lv" aria-labelledby="me-lv-title">
      <div className="me-lv-hd">
        <div>
          <h2 className="me-lv-cap" id="me-lv-title">레벨 · 달린 만큼</h2>
          <p className="me-lv-num"><span>Lv.</span><b className="num">{level}</b></p>
        </div>
        <div className="me-lv-next">
          <LevelFrame level={meLevel.nextFrame} initial={meProfile.nickname.slice(0, 1)} size={52} pct={100} />
          <small>다음 테두리<br /><b>Lv.{meLevel.nextFrame}</b> · {meLevel.nextFrame - level}레벨 남음</small>
        </div>
      </div>
      <div className="row-between me-lv-xp"><span className="ui-meta">Lv.{level + 1}까지 <b>{n(xp.next - xp.now)} XP</b> · {meLevel.toNextKm}km 남음</span><span><b className="num">{n(xp.now)}</b> / {n(xp.next)} XP</span></div>
      <div className="me-bar me-bar--xp" role="img" aria-label={`XP ${n(xp.now)} / ${n(xp.next)}`}><i style={{ width: `${pct}%` }} /></div>
      <p className="me-lv-how"><span>XP</span>달리기 · 플랜 지키기 · 배지</p>
      <div className="me-skill">
        <div>
          <small className="ui-label">러닝 실력</small>
          <p className="row-between"><b>{meLevel.running.tier}</b><span className="ui-meta">{meLevel.running.best}</span></p>
          <span className="me-steps" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} data-on={i < 3 || undefined} />)}</span>
          <small className="ui-meta"><span className="nowrap">{meLevel.running.step}</span> · <span className="nowrap">{meLevel.running.toNext}</span></small>
        </div>
        <div>
          <small className="ui-label">헬스 실력</small>
          <p className="row-between"><b>{meLevel.strength.tier}</b><span className="ui-meta">{meLevel.strength.tests}</span></p>
          <span className="me-steps me-steps--gym" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} data-on={i < 3 || undefined} />)}</span>
          <small className="ui-meta"><span className="nowrap">{meLevel.strength.step}</span> · <span className="nowrap">{meLevel.strength.measured}</span></small>
        </div>
      </div>
    </section>
  );
}

function BestsCard() {
  return (
    <section className="ui-card me-bests" aria-labelledby="me-bests-title">
      <div className="me-card-hd">
        <h2 className="ui-card-title" id="me-bests-title">내 최고 기록</h2>
        <A className="me-more" href="/log/">기록 전체 보기<IconChevronRight size={15} /></A>
      </div>
      <div className="me-bests-wrap">
        <table className="me-bests-t">
          <caption className="sr-only">종목별 내 최고 기록</caption>
          <thead><tr><th scope="col">종목</th><th scope="col" className="r">최고 기록</th><th scope="col" className="r">페이스</th><th scope="col">이전보다</th><th scope="col">언제 · 어디서</th></tr></thead>
          <tbody>
            {meBests.map((row) => (
              <tr key={row.event}>
                <th scope="row"><DistanceChip label={row.event} group={DIST_GROUP[row.group]} /></th>
                {row.time ? (
                  <>
                    <td className="r me-bt-time" data-l="최고 기록"><b className="num">{row.time}</b>{row.unit && <small>{row.unit}</small>}</td>
                    <td className="r" data-l="페이스"><span className="num">{row.pace}</span><small>/km</small></td>
                    <td data-l="이전보다"><span className={row.better === "첫 기록" ? "me-bt-first" : "me-bt-up"}>{row.better}</span></td>
                    <td data-l="언제 · 어디서"><b className="me-bt-date">{row.date}</b><small className="ui-meta">{row.where}</small></td>
                  </>
                ) : (
                  <td colSpan={4} className="me-bt-none"><span className="muted">기록 없음</span> <A className="me-more" href="/train/">풀 완주 훈련 보기<IconChevronRight size={15} /></A></td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function YearCard() {
  return (
    <section className="ui-card ui-card--dark me-year" aria-labelledby="me-year-title">
      <svg className="me-year-art" viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M0 140 V96 L30 96 L30 70 L52 70 L52 88 L80 88 L80 52 L96 44 L112 52 L112 92 L140 92 L140 76 L170 76 L170 98 L210 98 L210 60 L236 60 L236 84 L262 84 L262 40 L282 40 L282 90 L318 90 L318 70 L346 70 L346 100 L400 100 V140 Z" fill="#fff" fillOpacity=".05" />
        <path d="M0 118 C80 104 140 128 210 112 S330 98 400 108" fill="none" stroke="#f35f46" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="me-card-hd">
        <div>
          <p className="me-year-cap">1월 1일 ~ 오늘</p>
          <h2 className="ui-card-title" id="me-year-title">{meYear.year} 올해 결산</h2>
        </div>
        <NoticeButton className="ui-btn ui-btn--light ui-btn--sm" message="공유 카드 · 앱에서">공유 카드 만들기</NoticeButton>
      </div>
      <p className="me-year-big"><b className="num">{meYear.km}</b><span>km</span><em>{meYear.compare}</em></p>
      <dl className="me-year-3">
        <div><dt>시간</dt><dd><b className="num">{meYear.hours}</b>시간</dd></div>
        <div><dt>러닝</dt><dd><b className="num">{meYear.runs}</b>회</dd></div>
        <div><dt>가장 많이</dt><dd><b>{meYear.top.place}</b> {meYear.top.times}번</dd></div>
      </dl>
    </section>
  );
}

function ShoeArt() {
  return (
    <svg width="40" height="40" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 33.5c0-3 1.2-6.5 3-9.5l3.5-6.5c.6-1 2-1.2 2.8-.3 2 2.3 4.8 3.4 7.6 3 1-.1 1.8.4 2.2 1.3l1.4 3c1 2.1 2.8 3.6 5 4.2l7.3 2c2.4.7 4.2 2.9 4.2 5.4v.4H5z" />
      <path d="M5 38.5h38" />
      <path d="M16.5 24l2.5 2M20 22.5l2.5 2M23.5 22.8l2 1.6" />
    </svg>
  );
}

function ShoesCard() {
  return (
    <section className="ui-card me-shoes" aria-labelledby="me-shoes-title">
      <div className="me-card-hd"><h2 className="ui-card-title" id="me-shoes-title">신발</h2><span className="ui-meta">{meShoes.length}켤레</span></div>
      <ul className="me-shoe-list">
        {meShoes.map((shoe) => {
          const pct = Math.round((shoe.km / shoe.max) * 100);
          const hot = pct >= 95;
          return (
            <li key={shoe.name} data-hot={hot || undefined}>
              <span className="me-shoe-ic"><ShoeArt /></span>
              <div className="me-shoe-t">
                <p className="row-between"><b>{shoe.name}</b><span><b className="num">{shoe.km}</b> / {shoe.max}km</span></p>
                <div className="me-bar me-bar--shoe"><i style={{ width: `${Math.max(3, pct)}%` }} /></div>
                <p className="ui-meta">{hot && <span className="me-shoe-hot">교체 시기</span>}{shoe.use} · {shoe.max - shoe.km}km 남음</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="me-foot-line"><span>바꿀 때 알림</span><span className="ui-chip ui-chip--green">켜짐</span></p>
    </section>
  );
}

function DeviceIcon({ kind }: { kind: "phone" | "watch" | "pc" }) {
  if (kind === "phone") return <IconPhone size={20} />;
  if (kind === "watch") return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="6.5" y="6.5" width="11" height="11" rx="3.5" /><path d="M9 6.5l.8-3.5h4.4l.8 3.5M9 17.5l.8 3.5h4.4l.8-3.5M12 10v2.3l1.4 1" /></svg>
  );
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M8.5 20h7M12 16.5V20" /></svg>
  );
}

function DevicesCard() {
  return (
    <section className="ui-card me-devs" aria-labelledby="me-devs-title">
      <div className="me-card-hd"><h2 className="ui-card-title" id="me-devs-title">연결된 기기</h2><span className="ui-meta">기록 한곳에</span></div>
      <ul className="me-dev-list">
        {meDevices.map((device) => (
          <li key={device.name}>
            <span className="me-dev-ic"><DeviceIcon kind={device.kind} /></span>
            <span className="me-dev-t"><b>{device.name}</b><small>{device.sub}</small></span>
            <span className={device.state === "연결됨" ? "ui-chip ui-chip--green" : "ui-chip"}>{device.state}</span>
          </li>
        ))}
      </ul>
      <p className="me-foot-line"><span className="ui-meta">새 기기 연결 · 앱에서</span><A className="me-more" href="/settings/#connect">기록·연결 설정<IconChevronRight size={15} /></A></p>
    </section>
  );
}

function SocialCard() {
  return (
    <section className="ui-card me-social" aria-labelledby="me-social-title">
      <div className="me-card-hd"><h2 className="ui-card-title" id="me-social-title">모임에서 보이는 나</h2><A className="me-more" href="/meet/">모임<IconChevronRight size={15} /></A></div>
      <div className="me-social-who">
        <span className="me-social-ava" aria-hidden="true">{meProfile.nickname.slice(0, 1)}</span>
        <b>{meProfile.nickname}</b>
        <span className="me-temp"><small>러닝 온도</small>{meSocial.temperature}°</span>
      </div>
      <p className="ui-meta">정모·톡방·러너 프로필 · 최근 30일 {meSocial.recent}</p>
      <h3 className="me-sub">받은 칭찬</h3>
      <ul className="me-praise">
        {meSocial.praise.map((item) => <li key={item.text}><span>{item.text}</span><b className="num">{item.n}</b></li>)}
      </ul>
    </section>
  );
}

function PrivacyCard() {
  return (
    <section className="ui-card me-priv" aria-labelledby="me-priv-title">
      <div className="me-card-hd"><h2 className="ui-card-title" id="me-priv-title">공개 범위</h2><A className="me-more" href="/settings/#privacy">바꾸기<IconChevronRight size={15} /></A></div>
      <dl className="me-priv-dl">
        {mePrivacy.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value === "켜짐" ? <span className="ui-chip ui-chip--green">켜짐</span> : row.value}</dd></div>)}
      </dl>
    </section>
  );
}

function LevelRoad() {
  const { level, xp } = meLevel;
  const current = [...LEVEL_TIERS].reverse().find((tier) => level >= tier.from)!;
  return (
    <details className="ui-card me-road" id="me-level-road">
      <summary>
        <span className="me-road-t"><b>레벨 길 · XP 얻는 법</b><small>달리기 · 플랜 지키기 · 배지 · 내려가지 않음</small></span>
        <IconChevronDown size={20} />
      </summary>
      <div className="me-road-body">
        <ol className="me-ladder">
          {LEVEL_TIERS.map((tier) => {
            const state = tier === current ? "now" : tier.from < current.from ? "done" : "lock";
            return (
              <li key={tier.from} data-s={state}>
                <LevelFrame level={tier === current ? level : tier.from} initial={meProfile.nickname.slice(0, 1)} size={64} pct={state === "lock" ? 0 : state === "now" ? 90 : 100} muted={state === "lock"} />
                <b>Lv.{tier.from}</b>
                <small>{tier.range}</small>
                <span className="me-ladder-st">{state === "now" ? "지금" : state === "done" ? "지남" : "잠김"}</span>
              </li>
            );
          })}
        </ol>
        <div className="me-road-xp">
          <div className="row-between"><span><b className="num">{n(xp.now)}</b> / {n(xp.next)} XP</span><span className="ui-meta">{meLevel.toNextKm}km 달리면 Lv.{level + 1}</span></div>
          <div className="me-bar me-bar--xp"><i style={{ width: `${(xp.now / xp.next) * 100}%` }} /></div>
        </div>
        <div>
          <h3 className="me-sub">XP 얻는 법</h3>
          <ul className="me-xp-rules">
            {XP_RULES.map((rule) => <li key={rule.what}><span><b>{rule.what}</b>{rule.note && <small>{rule.note}</small>}</span><em className="num">{rule.xp}</em></li>)}
          </ul>
        </div>
      </div>
    </details>
  );
}

function Shortcuts() {
  const race = previewRunner.myRace;
  return (
    <nav className="me-short" aria-label="바로가기">
      <A className="ui-card me-short-it" href={`/races/${race.raceId}/`}><b>내 대회</b><small>안중근 하프 · <DDay date={race.date} /></small></A>
      <A className="ui-card me-short-it" href="/train/"><b>저장한 글</b><small>훈련법 7개</small></A>
      <A className="ui-card me-short-it" href="/places/busan/"><b>저장한 장소</b><small>부산 광안리 등 5곳</small></A>
      <A className="ui-card me-short-it" href="/settings/#account"><b>계정·설정</b><small>카카오로 가입</small></A>
    </nav>
  );
}

export function MeScreen() {
  return (
    <div className="me">
      <PageHeader
        title="내 정보"
        meta={`Lv.${meLevel.level + 1}까지 ${n(meLevel.xp.next - meLevel.xp.now)} XP · 배지 ${BADGES_GOT} / ${BADGES_TOTAL}`}
        action={<><Button href="/settings/">설정</Button><Button variant="primary" href="/settings/#account">프로필 고치기</Button></>}
      />
      <div className="me-top">
        <ProfileCard />
        <LevelCard />
      </div>
      <div className="me-body">
        <div className="me-l">
          <div className="me-b me-b-next"><NextUp /></div>
          <div className="me-b me-b-goal"><GoalCard /></div>
          <div className="me-b me-b-badges"><BadgeBoard /></div>
          <div className="me-b me-b-bests"><BestsCard /></div>
          <div className="me-pair">
            <div className="me-b me-b-totals"><TotalsCard /></div>
            <div className="me-b me-b-year"><YearCard /></div>
          </div>
        </div>
        <div className="me-r">
          <div className="me-b me-b-season"><SeasonCard /></div>
          <div className="me-b me-b-skill"><SkillCard /></div>
          <div className="me-b me-b-detail"><BadgeDetail /></div>
          <div className="me-b me-b-shoes"><ShoesCard /></div>
          <div className="me-b me-b-devs"><DevicesCard /></div>
          <div className="me-b me-b-social"><SocialCard /></div>
          <div className="me-b me-b-priv"><PrivacyCard /></div>
        </div>
      </div>
      <div className="me-bottom">
        <LevelRoad />
        <div className="ui-card me-prem">
          <span><b>로봄 프리미엄</b><span className="ui-meta">{PREMIUM_EVENT_CHIP}</span></span>
          <Button href="/premium/" size="sm">프리미엄 보기</Button>
        </div>
        <Shortcuts />
      </div>
    </div>
  );
}
