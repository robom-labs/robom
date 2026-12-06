"use client";
// ① 약관(보드 PcWelcome 1): 모두 동의 + 필수 3줄 + 선택 3줄(건강 정보·마케팅·밤 알림). 줄마다 "보기"로 요약을 펼치고 전체는 새 창.
// 위치기반서비스 동의는 웹에서 받지 않는다(REVISION_v24 §32): 앱이 처음 GPS 기록을 할 때 묻는다.
import { useState } from "react";
import { IconArrowRight, IconCheck, IconChevronDown } from "@/components/icons";
import { A, Button } from "@/components/ui";
import { LOCATION_TERMS_HREF, WEB_CONSENTS, providerInfo, recordConsents, type ConsentId } from "@/lib/auth";
import { useWelcome } from "./context";

/** "보기"로 펼치는 짧은 요약. 전체 문안은 약관 쪽(초안: robom-site-work/legal-drafts)에 있다. */
const SUMMARY: Partial<Record<ConsentId, string[]>> = {
  TERMS: ["로봄을 쓰는 기본 규칙이에요", "글·톡방은 커뮤니티 규칙을 지켜 주세요", "유료 기능은 앱에서만 결제해요"],
  PRIVACY: ["로그인 회원 번호·이메일, 닉네임, 내 동네, 출생연도, 질문 답과 플랜을 받아요", "출생연도·이메일은 다른 회원에게 보이지 않아요", "탈퇴하면 보통 15분 안에 서버에서 지워져요"],
  HEALTH_DATA: ["워치 심박과 직접 적은 몸무게를 심박 구간·훈련 강도 계산에 써요", "연결하지 않아도 다른 기능은 그대로예요"],
  MARKETING_PUSH: ["대회 접수 소식과 새 기능을 알려 드려요", "끄셔도 서비스는 그대로예요"],
  NIGHT_PUSH: ["밤 9시~아침 8시에도 알림을 받아요", "끄면 그 시간 알림은 아침에 모아서 와요"],
};

function Row({ id, label, note, required, href, on, toggle }: { id: ConsentId; label: string; note?: string; required: boolean; href?: string; on: boolean; toggle: () => void }) {
  const [open, setOpen] = useState(false);
  const summary = SUMMARY[id];
  return (
    <li className="wc-term" data-on={on || undefined}>
      <div className="wc-term-row">
        <label className="wc-check">
          <input type="checkbox" checked={on} onChange={toggle} />
          <span className="wc-box" aria-hidden="true"><IconCheck size={14} strokeWidth={3} /></span>
          <span className="wc-term-tag" data-req={required || undefined}>{required ? "필수" : "선택"}</span>
          <span className="wc-term-lb">{label}</span>
        </label>
        {summary && (
          <button type="button" className="wc-term-more" aria-expanded={open} aria-controls={`term-${id}`} onClick={() => setOpen(!open)}>
            보기<IconChevronDown size={14} />
          </button>
        )}
      </div>
      {note && <p className="wc-term-note">{note}</p>}
      {summary && open && (
        <div className="wc-term-body" id={`term-${id}`}>
          <ul>{summary.map((line) => <li key={line}>{line}</li>)}</ul>
          {href && <A href={href} external>전체 보기</A>}
        </div>
      )}
    </li>
  );
}

export function TermsStep() {
  const { backend, user, state, goNext, go, markSaved } = useWelcome();
  const [checked, setChecked] = useState<Set<ConsentId>>(new Set());
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const required = WEB_CONSENTS.filter((item) => item.required);
  const optional = WEB_CONSENTS.filter((item) => !item.required);
  const left = required.filter((item) => !checked.has(item.id)).length;
  const all = WEB_CONSENTS.every((item) => checked.has(item.id));
  const changed = Boolean(state?.profileOk); // 약관 판이 바뀐 기존 회원
  const provider = providerInfo(user?.provider);

  const toggle = (id: ConsentId) => setChecked((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  async function submit() {
    if (!backend || left > 0) return;
    setStatus("saving");
    const error = await recordConsents(backend, WEB_CONSENTS.filter((item) => checked.has(item.id)));
    if (error) return setStatus("error");
    markSaved();
    if (changed) go("/today/");
    else goNext("terms");
  }

  return (
    <section className="wc-step" aria-labelledby="wc-h">
      <h1 id="wc-h">{changed ? "약관이 바뀌었어요" : "약관에 동의해 주세요"}</h1>
      {provider && !changed && <p className="wc-via"><span className="wc-via-dot" data-p={provider.key} aria-hidden="true" />{provider.name} 계정으로 가입 중</p>}
      <p className="wc-why">로봄을 쓰려면 꼭 필요한 동의예요. 선택은 안 해도 다음으로 갈 수 있어요.</p>

      <label className="wc-all" data-on={all || undefined}>
        <input type="checkbox" checked={all} onChange={() => setChecked(all ? new Set() : new Set(WEB_CONSENTS.map((item) => item.id)))} />
        <span className="wc-box" aria-hidden="true"><IconCheck size={15} strokeWidth={3} /></span>
        <span><b>모두 동의</b><small>선택 항목 포함</small></span>
      </label>

      <p className="wc-group">필수</p>
      <ul className="wc-terms">{required.map((item) => <Row key={item.id} {...item} on={checked.has(item.id)} toggle={() => toggle(item.id)} />)}</ul>
      <p className="wc-group">선택</p>
      <ul className="wc-terms">{optional.map((item) => <Row key={item.id} {...item} on={checked.has(item.id)} toggle={() => toggle(item.id)} />)}</ul>
      <p className="wc-loc">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
        <span>위치정보는 웹에서 쓰지 않아요. 휴대폰 앱에서 처음 달린 길을 기록할 때 따로 여쭤봐요 · <A href={LOCATION_TERMS_HREF} external>위치기반서비스 이용약관</A></span>
      </p>
      <p className="wc-fine">선택 항목은 거부해도 불이익이 없고, 설정에서 언제든 바꿀 수 있어요.</p>

      {status === "error" && <p className="wc-err" role="alert">저장하지 못했어요. 다시 눌러 주세요.</p>}
      <div className="wc-actions">
        <Button variant="primary" size="lg" disabled={left > 0 || status === "saving"} onClick={() => void submit()}>
          {status === "saving" ? <><span className="au-spin" aria-hidden="true" />저장 중</> : status === "error" ? "다시 시도" : <>동의하고 계속하기<IconArrowRight size={18} /></>}
        </Button>
        {left > 0 && <p className="wc-left" aria-live="polite">필수 {left}개가 남았어요</p>}
      </div>
    </section>
  );
}
