"use client";
// 도구 카드 틀과 결과 글(대개편 11b). 왼쪽(폰은 위) 입력 2~3칸 · 오른쪽(폰은 아래) 큰 결과 하나 + 표 · [공유] · 주의 한 줄.
// 결과 칸은 자리를 미리 잡아 둬서 값이 바뀌어도 화면이 밀리지 않는다.
import type { ReactNode } from "react";
import { A } from "@/components/ui/A";
import { Card } from "@/components/ui/ds";
import { useUnits } from "@/lib/prefs/display";
import { paceParts } from "@/lib/format";
import { RACE_DISTANCES, distanceKm } from "@/lib/tools/formulas";
import { ShareButton } from "./ShareButton";
import "./tools.css";

export function ToolCard({ title, inputs, result, extra, caution, share, embed, className }: {
  /** 화면 읽기용 이름 */
  title: string;
  inputs: ReactNode;
  result: ReactNode;
  /** 결과 아래 표·링크 */
  extra?: ReactNode;
  caution?: string;
  /** 공유 주소 만들기(없으면 버튼 없음) */
  share?: () => string;
  /** 다른 화면에 끼운 작은 모양(공유 없음·한 칸) */
  embed?: boolean;
  className?: string;
}) {
  return (
    <Card as="section" className={["tl-tool", embed && "tl-tool--embed", className].filter(Boolean).join(" ")} aria-label={title}>
      <div className="tl-in">{inputs}</div>
      <div className="tl-out">
        <div className="tl-result" aria-live="polite">{result}</div>
        {caution && <p className="tl-caution">{caution}</p>}
        {extra}
        {share && !embed && <ShareButton title={title} getUrl={share} />}
      </div>
    </Card>
  );
}

/** 값을 아직 못 계산할 때(빈칸·틀린 값) 결과 자리. */
export function Waiting({ children = "칸을 채우면 바로 계산해요." }: { children?: ReactNode }) {
  return <p className="tl-wait">{children}</p>;
}

/** 큰 결과 숫자 하나. */
export function Big({ label, value, unit, sub }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode }) {
  return (
    <div className="tl-big">
      <span className="tl-big-l">{label}</span>
      <span className="tl-big-v"><b className="tl-num">{value}</b>{unit && <small>{unit}</small>}</span>
      {sub && <span className="tl-big-s">{sub}</span>}
    </div>
  );
}

/** 결과 표(제목 칸 + 숫자 칸, 숫자는 오른쪽 맞춤). */
export function ResultTable({ caption, head, rows }: { caption: string; head: readonly [string, ...string[]]; rows: readonly { key: string; cells: readonly ReactNode[]; mark?: boolean }[] }) {
  return (
    <div className="tl-table-wrap" role="group" aria-label={caption} tabIndex={0}>
      <table className="tl-table">
        <caption className="sr-only">{caption}</caption>
        <thead><tr>{head.map((cell, index) => <th key={cell} scope="col" data-num={index ? "" : undefined}>{cell}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} data-mark={row.mark ? "" : undefined}>
              {row.cells.map((cell, index) => (index === 0 ? <th key={index} scope="row">{cell}</th> : <td key={index} data-num=""><span className="tl-num">{cell}</span></td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 설정(km/마일 · 1km당/시속)대로 페이스 글. kind "per" 는 늘 1km(마일)당, "speed" 는 늘 시속. */
export function usePaceText() {
  const u = useUnits();
  return (sec: number | null | undefined, kind: "auto" | "per" | "speed" = "auto") => {
    if (!sec || !Number.isFinite(sec)) return { value: "—", unit: "", text: "—" };
    const parts = paceParts(sec, kind === "auto" ? u.prefs : { unit: u.prefs.unit, pace: kind });
    return { ...parts, text: `${parts.value}${parts.unit}` };
  };
}

/** 이어지는 도구 링크 줄. */
export function NextLinks({ links }: { links: readonly { href: string; label: string }[] }) {
  if (!links.length) return null;
  return (
    <ul className="tl-next">
      {links.map((link) => <li key={link.href}><A className="tl-next-a" href={link.href}>{link.label}<span aria-hidden="true"> →</span></A></li>)}
    </ul>
  );
}

/** 거리 값 이름: "half" → "하프", "7.5" → "7.5km"(마일 설정이면 mi). */
export function useDistanceLabel() {
  const u = useUnits();
  return (d: string) => RACE_DISTANCES.find((item) => item.key === d)?.label ?? u.kmText(distanceKm(d) ?? 0);
}
