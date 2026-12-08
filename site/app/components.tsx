// 예전부터 있던 설치 안내·정책 쪽이 쓰는 부품. 틀(윗줄 메뉴·바닥글)은 새 사이트의 PublicLayout 을 쓴다.
/* eslint-disable @next/next/no-img-element -- 로컬 SVG는 변환 없이 직접 제공해 이미지 런타임을 싣지 않는다. */
import type { ReactNode } from "react";
import { PublicLayout, type PublicNavKey } from "@/components/shell";
import type { FamilyApp } from "./app-data";

/** 설치 안내 쪽(/get/runningbom/)의 앱 글자 표식. 로봄 워드마크는 components/brand/Wordmark 를 쓴다. */
export function Wordmark({ app }: { app: FamilyApp }) {
  return (
    // 화면 읽기에는 앱 이름 하나(role=img + aria-label). 1px 화면 읽기 전용 글을 겹쳐 두지 않는다(글자 맞춤 검사에서 겹침).
    <span className={`wordmark ${app.tone}`} role="img" aria-label={app.name}>
      <span aria-hidden="true">{app.prefix}</span>
      <img src={`/brand/bom-${app.id}.svg`} alt="" aria-hidden="true" width={200} height={120} />
    </span>
  );
}

export function AppGlyph({ app, large = false }: { app: FamilyApp; large?: boolean }) {
  return (
    <span className={`app-glyph ${app.tone}${large ? " large" : ""}`} aria-hidden="true">
      <img src={`/icons/${app.id}.svg`} alt="" width={64} height={64} />
    </span>
  );
}

export function PageShell({ children, current }: { children: ReactNode; current?: string }) {
  const nav = current === "help" ? ("help" satisfies PublicNavKey) : undefined;
  return <PublicLayout current={nav}>{children}</PublicLayout>;
}
