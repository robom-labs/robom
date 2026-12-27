"use client";
// ① 약관(보드 PcWelcome 1): 모두 동의 + 필수 3줄 + 선택 3줄(건강 정보·소식 알림·밤 알림). 줄마다 "보기"로 요약을 펼치고 전체는 새 창.
// 위치기반서비스 동의는 웹에서 받지 않는다(REVISION_v24 §32): 앱이 처음 GPS 기록을 할 때 묻는다.
// 위치 안내(법, 대개편 10): 실제 동작 그대로만 적는다(loc.auto 꺼짐 = 지금 동작) — 지금 위치는 [내 위치로 찾기] 등 위치 버튼을 누를 때만 브라우저에서 쓰고,
// 좌표는 이 기기 안에서만(약 100m 점 · 이 탭 30분 robom:loc:here), [맞아요]·직접 고른 내 동네(시·군·구)는 이 브라우저(robom:region:v1),
// "위치 쓰지 않기"·거절 기록은 robom:loc:v3, 서버(회원)에는 시·군·구만(키 목록 lib/region-keys KEYS_WHEN_OFF · data/legal.ts 8번 표와 같은 뜻). 쪽을 열 때 묻지 않고 찾는 글은 loc.auto 를 켜는 날(공지 30일 뒤)에만 넣는다. 과장·약속은 쓰지 않는다.
// 잘못된 계정으로 들어왔으면 "다른 계정으로 시작하기"(이 브라우저에서 로그아웃 → 로그인 화면).
import { useState } from "react";
import { IconArrowRight, IconCheck, IconChevronDown } from "@/components/icons";
import { useLeaveAsk } from "@/components/auth/LeaveAsk";
import { A } from "@/components/ui";
import { Button } from "@/components/ui/ds";
import { LOCATION_TERMS_HREF, WEB_CONSENTS, providerInfo, recordConsents, type ConsentId } from "@/lib/auth";
import { signOut } from "@/lib/auth/session";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { useWelcome } from "./context";

/** "보기"로 펼치는 짧은 요약. 전체 문안은 약관 쪽(/terms/ · /privacy/)에 있다. */
const SUMMARY: Partial<Record<ConsentId, string[]>> = {
  // ㉒ 22-W1(#271 새 약관 제11조): open 단계는 모든 기능 지금 무료 · 결제 없음. paid 는 옛 줄 그대로.
  TERMS: ["로봄 이용 기본 규칙", "모임·톡방 커뮤니티 규칙", PREMIUM_VISIBLE ? "결제는 앱에서만" : "모든 기능 지금 무료"],
  PRIVACY: ["회원 번호 · 이메일 · 닉네임 · 동네 · 출생연도 · 질문 답 · 플랜", "출생연도 · 이메일 비공개", "탈퇴 시 보통 15분 안 삭제"],
  HEALTH_DATA: ["워치 심박 · 직접 쓴 몸무게", "심박 구간 · 훈련 강도 계산", "연결 안 해도 기록 그대로"],
  MARKETING_PUSH: ["대회 접수 · 새 기능 소식", "꺼도 서비스 그대로"],
  NIGHT_PUSH: ["21시~08시에도 알림", "끄면 아침에 모아서"],
};

/** 위치 안내 세 줄(약관 화면). data/legal.ts "웹(robom.kr)" 줄과 같은 사실만. */
const LOCATION_LINES = [
  "지금 위치는 위치 찾기 버튼을 누를 때만 브라우저에서 써요",
  "좌표는 이 기기에서만 · 서버엔 시·군·구만",
  "달린 길 기록은 앱에서 처음 기록할 때 따로 동의를 받아요",
] as const;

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
          <button type="button" className="wc-term-more" aria-expanded={open} aria-controls={`term-${id}`} aria-label={`${label} 보기`} onClick={() => setOpen(!open)}>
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
  const [status, setStatus] = useState<"idle" | "saving" | "error" | "leaving">("idle"), leave = useLeaveAsk();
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

  async function otherAccount() {
    setStatus("leaving");
    await signOut("local");
    go("/login/");
  }

  return (
    <section className="wc-step" aria-labelledby="wc-h">
      <h1 id="wc-h">{changed ? "바뀐 약관 동의" : "약관 동의"}</h1>
      {provider && !changed && <p className="wc-via"><IconCheck size={14} strokeWidth={2.6} />{provider.name} 계정으로 가입 중</p>}
      <p className="wc-why">필수 3개만 고르면 돼요 · 선택은 안 해도 다음으로 가요</p>

      <label className="wc-all" data-on={all || undefined}>
        <input type="checkbox" checked={all} onChange={() => setChecked(all ? new Set() : new Set(WEB_CONSENTS.map((item) => item.id)))} />
        <span className="wc-box" aria-hidden="true"><IconCheck size={15} strokeWidth={3} /></span>
        <span><b>모두 동의</b><small>선택 항목 포함</small></span>
      </label>

      <p className="wc-group">필수</p>
      <ul className="wc-terms">{required.map((item) => <Row key={item.id} {...item} on={checked.has(item.id)} toggle={() => toggle(item.id)} />)}</ul>
      <p className="wc-group">선택</p>
      <ul className="wc-terms">{optional.map((item) => <Row key={item.id} {...item} on={checked.has(item.id)} toggle={() => toggle(item.id)} />)}</ul>
      <div className="wc-loc">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.1 7-11.5A7 7 0 0 0 5 9.5C5 14.9 12 21 12 21z" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
        <span>
          <b>위치정보</b>
          <ul>{LOCATION_LINES.map((line) => <li key={line}>{line}</li>)}</ul>
          <A href={LOCATION_TERMS_HREF} external>위치기반서비스 이용약관</A>
        </span>
      </div>
      <p className="wc-fine">선택은 거부해도 불이익이 없고, 설정에서 바꿀 수 있어요</p>

      {status === "error" && <p className="wc-err" role="alert">저장하지 못했어요 · 다시 눌러 주세요</p>}
      <div className="wc-actions">
        <Button variant="primary" size="lg" className="wc-next" disabled={left > 0} busy={status === "saving"} aria-describedby={left > 0 ? "wc-need" : undefined} onClick={() => void submit()} iconEnd={status === "saving" ? undefined : <IconArrowRight size={18} />}>
          {status === "saving" ? "저장 중" : status === "error" ? "다시 시도" : "동의하고 다음"}
        </Button>
        {left > 0 && <p className="wc-need" id="wc-need" aria-live="polite">필수 {left}개를 골라 주세요</p>}
      </div>
      {!changed && (
        <p className="wc-other">
          <button type="button" className="wc-link" disabled={status === "leaving"} onClick={() => leave.ask(() => void otherAccount())}>다른 계정으로 시작하기</button>{leave.sheet}
        </p>
      )}
    </section>
  );
}
