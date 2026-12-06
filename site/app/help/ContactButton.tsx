"use client";
// 머리줄의 코랄 "문의하기". 웹에는 가입이 없어 문의는 메일로 받는다(LAYOUT_MAP 14 상태: 로그인 안 함 → 메일 주소 + 복사 버튼).
import { useState } from "react";
import { IconCheck, IconClock, IconMail } from "@/components/icons";
import { Button, Modal, buttonClass, toast } from "@/components/ui";
import { SUPPORT_EMAIL, mailto } from "@/lib/site";

export async function copyAddress() {
  try {
    await navigator.clipboard.writeText(SUPPORT_EMAIL);
    toast("주소를 복사했어요");
    return true;
  } catch {
    toast(`복사하지 못했어요 · ${SUPPORT_EMAIL}`);
    return false;
  }
}

export function ContactButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => { setCopied(false); setOpen(true); }}><IconMail size={18} />문의하기</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="문의하기" labelledBy="hp-contact-title">
        <div className="hp-contact">
          <p className="hp-contact-lead">메일로 보내 주세요</p>
          <div className="hp-addr">
            <b>{SUPPORT_EMAIL}</b>
            <Button size="sm" onClick={async () => setCopied(await copyAddress())}>{copied ? <><IconCheck size={16} />복사했어요</> : "주소 복사"}</Button>
          </div>
          <ul className="hp-contact-points">
            <li><IconClock size={16} />평일 2일 안에 답해요</li>
            <li><IconCheck size={16} />어떤 화면에서 무슨 일이 있었는지 적어 주세요</li>
            <li><IconCheck size={16} />비밀번호나 인증번호는 적지 마세요</li>
          </ul>
          <div className="hp-contact-actions">
            <Button variant="dark" href={mailto("[로봄 문의]")} external={false}><IconMail size={18} />메일 앱 열기</Button>
            <a className={buttonClass({ variant: "secondary" })} href="#ask" onClick={() => setOpen(false)}>종류 골라 쓰기</a>
          </div>
        </div>
      </Modal>
    </>
  );
}
