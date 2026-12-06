// 없는 주소(404, 보드 PcStates 8). 막다른 길이 되지 않게 찾기, 뒤로, 오늘·대회, 그 밖의 자주 가는 곳을 둔다.
import type { Metadata } from "next";
import { IconHelp, IconPlaces, IconRaces, IconSearch, IconToday, IconTrain } from "@/components/icons";
import { OverlayButton, PublicLayout } from "@/components/shell";
import { BackButton } from "@/components/states/BackButton";
import { A, Button, buttonClass } from "@/components/ui";
import { SITE_NAME } from "@/lib/site";
import { NotFoundTitle } from "./NotFoundTitle";
import "./not-found.css";

const TITLE = "찾는 쪽이 없어요";

export const metadata: Metadata = {
  title: TITLE,
  description: "주소가 바뀌었거나 없는 화면이에요. 찾기로 대회·장소·훈련을 찾거나 오늘, 대회로 이동할 수 있어요.",
  robots: { index: false, follow: true },
};

const MORE = [
  { href: "/places/", label: "장소", icon: <IconPlaces size={16} /> },
  { href: "/train/", label: "훈련", icon: <IconTrain size={16} /> },
  { href: "/help/", label: "고객센터", icon: <IconHelp size={16} /> },
];

export default function NotFound() {
  return (
    <PublicLayout mainClassName="nf">
      <NotFoundTitle title={`${TITLE} | ${SITE_NAME}`} />
      <section className="nf-box" aria-labelledby="nf-title">
        <div className="nf-art" aria-hidden="true">
          <span className="num">404</span>
          <svg viewBox="0 0 360 120" preserveAspectRatio="none">
            <path d="M6 84c46 0 62-10 104-10s60 22 106 12 66-52 122-56" />
            <circle cx="338" cy="30" r="6" />
          </svg>
        </div>
        <h1 id="nf-title">길을 잘못 들었어요</h1>
        <p>주소가 바뀌었거나 없는 화면이에요</p>
        <OverlayButton overlay="search" className="nf-search" aria-label="대회·장소·훈련 찾기">
          <IconSearch size={19} /><span>대회·장소·훈련 찾기</span>
        </OverlayButton>
        <div className="nf-go">
          <BackButton className={buttonClass({ variant: "secondary", size: "lg" })} />
          <Button variant="primary" size="lg" href="/today/"><IconToday size={18} />오늘로 가기</Button>
          <Button size="lg" href="/races/"><IconRaces size={18} />대회</Button>
        </div>
        <nav className="nf-more" aria-label="자주 가는 곳">
          {MORE.map((item) => <A key={item.href} className="ui-chip" href={item.href}>{item.icon}{item.label}</A>)}
          <A className="ui-chip" href="/">첫 화면</A>
        </nav>
      </section>
    </PublicLayout>
  );
}
