"use client";
// 웹에서는 못 하는 일(워치 연결·알림·계정 바꾸기)을 휴대폰 로봄 앱으로 넘기는 QR 창. 창 안의 주 버튼은 하나(Google Play).
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import { Modal } from "@/components/ui";
import { IconExternal } from "@/components/icons";
import { INSTALL_QR_SRC, INSTALL_URL, PLAY_URL } from "@/lib/site";

export type QrTarget = { title: string; where: string } | null;

export function AppQrModal({ target, onClose }: { target: QrTarget; onClose: () => void }) {
  return (
    <Modal open={Boolean(target)} onClose={onClose} title={target?.title ?? "앱에서 하기"} labelledBy="st-qr-title">
      <div className="st-qr">
        <div className="ui-qr st-qr-img"><img src={INSTALL_QR_SRC} alt={`${INSTALL_URL} QR 코드`} width={168} height={168} /></div>
        <ol className="st-qr-steps">
          <li><b>1</b>휴대폰 카메라로 QR 찍기</li>
          <li><b>2</b>로봄 앱 열기</li>
          <li><b>3</b>{target?.where ?? "설정"}</li>
        </ol>
        <p className="st-qr-url">{INSTALL_URL.replace("https://", "")}</p>
        <a className="ui-btn ui-btn--primary ui-btn--block" href={PLAY_URL} target="_blank" rel="noopener noreferrer">Google Play에서 받기<IconExternal size={16} /></a>
      </div>
    </Modal>
  );
}
