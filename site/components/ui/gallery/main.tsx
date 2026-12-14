// 공용 부품 견본(개발용 — 배포에 안 나감). 부품마다 한 칸(section#이름). 사진: node components/ui/gallery/shoot.mjs
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@/app/globals.css";
import "./gallery.css";
import { GLYPH_GROUPS, Glyph, IconBell, IconSearch, IconShare } from "@/components/icons";
import {
  Button, Card, Celebrate, Chip, EmptyState, ErrorState, IconButton, LinkTabs, ListGroup, ListRow, OfflineBar, Panes, Sheet, Skeleton, SkeletonBox,
  StatNumber, Tabs, TabPanel, Term, ToastHost, ToggleChip, WeekStrip, WorkoutBadge, WORKOUT_ORDER, WORKOUTS, showToast, useReducedMotion, type WeekDay,
} from "@/components/ui/ds";
import { formatDistance, formatPace, weekDays } from "@/lib/format";

const q = new URLSearchParams(location.search);
let toastShown = false; // 개발 모드 StrictMode 가 효과를 두 번 돌려도 한 번만

const LSD = { id: "lsd", word: "LSD", short: "아주 느리게 오래 달리는 훈련이에요.", topic: "training" as const };
const PACE = { id: "pace", word: "페이스", short: "1km를 달리는 데 걸린 시간이에요.", topic: "record" as const };

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="gx-sec" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="gx-h">{title}</h2>
      {children}
    </section>
  );
}

