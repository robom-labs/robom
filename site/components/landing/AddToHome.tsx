"use client";
// "홈 화면에 두기" 안내(결정 2: 새 앱이 나올 때까지 앱 받기는 내리고 웹만으로 끝까지). 첫 화면 맨 아래 한 줄 · /get/runningbom/ 에서 같이 쓴다.
// 브라우저가 설치 창을 줄 수 있을 때(안드로이드 크롬 등 beforeinstallprompt)만 [홈 화면에 두기] 버튼이 진짜로 생긴다.
// 그 밖에는 기기별 방법(아이폰 사파리 · 안드로이드 · PC)을 글로 보여 준다. 저장·전송하는 것은 없다.
import { useEffect, useState, useSyncExternalStore } from "react";
import { IconChevronRight } from "../icons";
import { Button, Sheet } from "../ui/ds";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** 이미 홈 화면에서 연 경우(앱처럼 열림). */
const standalone = () => window.matchMedia?.("(display-mode: standalone)").matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const noop = () => () => {};

export const HOME_STEPS: readonly { who: string; steps: string }[] = [
  { who: "아이폰 사파리", steps: "아래 가운데 공유 버튼(네모에 위 화살표) › 홈 화면에 추가 › 추가" },
  { who: "안드로이드 크롬·삼성 인터넷", steps: "오른쪽 위 ⋮ 또는 아래 ☰ › 홈 화면에 추가(또는 앱 설치) › 추가" },
  { who: "PC 크롬·엣지", steps: "주소창 오른쪽 설치 버튼 › 설치. 없으면 즐겨찾기에 두어요" },
];

export function HomeSteps() {
  return (
    <ol className="ld-home-steps">
      {HOME_STEPS.map((item) => <li key={item.who}><b>{item.who}</b><span>{item.steps}</span></li>)}
    </ol>
  );
}

function useInstallPrompt() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  // 서버 렌더·첫 하이드레이션에서는 false(같은 HTML), 브라우저에서만 실제 값.
  const opened = useSyncExternalStore(noop, standalone, () => false);
  const done = installed || opened;
  useEffect(() => {
    const onPrompt = (next: Event) => { next.preventDefault(); setEvent(next as InstallEvent); };
    const onInstalled = () => { setInstalled(true); setEvent(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  const install = async () => {
    if (!event) return;
    await event.prompt();
    const choice = await event.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") setInstalled(true);
    setEvent(null);
  };
  return { canInstall: Boolean(event), done, install };
}

/** 한 줄 안내 + [방법 보기] 창. */
export function AddToHome({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const { canInstall, done, install } = useInstallPrompt();
  if (done) return null;
  return (
    <div className={["ld-home", className].filter(Boolean).join(" ")}>
      <p><b>홈 화면에 두면 앱처럼 바로 열려요</b><span>따로 받을 것 없이 이 사이트 그대로</span></p>
      <Button variant="text" size="sm" onClick={() => setOpen(true)} iconEnd={<IconChevronRight size={16} />}>방법 보기</Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="홈 화면에 두기"
        description="한 번만 해 두면 아이콘을 눌러 바로 열려요."
        footer={canInstall
          ? <Button variant="primary" size="lg" block onClick={() => { void install().finally(() => setOpen(false)); }}>홈 화면에 두기</Button>
          : <Button variant="secondary" size="lg" block onClick={() => setOpen(false)}>닫기</Button>}
      >
        <HomeSteps />
      </Sheet>
    </div>
  );
}

/** 브라우저가 설치 창을 줄 수 있을 때만 보이는 진짜 버튼. 못 주면 아무것도 그리지 않는다(방법 글만). */
export function InstallNow() {
  const { canInstall, done, install } = useInstallPrompt();
  if (done) return <p className="ld-home-done" role="status">지금 홈 화면에서 열었어요. 이미 앱처럼 쓰고 있어요.</p>;
  if (!canInstall) return null;
  return <Button variant="primary" size="lg" onClick={() => { void install(); }}>홈 화면에 두기</Button>;
}
