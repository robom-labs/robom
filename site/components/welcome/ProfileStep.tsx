"use client";
// ② 프로필(보드 PcWelcome 2): 닉네임("중복 확인" 버튼 → nickname_check, §15-24) · 내 동네("내 위치 확인하기" 또는 시·도 → 시군구, regions.ts) · 출생연도(기본 1990, §57).
// 닉네임은 확인해서 "쓸 수 있는 닉네임"이어야 "다음"이 열린다. 저장 때 서버가 다시 확인하고, 그사이 남이 가져갔으면 "방금 다른 분이…".
// 만 14세 확인(§32): 경계 해에 태어났으면 "생일이 지났나요?"를 한 번 더 묻고, 아니면 가입을 멈춘다.
// 대개편 10: "다음"이 꺼져 있으면 왜 꺼졌는지 한 줄(닉네임 확인 · 출생연도 · 생일). 위치 안내는 실제 동작 그대로(누를 때만 · 좌표는 이 기기에서만 · 서버엔 시·군·구만).
import { useCallback, useEffect, useMemo, useState } from "react";
import { IconArrowRight, IconChevronDown, IconPin } from "@/components/icons";
import { NicknameField, useNicknameCheck } from "@/components/auth/NicknameField";
import { Button } from "@/components/ui/ds";
import { SIDO, findRegion, regionsOf, type SidoName } from "@/data/regions";
import { ageCheck, completeSignup, requestDeletion } from "@/lib/auth";
import { nicknameCheck } from "@/lib/live/api";
import { cleanNickname, nicknameRuleProblem, previewNicknameVerdict, type NicknameVerdict } from "@/lib/live/nickname";
import { signOut } from "@/lib/auth/session";
import { locateRegionOnce, setRegion, useRegion } from "@/lib/region-store";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { useWelcome } from "./context";

