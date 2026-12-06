"use client";
// 문의하기: 종류와 내용을 고르면 내 메일 앱이 그 내용으로 열린다. 이 화면은 서버로 아무것도 보내지 않는다.
import { useState } from "react";
import { IconExternal, IconMail } from "@/components/icons";
import { Button, toast } from "@/components/ui";
import { SUPPORT_EMAIL, mailto } from "@/lib/site";

// 메일 주소 줄(mailto)은 길이에 한계가 있어 짧게 받는다. 긴 이야기는 열린 메일에서 이어 쓴다.
const MAX = 400;
const KINDS = ["앱·로그인", "대회·장소 정보", "프리미엄·결제", "환불", "계정·개인정보", "그 밖의 문의"];

export function AskForm() {
  const [kind, setKind] = useState(KINDS[0]);
  const [body, setBody] = useState("");
  const href = `${mailto(`[로봄 문의] ${kind}`)}${body.trim() ? `&body=${encodeURIComponent(body.trim())}` : ""}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      toast("주소를 복사했어요");
    } catch {
      toast(`복사하지 못했어요 · ${SUPPORT_EMAIL}`);
    }
  };

  return (
    <form className="hp-form" onSubmit={(event) => { event.preventDefault(); window.location.href = href; }}>
      <label className="ui-field">
        <span className="ui-label">종류</span>
        <select className="ui-select" value={kind} onChange={(event) => setKind(event.target.value)}>
          {KINDS.map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label className="ui-field">
        <span className="ui-label hp-form-label">내용<span>{body.length} / {MAX}</span></span>
        <textarea className="ui-textarea" value={body} maxLength={MAX} placeholder="어떤 화면에서 무슨 일이 있었는지 적어 주세요" onChange={(event) => setBody(event.target.value)} />
      </label>
      <p className="hp-form-note">비밀번호나 인증번호는 적지 마세요</p>
      <div className="hp-form-actions">
        <Button variant="dark" href={href} external={false}><IconMail size={18} />메일 앱 열기<IconExternal size={15} /></Button>
        <Button onClick={copy}>주소 복사</Button>
        <span className="ui-meta">메일 앱이 열려요 · {SUPPORT_EMAIL}</span>
      </div>
    </form>
  );
}
