"use client";
// 앱 틀 안의 로그인 자리 두 곳: 왼쪽 메뉴 아래 "나" 칸, 회원 화면 위 미리 보기 띠.
// 로그인하면 닉네임이 보이고 미리 보기 띠가 사라진다. 서버 렌더는 손님 모습(빌드 값에 맞춘 문구).
import { NavIcon } from "@/components/nav-icons";
import { AppLink } from "@/components/shell/OverlayButton";
import { A } from "@/components/ui";
import { PROVIDER_NAMES } from "@/lib/auth/providers";
import { useAuthAvailable } from "./hooks";
import { useMemberView } from "./member";

export function ShellAccount() {
  const view = useMemberView();
  const available = useAuthAvailable();
  if (view.status === "member") {
    const name = view.data.nickname ?? "러너";
    return (
      <A className="sh-who" href="/me/" data-member>
        <span className="sh-who-ava mb-ava" aria-hidden="true">{name.slice(0, 1)}</span>
        <span className="sh-who-t"><b>{name}</b><small>{view.data.regionLabel ?? "내 정보"}</small></span>
      </A>
    );
  }
  return (
    <A className="sh-who" href="/login/">
      <span className="sh-who-ava"><NavIcon name="me" size={22} /></span>
      <span className="sh-who-t"><b>로그인</b><small>{available ? PROVIDER_NAMES : "로그인 준비 중"}</small></span>
    </A>
  );
}

/** 미리 보기 띠: 손님에게만. 로그인이 열린 빌드면 "로그인하면 내 자료로 바뀌어요 [시작하기]"(R5 §4-7). */
export function PreviewBand() {
  const view = useMemberView();
  const available = useAuthAvailable();
  if (view.status === "member") return null;
  return (
    <div className="sh-preview" role="note" aria-label="미리 보기 안내">
      <span className="ui-chip">미리 보기</span>
      {available ? (
        <><span>로그인하면 내 자료로</span><A href="/login/">시작하기</A></>
      ) : (
        <><span>예시 러너의 화면 · 앱에서 달리면 내 기록으로</span><AppLink>앱 받기</AppLink></>
      )}
    </div>
  );
}

/** 공개 윗줄의 "로그인" 링크: 로그인한 사람에게는 "내 오늘". */
export function PublicAccountLink({ current }: { current?: boolean }) {
  const view = useMemberView();
  if (view.status === "member") return <A className="pub-login" href="/today/">내 오늘</A>;
  return <A className="pub-login" href="/login/" aria-current={current ? "page" : undefined}>로그인</A>;
}
