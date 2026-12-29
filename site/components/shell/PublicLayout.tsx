// 로그인 쪽 틀: 읽는 쪽(AppShell)과 같은 위 메뉴와 바닥글. 하단 메뉴는 없고, 위 메뉴의 검색과 로그인 단추도 뺀다(이미 로그인 쪽).
import type { ReactNode } from "react";
import { LegalFooter } from "./AppShell";
import { ShellOverlays } from "./ShellOverlays";
import { SiteTop } from "./SiteBars";

export function PublicLayout({ children, mainClassName }: { children: ReactNode; mainClassName?: string }) {
  return (
    <div className="sh sh--pub">
      <SiteTop bare />
      <div className="sh-main">
        <main id="main" className={mainClassName}>{children}</main>
        <LegalFooter />
      </div>
      <ShellOverlays />
    </div>
  );
}
