"use client";
// ② 프로필(보드 PcWelcome 2): 닉네임(겹침 확인 RPC) · 내 동네(시·도 → 시군구, regions.ts) · 출생연도(나만 봄).
// 만 14세 확인(§32): 경계 해에 태어났으면 "생일이 지났나요?"를 한 번 더 묻고, 아니면 가입을 멈춘다.
import { useEffect, useMemo, useRef, useState } from "react";
import { IconArrowRight, IconCheck } from "@/components/icons";
import { Button } from "@/components/ui";
import { REGIONS, SIDO, findRegion, regionsOf, type SidoName } from "@/data/regions";
import { ageCheck, checkNickname, completeSignup, requestDeletion } from "@/lib/auth";
import { signOut } from "@/lib/auth/session";
import { setRegion, useRegion } from "@/lib/region-store";
import { useWelcome } from "./context";

type NickState = "idle" | "checking" | "ok" | "taken" | "invalid" | "error";
const NICK_RULE = "2~16자 · 한글, 영어, 숫자, 띄어쓰기, _ . 만";

function suggestions(seed: string, city: string) {
  const base = city.replace(/(특별자치)?[시군구]$|읍$/, "") || "동네";
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const words = ["새벽", "주말", "한강", "느긋", "꾸준", "저녁", "첫걸음", "바람"];
  return [`${base}러너${(hash % 90) + 10}`, `${words[hash % words.length]}러너`, `${words[(hash >> 3) % words.length]}${base}`].filter((value, index, list) => value.length >= 2 && value.length <= 16 && list.indexOf(value) === index);
}

