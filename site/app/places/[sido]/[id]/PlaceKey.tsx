// 시안 2판 RaceC 「코스 안」(휴대폰): 지도 아래 큰 길이 숫자 + 있는 편의 시설만 동그라미 아이콘(화장실 · 급수대 · 가로등).
// 768 이상은 숨김(머리줄 길이 글 · 안내 목록이 같은 정보). 자료에 없는 시설은 그리지 않는다(짐작 금지).
import { amenitiesOf } from "@/data/place-info";
import type { Place } from "@/data/places";
import { IconExternal, IconRoute } from "@/components/icons";
import { A } from "@/components/ui";
import { lenOf } from "../../card-data";
import { naverRouteUrl } from "../../naver-route";

const ICON = {
  toilet: <path d="M7 4h4v6H7zM5 10h12a5 5 0 0 1-5 5h-2l1 5H8l1-5a5 5 0 0 1-4-5z" />,
  water: <><path d="M9 3h6M12 3v4M7 9h10v2a5 5 0 0 1-10 0z" /><path d="M12 16v5" /></>,
  light: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
} as const;
const NAME = { toilet: "화장실", water: "급수대", light: "가로등" } as const;

export function PlaceKey({ place }: { place: Place }) {
  const len = lenOf(place);
  const has = amenitiesOf(place) ?? {};
  const keys = (["toilet", "water", "light"] as const).filter((key) => has[key]);
  return (
    <div className="pl3-key">
      {len && !len.open && <p className="pl3-km"><b className="num">{len.km < 1 ? Math.round(len.km * 1000) : len.km.toFixed(1)}</b>{len.km < 1 ? "m" : "km"}</p>}
      {keys.length > 0 && (
        <ul className="pl3-amen" aria-label="편의 시설">
          {keys.map((key) => (
            <li key={key}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[key]}</svg>
              <span>{NAME[key]}</span>
            </li>
          ))}
        </ul>
      )}
      <A className="ui-btn ui-btn--primary pl3-go" href={naverRouteUrl(place)}><IconRoute size={17} />네이버 지도 길찾기<IconExternal size={15} /></A>
    </div>
  );
}
