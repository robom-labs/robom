"use client";
// ② 프로필(보드 PcWelcome 2): 닉네임("중복 확인" 버튼 → nickname_check, §15-24) · 내 동네(시·도 → 시군구, regions.ts) · 출생연도(나만 봄).
// 닉네임은 확인해서 "쓸 수 있는 닉네임"이어야 "다음"이 열린다. 저장 때 서버가 다시 확인하고, 그사이 남이 가져갔으면 "방금 다른 분이…".
// 만 14세 확인(§32): 경계 해에 태어났으면 "생일이 지났나요?"를 한 번 더 묻고, 아니면 가입을 멈춘다.
import { useCallback, useMemo, useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { NicknameField, useNicknameCheck } from "@/components/auth/NicknameField";
import { Button } from "@/components/ui";
import { REGIONS, SIDO, findRegion, regionsOf, type SidoName } from "@/data/regions";
import { ageCheck, completeSignup, requestDeletion } from "@/lib/auth";
import { nicknameCheck } from "@/lib/live/api";
import { cleanNickname, nicknameRuleProblem, previewNicknameVerdict, type NicknameVerdict } from "@/lib/live/nickname";
import { signOut } from "@/lib/auth/session";
import { setRegion, useRegion } from "@/lib/region-store";
import { useWelcome } from "./context";

const NICK_RULE = "2~10자 · 한글, 영문, 숫자";

function suggestions(seed: string, city: string) {
  const base = city.replace(/(특별자치)?[시군구]$|읍$/, "") || "동네";
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const words = ["새벽", "주말", "한강", "느긋", "꾸준", "저녁", "첫걸음", "바람"];
  return [`${base}러너${(hash % 90) + 10}`, `${words[hash % words.length]}러너`, `${words[(hash >> 3) % words.length]}${base}`].filter((value, index, list) => !nicknameRuleProblem(value) && list.indexOf(value) === index);
}

export function ProfileStep() {
  const { backend, user, draft, setDraft, reload, goNext, go, markSaved } = useWelcome();
  const siteRegion = useRegion();
  const thisYear = new Date().getFullYear();
  // 서버 값 없는 빌드(미리 보기)는 작은 목록으로 흉내(피리 · 시험러너비 = 이미 쓰는 닉네임).
  const checker = useCallback((value: string): Promise<NicknameVerdict> => (backend ? nicknameCheck(backend, value) : Promise.resolve(previewNicknameVerdict(value))), [backend]);
  const nickField = useNicknameCheck(checker, draft.nickname ?? "");
  const nickname = nickField.value;
  const nick = nickField.status;
  const [regionKey, setRegionKey] = useState(draft.regionKey ?? siteRegion.key);
  const region = findRegion(regionKey) ?? siteRegion;
  const [sido, setSido] = useState<SidoName>(region.sido);
  const [birthYear, setBirthYear] = useState<number | "">("");
  const [birthdayPassed, setBirthdayPassed] = useState<boolean | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "error" | "birth-locked" | "leaving">("idle");
  const tips = useMemo(() => suggestions(user?.id ?? "robom", region.city), [user?.id, region.city]);
  const age = birthYear === "" ? null : ageCheck(birthYear, thisYear, birthdayPassed);
  const years = useMemo(() => Array.from({ length: thisYear - 7 - 1930 + 1 }, (_, index) => thisYear - 7 - index), [thisYear]);

  const ready = nick === "ok" && age === "ok" && Boolean(findRegion(regionKey));

  function pickRegion(key: string) {
    setRegionKey(key);
    setDraft((prev) => ({ ...prev, regionKey: key }));
  }

  async function submit() {
    if (!backend || !ready || birthYear === "") return;
    setStatus("saving");
    const result = await completeSignup(backend, { nickname: cleanNickname(nickname), birthYear, birthdayPassed, regionCode: regionKey });
    if (result.ok) {
      setRegion(regionKey);
      setDraft((prev) => ({ ...prev, nickname: cleanNickname(nickname), regionKey }));
      markSaved();
      await reload();
      goNext("profile");
      return;
    }
    // 확인과 저장 사이에 남이 먼저 가져감 / 저장 때 서버 규칙에 걸림 → 닉네임 칸 결과 한 줄로
    if (result.reason === "taken") { nickField.mark("race"); setStatus("idle"); return; }
    if (result.reason === "banned" || result.reason === "invalid") { nickField.mark(result.reason); setStatus("idle"); return; }
    if (result.reason === "too-young") { setBirthdayPassed(false); setStatus("idle"); return; }
    if (result.reason === "birth-locked") { setStatus("birth-locked"); return; }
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
        <h1 id="wc-h">만 14세부터 가입</h1>
        <p className="wc-why">가입 없이 대회 · 장소 보기 · 로그인 정보 저장 안 함</p>
        <div className="wc-actions">
          <Button variant="primary" size="lg" disabled={status === "leaving"} onClick={() => void leave()}>{status === "leaving" ? "나가는 중" : "나가기"}</Button>
          <button type="button" className="wc-link" onClick={() => { setBirthYear(""); setBirthdayPassed(null); }}>출생연도 다시 선택</button>
        </div>
      </section>
    );
  }

  return (
    <section className="wc-step" aria-labelledby="wc-h">
      <h1 id="wc-h">프로필 만들기</h1>
      <p className="wc-why">닉네임 → 모임·톡방 · 동네 → 날씨·가까운 대회</p>

      <div className="wc-field">
        <div className="wc-field-head"><label htmlFor="wc-nick">닉네임</label><small>{NICK_RULE}</small></div>
        <NicknameField id="wc-nick" value={nickname} status={nick} onChange={nickField.setValue} onCheck={() => void nickField.check()} />
        {(nick === "taken" || nick === "race") && (
          <div className="wc-tips"><small>이건 어때요</small>{tips.map((tip) => <button key={tip} type="button" className="wc-chip" onClick={() => void nickField.check(tip)}>{tip}</button>)}</div>
        )}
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
        <div className="wc-field-head"><label htmlFor="wc-year">출생연도</label><small>나만 보기</small></div>
        <select id="wc-year" className="wc-select" value={birthYear} onChange={(event) => { setBirthYear(event.target.value ? Number(event.target.value) : ""); setBirthdayPassed(null); }}>
          <option value="">선택</option>
          {years.map((year) => <option key={year} value={year}>{year}년</option>)}
        </select>
        {status === "birth-locked" && <p className="wc-err" role="alert">출생연도 변경 불가 · 고객센터 문의</p>}
        {age === "ask-birthday" && (
          <div className="wc-bday" role="group" aria-labelledby="wc-bday-q">
            <p id="wc-bday-q">올해 생일 지났나요?</p>
            <div>
              <button type="button" className="wc-chip" aria-pressed={birthdayPassed === true} onClick={() => setBirthdayPassed(true)}>예</button>
              <button type="button" className="wc-chip" aria-pressed={birthdayPassed === false} onClick={() => setBirthdayPassed(false)}>아니요</button>
            </div>
          </div>
        )}
      </div>

      {status === "error" && <p className="wc-err" role="alert">저장 실패 · 다시 시도</p>}
      <div className="wc-actions">
        <Button variant="primary" size="lg" disabled={!ready || status === "saving"} aria-describedby={nick !== "ok" ? "wc-nick-need" : undefined} onClick={() => void submit()}>
          {status === "saving" ? <><span className="au-spin" aria-hidden="true" />저장 중</> : <>다음<IconArrowRight size={18} /></>}
        </Button>
        {nick !== "ok" && <span className="wc-need" id="wc-nick-need">중복 확인을 눌러 주세요</span>}
      </div>
      <p className="wc-fine">시·군·구 {REGIONS.length}곳 · 설정에서 변경</p>
    </section>
  );
}
