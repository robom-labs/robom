"use client";
// 문의하기: 종류와 내용을 고르면 내 메일 앱이 그 내용으로 열린다. 이 화면은 서버로 아무것도 보내지 않는다.
// PC 에 메일 앱이 없으면 아무 일도 안 일어난 것처럼 보여서(12/9 점검), 누른 뒤에는 "안 열리면 주소 복사" 한 줄을 보여 준다.
import { useState } from "react";
import { IconExternal, IconMail } from "@/components/icons";
import { Button } from "@/components/ui/ds";
import { PREMIUM_VISIBLE, SUPPORT_EMAIL, mailto } from "@/lib/site";
import { copyAddress } from "./ContactButton";

// 메일 주소 줄(mailto)은 길이에 한계가 있어 짧게 받는다. 긴 이야기는 열린 메일에서 이어 쓴다.
const MAX = 400;
// ㉒ §65-3: open 단계에는 "프리미엄과 결제" · "환불" 문의 종류 없음.
const KINDS = ["계정과 로그인", "기록과 기기 연결", "훈련", "프리미엄과 결제", "환불", "대회와 코스 정보", "모임과 신고", "그 밖의 문의"].filter((kind) => PREMIUM_VISIBLE || (kind !== "프리미엄과 결제" && kind !== "환불"));

export function AskForm() {
  const [kind, setKind] = useState(KINDS[0]);
  const [body, setBody] = useState("");
  const [tried, setTried] = useState(false);
  const href = `${mailto(`[로봄 문의] ${kind}`)}${body.trim() ? `&body=${encodeURIComponent(body.trim())}` : ""}`;

  return (
    <form className="hp-form" onSubmit={(event) => { event.preventDefault(); setTried(true); window.location.href = href; }}>
      <label className="ui-field">
        <span className="ui-label">종류</span>
        <select className="ui-select" value={kind} onChange={(event) => setKind(event.target.value)}>
          {KINDS.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="ui-field">
        <span className="ui-label hp-form-label">내용<span>{body.length} / {MAX}</span></span>
        <textarea className="ui-textarea" value={body} maxLength={MAX} placeholder="어떤 화면, 무슨 일" onChange={(event) => setBody(event.target.value)} />
      </label>
      <p className="hp-form-note">비밀번호, 인증번호는 빼고</p>
      <div className="hp-form-actions">
        <Button type="submit" icon={<IconMail size={18} />} iconEnd={<IconExternal size={15} />}>메일 앱 열기</Button>
        <Button onClick={() => { void copyAddress(); }}>주소 복사</Button>
        <span className="ui-meta">메일 앱으로, {SUPPORT_EMAIL}</span>
      </div>
      {tried && <p className="hp-form-tried" role="status">메일 앱이 안 열리면 <b>주소 복사</b>를 눌러 쓰시는 메일에서 {SUPPORT_EMAIL} 로 보내 주세요.</p>}
    </form>
  );
}
