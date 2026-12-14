"use client";
// 훈련 › 러닝 · 걷기(⑱-1 판 Fit): 고르는 표(종류 × 오늘 쓸 시간)는 FitPicker 가 그리고, 이 탭은 그 위에
// 찾기(⌘K)의 옛 주소 /train/#<훈련법 id>(훈련법 40, data/train-library)로 들어오면 그 훈련법 자세히를 크게 여는 창만 더한다.
// 창의 [+ 오늘에 넣기]도 블록 줄에 진짜 저장(기기 먼저). 모두 브라우저 안에서만 움직인다.
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) 대회 속도 훈련 3개도 열린다(페이스 숫자 · 오늘에 넣기).
import { useEffect, useState } from "react";
import { toast } from "@/components/ui";
import { WORKOUT_LIBRARY, workoutById, type Workout } from "@/data/train-library";
import { readDays, writeDays } from "@/lib/blocks/store";
import { addWorkoutToDay } from "@/lib/fit";
import { workoutLocked } from "@/lib/unlock";
import { useToday } from "@/lib/use-today";
import { FitPicker } from "./fit/FitPicker";
import { useDays } from "./fit/hooks";
import { newMainId, stillIn } from "./phone/phone-list";
import { useTrainPhone } from "./phone/TrainPhone";
import { libraryWorkout } from "./fit/library-block";
import { setHash } from "./stores";
import { WorkoutDetail } from "./WorkoutDetail";

/** 넣은 때(누른 순간에만 부름). */
const clock = () => Date.now();
const ORDER = new Map(WORKOUT_LIBRARY.map((w, index) => [w.id, index]));
/** 자세히 보기 창은 화면 안에 하나뿐이라 id 로 찾는다(그리는 중에는 건드리지 않는다). */
const sheetEl = () => document.getElementById("tr-sheet") as HTMLDialogElement | null;

export function RunTab({ hash }: { hash: string }) {
  const today = useToday();
  const [minutesFor, setMinutesFor] = useState<Record<string, number>>({});
  const days = useDays();
  const phone = useTrainPhone();
  // 넣은 것(id): 폰 미리보기 · 플랜에서 빼면 다시 [+ 오늘에 넣기].
  const [added, setAdded] = useState<{ key: string; id: string | null } | null>(null);
  const shown = workoutById(hash);
  const minutesOf = (w: Workout) => minutesFor[w.id] ?? w.minutes;

  useEffect(() => {
    const dialog = sheetEl();
    if (!shown || !dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }, [shown]);

  const closeSheet = () => { sheetEl()?.close(); };
  const onSheetClose = () => {
    setHash("");
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  };
  const add = (w: Workout) => {
    const minutes = minutesOf(w);
    const before = readDays();
    const edit = addWorkoutToDay(before, { id: "", kind: "run", title: w.name, min: minutes, workout: libraryWorkout(w, minutes) }, today, clock());
    if (!edit.ok || !writeDays(edit.days)) { if (edit.ok) phone.failed(); toast(edit.ok ? "이 브라우저에 저장이 막혀 있어요" : "그날은 운동이 2개로 꽉 찼어요"); return; }
    setAdded({ key: `${w.id}:${minutes}`, id: newMainId(before, edit.days) });
    phone.landed(null, today);
    toast(`${w.name} · 오늘에 넣었어요`);
  };
  const similarOf = (w: Workout) => WORKOUT_LIBRARY.filter((other) => other.id !== w.id && other.purpose === w.purpose)
    .sort((a, b) => Math.abs(a.stars - w.stars) - Math.abs(b.stars - w.stars) || ORDER.get(a.id)! - ORDER.get(b.id)!)
    .slice(0, 3);

  return (
    <>
      <FitPicker />
      <dialog id="tr-sheet" className="tr-sheet" aria-labelledby="tr-detail-title" onClose={onSheetClose} onClick={(event) => { if (event.target === event.currentTarget) closeSheet(); }}>
        {shown && (
          <WorkoutDetail
            workout={shown}
            title={shown.name}
            minutes={minutesOf(shown)}
            setMinutes={(value) => setMinutesFor((now) => ({ ...now, [shown.id]: value }))}
            locked={workoutLocked(shown)}
            added={added?.key === `${shown.id}:${minutesOf(shown)}` && stillIn(days, added.id)}
            onAdd={() => add(shown)}
            similar={similarOf(shown)}
            onPick={setHash}
            headingId="tr-detail-title"
            onClose={closeSheet}
          />
        )}
      </dialog>
    </>
  );
}