function Gallery() {
  const [tab, setTab] = useState<"plan" | "run" | "gym" | "food">("plan");
  const [sheet, setSheet] = useState(q.get("sheet") === "1");
  const [pressed, setPressed] = useState(true);
  const [boom, setBoom] = useState(q.get("confetti") === "1");
  const [day, setDay] = useState<string>();
  const reduce = useReducedMotion();
  useEffect(() => { if (q.get("toast") === "1" && !toastShown) { toastShown = true; showToast("기록을 저장했어요", { tone: "ok", ms: 600000 }); } }, []);

  const kinds = ["easy", "rest", "interval", "easy", "strength", "rest", "lsd"] as const;
  const status = ["done", "done", "done", "planned", "planned", "planned", "planned"] as const;
  const week: WeekDay[] = weekDays(new Date(2026, 11, 10)).map((d, i) => ({ date: d.date, dow: d.dow, kind: kinds[i], status: status[i], today: i === 3 }));
  week[2] = { ...week[2], status: "skipped" };

  return (
    <main className="gx">
      <OfflineBar forceOffline />
      <header className="gx-top">
        <h1 className="gx-title">로봄 공용 부품 견본</h1>
        <p className="gx-lead">개발용 쪽 · 배포에 안 나가요 · 줄임 모드 {reduce ? "켜짐" : "꺼짐"}</p>
      </header>

      <Section id="colors" title="색 · 글자 6단계">
        <div className="gx-swatches">
          {["accent", "accent-strong", "accent-tint", "text", "text-2", "text-3", "bg", "surface", "sunken", "ok", "warn", "bad", "info"].map((name) => (
            <span key={name} className="gx-sw"><i style={{ background: `var(--c-${name})` }} />{name}</span>
          ))}
        </div>
        <div className="gx-type">
          <p style={{ fontSize: "var(--fs-display)" }} className="ds-num">5:42 <small>/km</small></p>
          <p style={{ fontSize: "var(--fs-title)", fontWeight: 900 }}>오늘은 이지런 40분</p>
          <p style={{ fontSize: "var(--fs-subtitle)", fontWeight: 900 }}>이번 주 훈련</p>
          <p style={{ fontSize: "var(--fs-body)" }}>옆 사람과 말할 수 있을 만큼 편하게 뛰어요.</p>
          <p style={{ fontSize: "var(--fs-sub)", color: "var(--c-text-2)" }}>기상청 자료 · 오후 5시 기준</p>
          <p style={{ fontSize: "var(--fs-tag)", color: "var(--c-text-2)" }}>꼬리표 13 · 지도·표 안에만</p>
        </div>
      </Section>

      <Section id="button" title="Button · 3높이 × 3종류 + 위험">
        {(["lg", "md", "sm"] as const).map((size) => (
          <div className="gx-row" key={size}>
            <Button variant="primary" size={size}>끝냈어요</Button>
            <Button variant="secondary" size={size}>바꾸기</Button>
            <Button variant="text" size={size}>자세히</Button>
            <Button variant="danger" size={size}>기록 지우기</Button>
          </div>
        ))}
        <div className="gx-row"><Button variant="primary" size="lg" block icon={<Glyph name="easy" size={20} />}>오늘 훈련 시작</Button></div>
        <div className="gx-row"><Button variant="secondary" disabled>저장 중…</Button><Button variant="secondary" href="/races/">링크 버튼</Button></div>
      </Section>

      <Section id="iconbutton" title="IconButton · 이름표 필수">
        <div className="gx-row">
          <IconButton label="검색"><IconSearch size={22} /></IconButton>
          <IconButton label="알림" tone="outline" size="md"><IconBell size={22} /></IconButton>
          <IconButton label="공유하기" tone="solid" size="lg"><IconShare size={24} /></IconButton>
        </div>
      </Section>

      <Section id="card" title="Card · 훈련 띠">
        <div className="gx-grid">
          <Card band="tempo">
            <WorkoutBadge kind="tempo" label="템포런 30분" />
            <p className="gx-p"><b className="ds-num gx-big">5:20~5:35</b> /km</p>
            <Button variant="primary" block>끝냈어요</Button>
          </Card>
          <Card tone="sunken"><b>눌린 칸</b><p className="gx-p">그림자 없는 안쪽 칸이에요.</p></Card>
          <Card tone="accent" href="/plan/"><b>누르는 카드</b><p className="gx-p">연한 코랄 · 누르면 내 플랜으로</p></Card>
        </div>
      </Section>

      <Section id="chip" title="Chip · ToggleChip">
        <div className="gx-row">
          <Chip>보통</Chip><Chip tone="accent">내 대회</Chip><Chip tone="ok" icon={<Glyph name="easy" size={14} />}>접수 중</Chip>
          <Chip tone="warn">곧 마감</Chip><Chip tone="bad">마감</Chip><Chip tone="info">새 소식</Chip>
        </div>
        <div className="gx-row">
          <ToggleChip pressed={pressed} onChange={setPressed}>화장실 있음</ToggleChip>
          <ToggleChip pressed={!pressed} onChange={(v) => setPressed(!v)} icon={<Glyph name="light" size={16} />}>밤 조명</ToggleChip>
        </div>
      </Section>

      <Section id="tabs" title="Tabs · LinkTabs">
        <Tabs label="훈련" idBase="gx-t" value={tab} onChange={setTab} items={[{ value: "plan", label: "내 플랜" }, { value: "run", label: "러닝" }, { value: "gym", label: "근력" }, { value: "food", label: "식단" }]} />
        <TabPanel idBase="gx-t" value={tab} active className="gx-p">지금 탭: {tab}</TabPanel>
        <div className="gx-gap" />
        <LinkTabs label="대회 보기" current="/races/" items={[{ href: "/races/", label: "다가오는 대회" }, { href: "/races/weekend/", label: "이번 주말" }, { href: "/races/mine/", label: "내 대회" }]} />
      </Section>

      <Section id="sheet" title="Sheet · 폰 아래 / PC 가운데">
        <Button variant="secondary" onClick={() => setSheet(true)}>시트 열기</Button>
        <Sheet open={sheet} onClose={() => setSheet(false)} title="몸이 안 좋아요" description="오늘 훈련을 어떻게 할까요?"
          footer={<><Button variant="secondary" onClick={() => setSheet(false)}>그냥 할래요</Button><Button variant="primary" onClick={() => setSheet(false)}>내일로 옮기기</Button></>}>
          <ListGroup label="고르기">
            <ListRow title="오늘은 쉬기" sub="이번 주 계획을 다시 맞춰요" lead={<Glyph name="rest" size={20} />} onClick={() => setSheet(false)} />
            <ListRow title="가볍게 20분" sub="이지런으로 바꿔요" lead={<Glyph name="easy" size={20} />} onClick={() => setSheet(false)} />
          </ListGroup>
        </Sheet>
      </Section>

      <Section id="panes" title="Panes · 폰 1단 · 태블릿 세로 위아래 · 가로 60 : 40 · PC 3단">
        <Panes
          main={<Card><StatNumber label="이번 주" value="5" unit="번" /></Card>}
          detail={<ListGroup label="오늘 순서"><ListRow title="준비 운동" sub="8분" /><ListRow title="템포런" sub="30분" /><ListRow title="마무리 운동" sub="5분" /></ListGroup>}
          tray={{ title: "넣을 훈련", body: <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Chip>이지런 30</Chip><Chip>근력 15</Chip><Chip>준비 10</Chip></div> }}
          aside={{ title: "내 폰 미리보기", body: <Card><StatNumber label="오늘" value="43" unit="분" /></Card> }}
        />
      </Section>

      <Section id="listrow" title="ListRow · ListGroup">
        <ListGroup>
          <ListRow title="페이스 계산" sub="목표 기록 → 1km 페이스" lead={<Glyph name="calc" size={20} />} href="/tools/pace/" />
          <ListRow title="이번 달 거리" trail={<b className="ds-num">{formatDistance(86400)}</b>} lead={<Glyph name="dist" size={20} />} />
          <ListRow title="평균 페이스" trail={<b className="ds-num">{formatPace(342)}</b>} lead={<Glyph name="pace" size={20} />} onClick={() => undefined} />
        </ListGroup>
      </Section>

      <Section id="stat" title="StatNumber">
        <div className="gx-grid">
          <StatNumber size="display" label="오늘 점수" value="82" unit="점" sub="뛰기 좋아요" tone="accent" />
          <StatNumber label="이번 주" value="18.4" unit="km" sub="목표 25km" />
          <StatNumber size="subtitle" label="연속" value="3" unit="주" tone="ok" />
        </div>
      </Section>

      <Section id="skeleton" title="Skeleton · 불러오는 중">
        <div className="gx-grid">
          <Card><Skeleton lines={3} avatar /></Card>
          <Card flush><SkeletonBox ratio="16 / 9" /></Card>
        </div>
      </Section>

      <Section id="empty" title="EmptyState · 버튼 하나">
        <Card><EmptyState icon={<Glyph name="easy" size={30} />} title="아직 기록이 없어요" text="오늘 달린 것을 10초 만에 적어요." action={<Button variant="primary">오늘 달린 것 적기</Button>} /></Card>
      </Section>

      <Section id="error" title="ErrorState · 다시 시도">
        <div className="gx-stack">
          <ErrorState text="잠깐 뒤에 다시 해 볼게요." onRetry={() => undefined} />
          <ErrorState offline text="마지막으로 본 화면이에요." onRetry={() => undefined} compact />
        </div>
      </Section>

      <Section id="term" title="Term · 낱말 팝업">
        <p className="gx-p gx-prose">주말에는 <Term entry={LSD} defaultOpen={q.get("term") === "1"} />로 90분, 평일엔 <Term entry={PACE}>페이스</Term> 6:00 안쪽으로 편하게 달려요.</p>
      </Section>

      <Section id="workout" title="WorkoutBadge · 훈련 7종(색 + 아이콘 + 띠)">
        <div className="gx-workouts">
          {WORKOUT_ORDER.map((kind) => (
            <div key={kind} className="gx-wk">
              <WorkoutBadge kind={kind} look="band" />
              <WorkoutBadge kind={kind} />
              <span className="gx-meta">띠 {WORKOUTS[kind].band}</span>
            </div>
          ))}
        </div>
        <div className="gx-row">{WORKOUT_ORDER.map((kind) => <WorkoutBadge key={kind} kind={kind} look="tile" size={44} />)}</div>
      </Section>

      <Section id="week" title="WeekStrip · 이번 주 7칸">
        <Card><WeekStrip days={week} onSelect={setDay} selected={day} /></Card>
      </Section>

      <Section id="icons" title="아이콘 30 · 훈련 7 · 코스 조건 6 · 도구 12 · 사전 5">
        {Object.entries(GLYPH_GROUPS).map(([group, names]) => (
          <div key={group} className="gx-icons">
            {names.map((name) => <span key={name} className="gx-ic"><Glyph name={name} size={24} /><small>{name}</small></span>)}
          </div>
        ))}
      </Section>

      <Section id="celebrate" title="Celebrate · 꽃가루 1초(줄임 모드면 없음)">
        <Button variant="secondary" onClick={() => { setBoom(false); requestAnimationFrame(() => setBoom(true)); }}>축하 보기</Button>
        <Celebrate run={boom} big onDone={() => undefined} />
      </Section>

      <Section id="toast" title="Toast">
        <Button variant="secondary" onClick={() => showToast("저장했어요", { tone: "ok" })}>토스트 띄우기</Button>
      </Section>
      <ToastHost />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><Gallery /></StrictMode>);