export function ProfileStep() {
  const { backend, user, draft, setDraft, reload, goNext, go, markSaved } = useWelcome();
  const siteRegion = useRegion();
  const thisYear = new Date().getFullYear();
  const [nickname, setNickname] = useState(draft.nickname ?? "");
  const [regionKey, setRegionKey] = useState(draft.regionKey ?? siteRegion.key);
  const region = findRegion(regionKey) ?? siteRegion;
  const [sido, setSido] = useState<SidoName>(region.sido);
  const [birthYear, setBirthYear] = useState<number | "">("");
  const [birthdayPassed, setBirthdayPassed] = useState<boolean | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "error" | "leaving">("idle");
  const timer = useRef<number | null>(null);
  const tips = useMemo(() => suggestions(user?.id ?? "robom", region.city), [user?.id, region.city]);
  const age = birthYear === "" ? null : ageCheck(birthYear, thisYear, birthdayPassed);
  const years = useMemo(() => Array.from({ length: thisYear - 7 - 1930 + 1 }, (_, index) => thisYear - 7 - index), [thisYear]);

  // 글자 규칙은 바로 보고, 겹침은 0.4초 쉬면 서버에 묻는다(답은 그 이름에만 붙인다).
  const [remote, setRemote] = useState<{ value: string; state: NickState } | null>(null);
  const typed = nickname.trim();
  const localNick: NickState | null = !typed ? "idle" : typed.length < 2 || typed.length > 16 || !/^[\p{L}\p{N}_. ]+$/u.test(typed) ? "invalid" : null;
  const nick: NickState = localNick ?? (remote?.value === typed ? remote.state : "checking");
  useEffect(() => {
    if (localNick || !backend) return;
    const value = typed;
    timer.current = window.setTimeout(async () => {
      const result = await checkNickname(backend, value);
      setRemote({ value, state: !result ? "error" : !result.valid ? "invalid" : result.available ? "ok" : "taken" });
    }, 400);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [typed, localNick, backend]);

  const ready = nick === "ok" && age === "ok" && Boolean(findRegion(regionKey));
  const nickMsg = { idle: NICK_RULE, checking: "확인하는 중", ok: "쓸 수 있어요", taken: "이미 쓰는 이름이에요", invalid: NICK_RULE, error: "확인하지 못했어요. 잠시 뒤 다시 해 주세요" }[nick];

  function pickRegion(key: string) {
    setRegionKey(key);
    setDraft((prev) => ({ ...prev, regionKey: key }));
  }

  async function submit() {
    if (!backend || !ready || birthYear === "") return;
    setStatus("saving");
    const result = await completeSignup(backend, { nickname: nickname.trim(), birthYear, birthdayPassed, regionCode: regionKey });
    if (result.ok) {
      setRegion(regionKey);
      setDraft((prev) => ({ ...prev, nickname: nickname.trim(), regionKey }));
      markSaved();
      await reload();
      goNext("profile");
      return;
    }
    if (result.reason === "taken") { setRemote({ value: nickname.trim(), state: "taken" }); setStatus("idle"); return; }
    if (result.reason === "too-young") { setBirthdayPassed(false); setStatus("idle"); return; }
    setStatus("error");
  }

  async function leave() {
    setStatus("leaving");
    // 만 14세 미만: 받은 로그인 정보는 남기지 않는다(빈 계정 지우기 요청 → 로그아웃).
    if (backend) await requestDeletion(backend);
    await signOut("local");
    go("/");
  }

  if (age === "too-young") {
    return (
      <section className="wc-step" aria-labelledby="wc-h">
        <h1 id="wc-h">만 14세부터 가입할 수 있어요</h1>
        <p className="wc-why">지금은 가입 없이 대회 달력과 달리기 장소를 볼 수 있어요. 받은 로그인 정보는 저장하지 않고 지워요.</p>
        <div className="wc-actions">
          <Button variant="primary" size="lg" disabled={status === "leaving"} onClick={() => void leave()}>{status === "leaving" ? "나가는 중" : "나가기"}</Button>
          <button type="button" className="wc-link" onClick={() => { setBirthYear(""); setBirthdayPassed(null); }}>출생연도 다시 고르기</button>
        </div>
      </section>
    );
  }

  return (
    <section className="wc-step" aria-labelledby="wc-h">
      <h1 id="wc-h">프로필을 만들어요</h1>
      <p className="wc-why">닉네임은 모임·톡방에서 보여요. 동네는 날씨와 가까운 대회를 고르는 데 써요.</p>

      <div className="wc-field">
        <div className="wc-field-head"><label htmlFor="wc-nick">닉네임</label><small>{NICK_RULE}</small></div>
        <div className="wc-input" data-s={nick}>
          <input id="wc-nick" value={nickname} maxLength={16} autoComplete="nickname" aria-describedby="wc-nick-msg" aria-invalid={nick === "taken" || nick === "invalid" ? true : undefined}
            onChange={(event) => setNickname(event.target.value)} />
          {nick === "ok" && <span className="wc-input-ok" aria-hidden="true"><IconCheck size={14} strokeWidth={3} /></span>}
          {nick === "checking" && <span className="au-spin" aria-hidden="true" />}
        </div>
        <p className="wc-field-msg" id="wc-nick-msg" data-s={nick} aria-live="polite"><span>{nickMsg}</span><span className="num">{nickname.trim().length}/16</span></p>
        <div className="wc-tips"><small>이건 어때요</small>{tips.map((tip) => <button key={tip} type="button" className="wc-chip" onClick={() => setNickname(tip)}>{tip}</button>)}</div>
      </div>

      <fieldset className="wc-field">
        <div className="wc-field-head"><legend>내 동네</legend><small>{region.label}</small></div>
        <div className="wc-region">
          <div className="wc-sido" role="group" aria-label="시·도">
            {SIDO.map((item) => <button key={item.name} type="button" className="wc-chip" aria-pressed={sido === item.name} onClick={() => setSido(item.name)}>{item.name}</button>)}
          </div>
          <p className="wc-region-cap"><span>{SIDO.find((item) => item.name === sido)?.fullName}</span><small>{regionsOf(sido).length}곳</small></p>
          <div className="wc-sgg" role="group" aria-label="시·군·구">
            {regionsOf(sido).map((item) => <button key={item.key} type="button" className="wc-chip wc-chip--sm" aria-pressed={regionKey === item.key} onClick={() => pickRegion(item.key)}>{item.city}</button>)}
          </div>
        </div>
      </fieldset>

      <div className="wc-field">
        <div className="wc-field-head"><label htmlFor="wc-year">출생연도</label><small>나만 볼 수 있어요</small></div>
        <select id="wc-year" className="wc-select" value={birthYear} onChange={(event) => { setBirthYear(event.target.value ? Number(event.target.value) : ""); setBirthdayPassed(null); }}>
          <option value="">고르기</option>
          {years.map((year) => <option key={year} value={year}>{year}년</option>)}
        </select>
        {age === "ask-birthday" && (
          <div className="wc-bday" role="group" aria-labelledby="wc-bday-q">
            <p id="wc-bday-q">올해 생일이 지났나요?</p>
            <div>
              <button type="button" className="wc-chip" aria-pressed={birthdayPassed === true} onClick={() => setBirthdayPassed(true)}>예</button>
              <button type="button" className="wc-chip" aria-pressed={birthdayPassed === false} onClick={() => setBirthdayPassed(false)}>아니요</button>
            </div>
          </div>
        )}
      </div>

      {status === "error" && <p className="wc-err" role="alert">저장하지 못했어요. 다시 눌러 주세요.</p>}
      <div className="wc-actions">
        <Button variant="primary" size="lg" disabled={!ready || status === "saving"} onClick={() => void submit()}>
          {status === "saving" ? <><span className="au-spin" aria-hidden="true" />저장 중</> : <>다음<IconArrowRight size={18} /></>}
        </Button>
      </div>
      <p className="wc-fine">{REGIONS.length}개 시·군·구에서 골라요. 동네는 나중에 설정에서 바꿀 수 있어요.</p>
    </section>
  );
}