const NICK_RULE = "2~10자 · 한글, 영문, 숫자";
/** 출생연도 처음 값(§57 피리님: 1990, 고칠 수 있게). 14세 확인 규칙은 그대로 적용된다. */
const DEFAULT_BIRTH_YEAR = 1990;
const LOC_SAY = { denied: "브라우저에서 위치 허락이 꺼져 있어요 · 아래에서 골라 주세요", far: "위치는 국내에서만 찾을 수 있어요 · 아래에서 골라 주세요", error: "위치를 못 찾았어요 · 아래에서 골라 주세요", unsupported: "이 브라우저는 위치를 못 써요 · 아래에서 골라 주세요", off: "아래에서 골라 주세요" } as const;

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
  const [birthYear, setBirthYear] = useState<number | "">(DEFAULT_BIRTH_YEAR);
  const [locating, setLocating] = useState<"idle" | "asking" | "found" | keyof typeof LOC_SAY>("idle");
  const [birthdayPassed, setBirthdayPassed] = useState<boolean | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "error" | "birth-locked" | "leaving">("idle");
  const tips = useMemo(() => suggestions(user?.id ?? "robom", region.city), [user?.id, region.city]);
  const age = birthYear === "" ? null : ageCheck(birthYear, thisYear, birthdayPassed);
  const years = useMemo(() => Array.from({ length: thisYear - 7 - 1930 + 1 }, (_, index) => thisYear - 7 - index), [thisYear]);

  const ready = nick === "ok" && age === "ok" && Boolean(findRegion(regionKey));
  // "다음"이 꺼진 이유(빠진 것만, 위에서부터).
  const need = nick !== "ok" ? "닉네임 중복 확인을 눌러 주세요" : birthYear === "" ? "출생연도를 골라 주세요" : age === "ask-birthday" && birthdayPassed === null ? "올해 생일이 지났는지 골라 주세요" : !findRegion(regionKey) ? "동네를 골라 주세요" : null;
  // 확인한 닉네임은 오른쪽 미리 보기 카드에 바로 보이게 초안에 둔다(다음 단계 전까지 "?" 로 두지 않음).
  const okNickname = nick === "ok" ? cleanNickname(nickname) : null;
  useEffect(() => {
    if (okNickname && draft.nickname !== okNickname) setDraft((prev) => ({ ...prev, nickname: okNickname }));
  }, [okNickname, draft.nickname, setDraft]);

  function pickRegion(key: string) {
    setRegionKey(key);
    setDraft((prev) => ({ ...prev, regionKey: key }));
  }

  // 내 위치 확인하기(§57): 지금 위치가 든 시·군·구로 동네를 채운다. 좌표는 이 브라우저 안에서만 쓰고 보내거나 저장하지 않는다.
  async function locate() {
    setLocating("asking");
    const result = await locateRegionOnce();
    if (!result.ok) { setLocating(result.reason); return; }
    setSido(result.region.sido);
    pickRegion(result.region.key);
    setLocating("found");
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
        <p className="wc-why">가입 없이도 대회 · 러닝 코스는 볼 수 있어요 · 받은 로그인 정보는 지워요</p>
        <div className="wc-actions">
          <Button variant="primary" size="lg" className="wc-next" busy={status === "leaving"} onClick={() => void leave()}>{status === "leaving" ? "나가는 중" : "나가기"}</Button>
          <button type="button" className="wc-link" onClick={() => { setBirthYear(""); setBirthdayPassed(null); }}>출생연도 다시 선택</button>
        </div>
      </section>
    );
  }

  return (
    <section className="wc-step" aria-labelledby="wc-h">
      <h1 id="wc-h">프로필 만들기</h1>
      <p className="wc-why">닉네임은 모임·톡방에, 동네는 날씨·가까운 대회에 써요</p>

      <div className="wc-field">
        <div className="wc-field-head"><label htmlFor="wc-nick">닉네임</label><small>{NICK_RULE}</small></div>
        <NicknameField id="wc-nick" value={nickname} status={nick} onChange={nickField.setValue} onCheck={() => void nickField.check()} />
        {(nick === "taken" || nick === "race") && (
          <div className="wc-tips"><small>이건 어때요</small>{tips.map((tip) => <button key={tip} type="button" className="wc-chip" onClick={() => void nickField.check(tip)}>{tip}</button>)}</div>
        )}
      </div>

      <fieldset className="wc-field">
        <div className="wc-field-head"><legend>내 동네</legend><small>{region.label}</small></div>
        {WEB_LOCATE_ENABLED && (
          <div className="wc-loc-find">
            <Button variant="secondary" size="md" className="wc-loc-btn" busy={locating === "asking"} onClick={() => void locate()} icon={<IconPin size={16} />}>
              {locating === "asking" ? "위치 찾는 중" : "내 위치 확인하기"}
            </Button>
            <p className="wc-loc-say" role="status">
              {locating === "found" ? <>지금 위치 · <b>{region.label}</b></> : locating !== "idle" && locating !== "asking" ? LOC_SAY[locating] : <>위치는 이 버튼을 누를 때만 써요 · 좌표는 이 기기에서만 쓰고, 서버엔 시·군·구만 가요 · <a href="/terms/location/">위치 약관</a></>}
            </p>
          </div>
        )}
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
        <div className="wc-field-head"><label htmlFor="wc-year">출생연도</label></div>
        <span className="wc-select-wrap">
          <select id="wc-year" className="wc-select" value={birthYear} onChange={(event) => { setBirthYear(event.target.value ? Number(event.target.value) : ""); setBirthdayPassed(null); }}>
            <option value="">선택</option>
            {years.map((year) => <option key={year} value={year}>{year}년</option>)}
          </select>
          <IconChevronDown size={18} />
        </span>
        {status === "birth-locked" && <p className="wc-err" role="alert">출생연도는 바꿀 수 없어요 · 고객센터에 물어봐 주세요</p>}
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

      {status === "error" && <p className="wc-err" role="alert">저장하지 못했어요 · 다시 눌러 주세요</p>}
      <div className="wc-actions">
        <Button variant="primary" size="lg" className="wc-next" disabled={!ready} busy={status === "saving"} aria-describedby={need ? "wc-need" : undefined} onClick={() => void submit()} iconEnd={status === "saving" ? undefined : <IconArrowRight size={18} />}>
          {status === "saving" ? "저장 중" : "다음"}
        </Button>
        {need && <p className="wc-need" id="wc-need" aria-live="polite">{need}</p>}
      </div>
    </section>
  );
}
