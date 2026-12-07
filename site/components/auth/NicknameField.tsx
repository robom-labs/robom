"use client";
// 닉네임 칸 + "중복 확인" 버튼 + 결과 한 줄(MASTER_PLAN §15-24, 보드 PcWelcome 2 · ProfileSetup · PcSettings 계정).
// 가입 ②와 설정 › 닉네임이 같이 쓴다. 확인은 버튼(또는 Enter)으로만 — 글자를 바꾸면 결과가 지워지고 "중복 확인을 눌러 주세요".
// 결과 한 줄은 aria-live 로 읽힌다. 겹침은 서버(nickname_check)가 알고, 저장 때 서버가 다시 확인한다.
import { useCallback, useRef, useState } from "react";
import { IconCheck } from "@/components/icons";
import { NICKNAME_MAX, NICKNAME_TEXT, cleanNickname, nicknameTone, type NicknameStatus, type NicknameVerdict } from "@/lib/live/nickname";

/** 칸 값과 확인 결과. 결과는 확인한 그 글자(앞뒤 빈칸 없앰 + NFC)에만 붙어서, 글자를 바꾸면 저절로 "확인 전"이 된다. */
export function useNicknameCheck(checker: (value: string) => Promise<NicknameVerdict>, initial = "") {
  const [value, setValue] = useState(initial);
  const [result, setResult] = useState<{ key: string; status: NicknameStatus } | null>(null);
  const seq = useRef(0);
  const key = cleanNickname(value);
  const status: NicknameStatus = !key ? "idle" : result?.key === key ? result.status : "idle";

  const check = useCallback(async (next?: string) => {
    const target = next ?? value;
    const targetKey = cleanNickname(target);
    if (next !== undefined) setValue(next);
    if (!targetKey) return;
    const mine = ++seq.current;
    setResult({ key: targetKey, status: "checking" });
    let verdict: NicknameVerdict;
    try { verdict = await checker(target); } catch { verdict = "error"; }
    if (mine === seq.current) setResult({ key: targetKey, status: verdict });
  }, [checker, value]);

  /** 저장 때 서버가 돌려준 결과(먼저 가져감 = race · 금지어 · 규칙)를 지금 글자에 붙인다. */
  const mark = useCallback((next: NicknameStatus) => setResult({ key: cleanNickname(value), status: next }), [value]);

  return { value, setValue, status, check, mark };
}

type Props = {
  id: string;
  value: string;
  status: NicknameStatus;
  onChange: (value: string) => void;
  onCheck: () => void;
  /** 결과 한 줄 대신 보일 말(설정: "지금 쓰는 닉네임"). */
  note?: string;
  /** 칸을 잠금(설정 30일 안). */
  locked?: boolean;
  autoComplete?: string;
  describedBy?: string;
};

export function NicknameField({ id, value, status, onChange, onCheck, note, locked = false, autoComplete = "nickname", describedBy }: Props) {
  const msgId = `${id}-msg`;
  const text = note ?? NICKNAME_TEXT[status];
  const tone = note ? "plain" : nicknameTone(status);
  const canCheck = !locked && Boolean(cleanNickname(value)) && status !== "checking" && status !== "ok" && !note;
  return (
    <div className="nk-field">
      <div className="nk-row">
        <div className="nk-input" data-s={note ? "same" : status}>
          <input
            id={id} value={value} maxLength={NICKNAME_MAX} autoComplete={autoComplete} spellCheck={false} readOnly={locked}
            aria-describedby={[msgId, describedBy].filter(Boolean).join(" ")}
            aria-invalid={tone === "bad" ? true : undefined}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (canCheck) onCheck();
            }}
          />
          {status === "ok" && !note && <span className="nk-ok" aria-hidden="true"><IconCheck size={14} strokeWidth={3} /></span>}
          {status === "checking" && <span className="au-spin" aria-hidden="true" />}
        </div>
        <button type="button" className="nk-check" data-done={status === "ok" && !note ? "true" : undefined} disabled={!canCheck} aria-controls={msgId} onClick={onCheck}>
          중복 확인
        </button>
      </div>
      <p className="nk-msg" id={msgId} data-tone={tone} data-s={note ? "same" : status} role="status" aria-live="polite">
        <span>{text}</span>
        <span className="num">{Array.from(value.trim()).length}/{NICKNAME_MAX}</span>
      </p>
    </div>
  );
}
