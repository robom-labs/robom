"use client";
// 설정 › 계정 › 닉네임 바꾸기(MASTER_PLAN §15-24, 보드 PcSettings 계정). 가입과 같은 "중복 확인" 버튼·같은 규칙.
// 바꾸기는 30일에 1번, 예전 닉네임은 30일 동안 다른 분이 못 씀(서버 change_nickname · get_nickname_status).
// 회원 = 서버, 손님(미리 보기) = 예시 러너 피리 + 작은 목록 흉내(저장 안 함).
// "바꾸기"는 쓸 수 있는 닉네임을 확인했을 때만 코랄(바꾼 것이 없으면 설정 화면 코랄 0개, §3-2).
import { useCallback, useEffect, useState } from "react";
import { NicknameField, useNicknameCheck } from "@/components/auth/NicknameField";
import { toast } from "@/components/ui";
import { getAuthBackend, type AuthBackend } from "@/lib/auth";
import { changeNickname, getNicknameStatus, nicknameCheck } from "@/lib/live/api";
import { NICKNAME_CHANGE_DAYS, cleanNickname, nicknameDateText, previewNicknameVerdict, type NicknameVerdict } from "@/lib/live/nickname";

const DAY = 86_400_000;

/** 부모가 key={닉네임} 으로 부름 → 회원 자료가 늦게 와도 칸·상태가 내 닉네임으로 새로 시작. */
export function NicknameChange({ current, member }: { current: string; member: boolean }) {
  const [backend, setBackend] = useState<AuthBackend | null>(null);
  const [saved, setSaved] = useState(current);
  const [nextAt, setNextAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!member) return;
    let live = true;
    void getAuthBackend().then(async (found) => {
      if (!live || !found) return;
      setBackend(found);
      const state = await getNicknameStatus(found);
      if (live && state.ok) setNextAt(state.data.canChange ? null : state.data.nextChangeAt);
    });
    return () => { live = false; };
  }, [member]);

  const checker = useCallback(async (value: string): Promise<NicknameVerdict> => {
    if (!member) return previewNicknameVerdict(value, saved);
    const found = backend ?? (await getAuthBackend());
    return found ? nicknameCheck(found, value) : "error";
  }, [backend, member, saved]);
  const field = useNicknameCheck(checker, current);
  const locked = Boolean(nextAt);   // 서버가 "아직 못 바꿈"일 때만 날짜가 들어옴
  const same = cleanNickname(field.value) === cleanNickname(saved);
  const canSave = !locked && !same && field.status === "ok" && !saving && (!member || Boolean(backend));

  async function save() {
    if (!canSave) return;
    const value = cleanNickname(field.value);
    if (!member) {
      // 미리 보기: 저장하지 않고 바뀐 모습만(30일 잠김 줄까지)
      setSaved(value);
      setNextAt(new Date(Date.now() + NICKNAME_CHANGE_DAYS * DAY).toISOString());
      toast("미리 보기 · 실제 저장 안 함");
      return;
    }
    setSaving(true);
    const result = await changeNickname(backend!, value);
    setSaving(false);
    if (result.ok) {
      setSaved(result.data.nickname);
      field.setValue(result.data.nickname);
      if (result.data.counted) setNextAt(result.data.nextChangeAt ?? new Date(Date.now() + NICKNAME_CHANGE_DAYS * DAY).toISOString());
      toast("닉네임 바꿈");
      return;
    }
    const code = result.error.code;
    if (code === "NICKNAME_TAKEN") field.mark("race");
    else if (code === "NICKNAME_BANNED") field.mark("banned");
    else if (code === "NICKNAME_INVALID") field.mark("invalid");
    else if (code === "NICKNAME_CHANGE_TOO_SOON") {
      const hint = result.error.hint;
      setNextAt(hint && /^\d{4}-\d{2}-\d{2}$/.test(hint) ? `${hint}T00:00:00+09:00` : new Date(Date.now() + DAY).toISOString());
    } else toast(result.error.text);
  }

  const rule = locked
    ? `다음 변경은 ${nicknameDateText(nextAt!)}부터 · 예전 닉네임은 그때까지 다른 분이 못 써요`
    : `${NICKNAME_CHANGE_DAYS}일에 한 번 바꿀 수 있어요 · 예전 닉네임은 ${NICKNAME_CHANGE_DAYS}일 동안 다른 분이 못 써요`;

  return (
    <li className="st-row st-row--col st-nick">
      <div className="st-row-t"><b><label htmlFor="st-nick">닉네임</label></b><small>2~10자 · 한글, 영문, 숫자</small></div>
      <NicknameField
        id="st-nick" value={field.value} status={field.status} locked={locked} describedBy="st-nick-rule"
        note={same ? (locked ? "지금 쓰는 닉네임 · 아직 못 바꿔요" : "지금 쓰는 닉네임") : undefined}
        onChange={field.setValue} onCheck={() => void field.check()}
      />
      <div className="st-nick-foot">
        <p className="st-nick-rule" id="st-nick-rule" data-lock={locked ? "true" : undefined}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
          <span>{rule}</span>
        </p>
        <button type="button" className={`ui-btn ${canSave ? "ui-btn--primary" : "ui-btn--secondary"} ui-btn--sm`} disabled={!canSave} onClick={() => void save()}>{saving ? "바꾸는 중" : "바꾸기"}</button>
      </div>
    </li>
  );
}
