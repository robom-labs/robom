"use client";
// ⑳ 기록 → 카드 · [저장] · [인증](20-P2 · REVISION_v24 §63-3 라 · §63-4 다). 기록 상세 · 오늘 칩이 같이 써요.
// 카드 그림 = RunCardView(RunCardFace) 그대로 · 계산 = lib/board/cert-records(→ lib/runcard checkCard). 두 번째 그림 코드 없음.
// [저장]: PC = 그림 내려받기 · 폰 = 공유 창(그림 파일) — 기기 안에서 끝나요(서버 0).
// [인증]: 글쓰기 초안(robom:cert-draft · BoardWrite 가 이미 읽는 길)에 카드 한 장을 두고 /board/write/?tag=cert 로.
//   인증 스위치(board.cert.enabled)가 꺼져 있거나 게시판이 꺼져 있으면 [인증]은 아예 없어요(가짜 버튼 금지).
// 같은 날 기록이 2개 이상이면 칩 줄([러닝 5.2km ✓] [근력 30분 ✓] · 처음엔 다 켜짐)로 묶어요(6개까지 · 합계 = 더한 값).
import { useMemo, useRef, useState } from "react";
import { IconCheck, IconClose, IconDownload } from "@/components/icons";
import { Button } from "@/components/ui/ds";
import { toast } from "@/components/ui/Toast";
import { saveCertDraft } from "@/lib/board/cert";
import { certCardOf, certDraftOf, pickRecords, recordChipText, type CertRecord } from "@/lib/board/cert-records";
import { certOn } from "@/lib/live/board";
import { saveCardImage } from "./card-image";
import { RunCardFace } from "./RunCardView";
import { useBoardCats, useBoardSwitch } from "./use-board";
import "./runcard.css";
import "./cert-box.css";

/** 인증 글쓰기 주소(자료 없음 · 초안은 이 기기에) */
export const CERT_FROM_RECORD_HREF = "/board/write/?tag=cert";

/** 인증을 올릴 수 있나: 게시판 켜짐 + 서버 말머리에 러닝인증(board.cert.enabled). 묻는 중 · 꺼짐 = false. */
export function useCertOn(): boolean {
  const { state, db } = useBoardSwitch();
  const cats = useBoardCats(state === "on" ? db : null);
  return state === "on" && Boolean(cats) && certOn(cats ?? null);
}

const store = () => { try { return window.localStorage; } catch { return null; } };

type Props = {
  /** 그날 기록(첫 줄 = 이 기록 · 6개까지). 짧은 기록은 부르는 쪽에서 이미 뺐어요. */
  records: readonly CertRecord[];
  /** 한국 날짜 오늘(카드 날짜 검사) */
  today: string;
  /** record = 카드 + [저장] + [인증] · today = 오늘 칩(칩 줄 + [오늘 운동 인증] + ✕ · 인증이 꺼져 있으면 없음) */
  mode?: "record" | "today";
  /** 오늘 칩 ✕ */
  onClose?: () => void;
  /** 내 기록일 때만 true — 미리 보기(예시 러너) 기록이면 [저장]만 두고 [인증]은 없어요(남의 기록을 내 글로 올리지 않게). */
  mine?: boolean;
  className?: string;
};

export function CertBox({ records, today, mode = "record", onClose, className, mine = true }: Props) {
  const certAllowed = useCertOn() && mine;
  const [off, setOff] = useState<ReadonlySet<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const picked = useMemo(() => pickRecords(records, off), [records, off]);
  const card = useMemo(() => certCardOf(picked, today), [picked, today]);
  if (!card || (mode === "today" && !certAllowed)) return null;

  const flip = (id: string) => setOff((now) => {
    const next = new Set(now);
    if (next.has(id)) next.delete(id);
    else if (records.length - next.size > 1) next.add(id); // 하나는 늘 남겨요
    return next;
  });

  const save = async () => {
    const svg = box.current?.querySelector<SVGSVGElement>("svg.rc");
    if (!svg || busy) return;
    setBusy(true);
    const result = await saveCardImage(svg, card.date);
    setBusy(false);
    if (result === "download") toast("그림을 내려받았어요");
    else if (result === "fail") toast("그림을 못 만들었어요");
  };

  const cert = () => {
    const draft = certDraftOf(picked, today);
    if (!draft || !saveCertDraft(store(), draft, Date.now())) { toast("이 브라우저에 초안을 못 남겨요"); return; }
    window.location.href = CERT_FROM_RECORD_HREF;
  };

  return (
    <div className={["cb", className].filter(Boolean).join(" ")} data-cert-box={mode} data-cert-items={card.items.length}>
      {mode === "today" && (
        <div className="cb-today">
          <Button type="button" size="sm" className="cb-cert" onClick={cert} data-cert-go="">오늘 운동 인증</Button>
          {onClose && <button type="button" className="cb-x" aria-label="오늘 운동 인증 닫기" onClick={onClose}><IconClose size={18} /></button>}
        </div>
      )}
      {records.length > 1 && (
        <div className="cb-chips" role="group" aria-label={`같은 날 기록 ${records.length}`}>
          {records.map((record) => {
            const on = !off.has(record.id);
            return (
              <button key={record.id} type="button" className="cb-chip" aria-pressed={on} onClick={() => flip(record.id)}>
                {on && <IconCheck size={15} />}{recordChipText(record)}
              </button>
            );
          })}
        </div>
      )}
      {mode === "record" && (
        <>
          <div ref={box} className="cb-card" data-cert-card="">
            <RunCardFace card={card} face={card.items.length > 1 ? "combo" : "record"} />
          </div>
          <div className="cb-acts">
            <Button type="button" size="sm" icon={<IconDownload size={16} />} busy={busy} onClick={() => void save()} data-cert-save="">저장</Button>
            {certAllowed && <Button type="button" size="sm" className="cb-cert" onClick={cert} data-cert-go="">인증</Button>}
          </div>
        </>
      )}
    </div>
  );
}
