// robom.kr 첫 화면 "3초 새 판"(대개편 11a · 시안 보드 Home · OVERHAUL_PLAN ⑤ 첫 화면).
// 처음 온 사람이 3초 안에 "오늘 뛰어도 되는지 알려 주는 곳 → 버튼 하나"를 알게: 앱 틀(손님도 같은 메뉴) 안에
// ① 오늘 점수 카드 + [오늘 뛰어도 될까? 보기](코랄은 이것 하나) ② 큰 타일 4개(오늘·대회·러닝 코스·훈련)
// ③ 곧 접수하는 대회 3개 ④ "홈 화면에 두기" 한 줄. 로그인은 오른쪽 위 작은 글자 버튼. 결정 2: 앱 받기(Play·QR)는 내렸다.
// 맨 아래 "지역·달별 대회 모아 보기"는 검색 로봇이 대회·코스 쪽을 찾는 길(§46, 첫 HTML 에 진짜 링크) — 사람 눈엔 접어 둠(v2 11a 1차 · 시안 Home).
// 로그인했던 브라우저는 /today/ 로 바로 간다(SignedInRedirect).
import type { Metadata } from "next";
import { SignedInRedirect } from "@/components/auth/SessionHint";
import { SESSION_STORAGE_KEY } from "@/lib/auth/config";
import { IconChevronDown, IconChevronRight, IconPlaces, IconRaces, IconToday, IconTrain } from "@/components/icons";
import { AddToHome } from "@/components/landing/AddToHome";
import { HeroScore } from "@/components/landing/HeroScore";
import "@/components/landing/landing.css";
import { SoonRaces } from "@/components/landing/SoonRaces";
import { AppShell } from "@/components/shell";
import { A } from "@/components/ui";
import { Button, Card } from "@/components/ui/ds";
import { PLACES } from "@/data/places";
import { RACE_ROWS, RACES, RACES_TODAY } from "@/data/races";
import { SIDO } from "@/data/regions";
import { RACE_DISTANCES, RACE_MONTHS } from "@/lib/race-collections";
import { jsonLdSafe, pageMeta } from "@/lib/seo";
import { homeStructuredData } from "./structured-data";

// 검색 결과 첫 줄: 사람들이 찾는 말(마라톤 대회 일정·러닝 코스·러닝 플랜)을 앞에, 숫자로 믿음을 준다(REVISION §46).
// 대회 수는 날짜가 아직 안 나온 대회도 세므로 "접수 일정"처럼 모두 날짜가 있는 것처럼 쓰지 않는다(날짜는 공식 사이트로 확인한 것만).
const DESCRIPTION = `오늘 뛰어도 될까? 내 동네 러닝 점수와 제일 좋은 시간, 전국 마라톤 대회 ${RACES.length}개와 러닝 코스 ${PLACES.length}곳, 목표에 맞춘 훈련까지 가입 없이 로봄 한곳에서. 대회 날짜는 공식 사이트로 확인한 것만 담아요.`;

export const metadata: Metadata = pageMeta({ title: "로봄 | 오늘 뛰어도 될까? 러닝 점수·마라톤 대회 일정·러닝 코스", description: DESCRIPTION, path: "/", absoluteTitle: true, feed: true });

const TILES = [
  { href: "/today/", label: "오늘", line: "날씨·옷·훈련 한 장", icon: <IconToday size={28} /> },
  { href: "/races/", label: "대회", line: `전국 ${RACES.length}개 일정`, icon: <IconRaces size={28} /> },
  { href: "/places/", label: "러닝 코스", line: `전국 ${PLACES.length}곳`, icon: <IconPlaces size={28} /> },
  { href: "/plan/", label: "훈련", line: "목표만 고르면 플랜", icon: <IconTrain size={28} /> },
] as const;

/** 로그인했던 브라우저 → /today/. 몸 안 인라인 스크립트(SignedInRedirect)는 머리의 스타일 링크가 다 받아질 때까지 기다려(느린 망·웹킷에서 회원이 첫 화면을 잠깐 봄),
 *  같은 일을 async 스크립트로 한 번 더 둔다 — async 는 스타일을 기다리지 않는다. 세션 값은 읽지 않고 "있나"만 본다. */
const GO_TODAY = `data:text/javascript,${encodeURIComponent(`try{if(localStorage.getItem(${JSON.stringify(SESSION_STORAGE_KEY)}))location.replace("/today/")}catch(e){}`)}`;

export default function Home() {
  return (
    <AppShell mainClassName="ld">
      {/* 회원 넘김을 스타일보다 먼저: async 스크립트는 React 가 머리로 올리고, 스타일을 기다리지 않고 바로 돈다(아래 몸 안 넘김은 그대로 — 둘째 그물). */}
      <script async src={GO_TODAY} />
      <SignedInRedirect to="/today/" />
      <header className="ld-head">
        <h1>달리기 전에 여는 로봄</h1>
        <Button variant="text" size="sm" href="/login/" className="ld-login">로그인</Button>
      </header>

      <div className="ld-grid">
        <div className="ld-main">
          <HeroScore />
          <nav className="ld-tiles" aria-label="바로 가기">
            {TILES.map((tile) => (
              <Card key={tile.href} href={tile.href} className="ld-tile">
                <span className="ld-tile-ic" aria-hidden="true">{tile.icon}</span>
                <span className="ld-tile-tx"><b>{tile.label}</b><small>{tile.line}</small></span>
              </Card>
            ))}
          </nav>
        </div>
        <aside className="ld-side" aria-label="곧 접수하는 대회와 홈 화면에 두기">
          <Card as="section" className="ld-soon" aria-labelledby="ld-soon-title">
            <h2 id="ld-soon-title">곧 접수하는 대회</h2>
            <SoonRaces rows={RACE_ROWS} />
            <Button variant="text" size="sm" href="/races/" iconEnd={<IconChevronRight size={16} />} className="ld-soon-more">대회 더 보기</Button>
          </Card>
          <AddToHome />
        </aside>
      </div>

      <details className="ld-guide">
        <summary><h2 id="ld-guide-title">지역·달별 대회 모아 보기</h2><IconChevronDown size={18} /></summary>
        <ul className="ld-glinks">
          <li><A href="/races/">전국 대회 달력 <IconChevronRight size={16} /></A></li>
          <li><A href="/races/weekend/">이번 주말 대회 <IconChevronRight size={16} /></A></li>
          <li><A href="/places/">전국 러닝 코스 {PLACES.length}곳 <IconChevronRight size={16} /></A></li>
          <li><A href="/tools/pace/">페이스 계산기 <IconChevronRight size={16} /></A></li>
          <li><A href="/guide/what-to-wear/">기온별 러닝 복장 <IconChevronRight size={16} /></A></li>
          <li><A href="/help/">고객센터 <IconChevronRight size={16} /></A></li>
        </ul>
        <nav className="ld-race-links" aria-label="대회·코스 모아 보기">
          {RACE_DISTANCES.map((item) => <A key={item.key} className="ld-chip" href={`/races/distance/${item.key}/`}>{item.label}</A>)}
          {RACE_MONTHS.filter((month) => month.key >= RACES_TODAY.slice(0, 7)).slice(0, 4).map((month) => <A key={month.key} className="ld-chip" href={`/races/month/${month.key}/`}>{Number(month.key.slice(5))}월 대회</A>)}
          {SIDO.slice(0, 6).map((sido) => <A key={sido.slug} className="ld-chip" href={`/places/${sido.slug}/`}>{sido.name} 러닝 코스</A>)}
        </nav>
      </details>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(homeStructuredData(DESCRIPTION)) }} />
    </AppShell>
  );
}
