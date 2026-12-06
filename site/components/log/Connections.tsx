"use client";
// 기록 연결(24판 §6·§12): 갤럭시 워치·삼성 헬스 / 가민 / 애플워치 세 줄만. 파일 올리기는 없다.
// 웹에서는 연결할 수 없으므로 버튼은 "앱에서 연결하기"(휴대폰에서 이어 하기 QR). 상태는 미리 보기 러너 피리 기준.
import { OverlayButton } from "@/components/shell";
import { Chip, buttonClass } from "@/components/ui";
import { LOG_SYNC } from "@/data/log";
import { IconApple, IconGarmin, IconWatch } from "./LogIcons";

export function Connections({ compact = false }: { compact?: boolean }) {
  return (
    <section className={`ui-card lg-conn${compact ? " lg-conn--compact" : ""}`} aria-labelledby="lg-conn-title">
      <div className="lg-conn-head">
        <h2 id="lg-conn-title">기록 연결</h2>
        <span className="ui-meta">{LOG_SYNC.at}</span>
      </div>
      <ul>
        <li>
          <span className="lg-conn-ic" data-k="galaxy"><IconWatch size={20} /></span>
          <span className="lg-conn-t"><b>갤럭시 워치 · 삼성 헬스</b><small>헬스 커넥트로 가져와요</small></span>
          <Chip tone="green">연결됨</Chip>
        </li>
        <li>
          <span className="lg-conn-ic" data-k="garmin"><IconGarmin size={20} /></span>
          <span className="lg-conn-t"><b>가민</b><small>연결 안 함</small></span>
          <OverlayButton overlay="phone" className={buttonClass({ variant: "secondary", size: "sm" })}>앱에서 연결하기</OverlayButton>
        </li>
        <li>
          <span className="lg-conn-ic" data-k="apple"><IconApple size={20} /></span>
          <span className="lg-conn-t"><b>애플워치</b><small>아이폰 앱 준비 중</small></span>
          <Chip>준비 중</Chip>
        </li>
      </ul>
    </section>
  );
}
