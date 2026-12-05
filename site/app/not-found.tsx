// 없는 주소(404). 막다른 길이 되지 않게 첫 화면·대회·장소로 가는 길을 둔다.
import type { Metadata } from "next";
import { IconPlaces, IconRaces } from "@/components/icons";
import { PublicLayout } from "@/components/shell";
import { Button } from "@/components/ui";
import { SITE_NAME } from "@/lib/site";
import { NotFoundTitle } from "./NotFoundTitle";
import "./not-found.css";

const TITLE = "찾는 쪽이 없어요";

export const metadata: Metadata = {
  title: TITLE,
  description: "주소가 바뀌었거나 없는 화면이에요. 로봄 첫 화면, 대회, 장소로 이동할 수 있어요.",
  robots: { index: false, follow: true },
};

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
        <div className="nf-go">
          <Button variant="primary" size="lg" href="/">첫 화면</Button>
          <Button size="lg" href="/races/"><IconRaces size={18} />대회</Button>
          <Button size="lg" href="/places/"><IconPlaces size={18} />장소</Button>
        </div>
      </section>
    </PublicLayout>
  );
}
