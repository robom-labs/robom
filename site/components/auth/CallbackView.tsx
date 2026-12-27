"use client";
// /auth/callback/ 화면: 가운데 로봄 표시 + "로그인하는 중…". 코드 교환 → 주소 지우기 → 갈 곳으로.
// 로그인 값이 없는 빌드면 주소만 지우고 손님 안내(children)를 그대로 보여 준다.
import { useEffect, useState } from "react";
import { scrubAuthQuery } from "@/app/auth/callback/auth-query-scrubber";
import { RobomLogo } from "@/components/brand/RobomLogo";
import { getAuthBackend } from "@/lib/auth";
import { browserStore, runCallback } from "@/lib/auth/callback";
import { settleOwner, storageFull } from "@/lib/auth/session";
import { useAuthAvailable } from "./hooks";

export function CallbackView({ children }: { children: React.ReactNode }) {
  const available = useAuthAvailable();
  const [stay, setStay] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      const backend = await getAuthBackend();
      const target = await runCallback({ backend, search: window.location.search, hash: window.location.hash, scrub: scrubAuthQuery, local: browserStore("local"), session: browserStore("session"), settle: settleOwner, full: storageFull })
        .catch(() => { scrubAuthQuery(); return "/login/?e=error"; });
      if (!live) return;
      if (target) window.location.replace(target);
      else setStay(true);
    })();
    return () => { live = false; };
  }, []);

  if (!available || stay) return <>{children}</>;
  return (
    <section className="au-callback" aria-live="polite" aria-busy="true">
      <RobomLogo width={124} />
      <h1><span className="au-spin" aria-hidden="true" />로그인 중</h1>
    </section>
  );
}
