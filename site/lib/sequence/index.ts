// 차례대로 진행(⑱-16): 블록 줄 → 차례 · 상태 기계 · 멈춤 저장 · 끝 요약. 웹 · 앱이 같이 써요.
export { blockPhases, buildBlocks, movePhases, type BuildOptions, type MoveInfo, type SeqBlock, type SeqPhase } from "./build";
export { AUTO_GAP_SEC, minLeft, MORE_REST_SEC, newSequence, PREV_RESTART_SEC, run, step, view, type BlockRun, type Gap, type SeqCue, type SeqEvent, type SeqState, type SeqStatus, type SeqView, type StepResult } from "./machine";
export { clearSeq, continueToday, needsDayChoice, parseSeq, readSeq, resumeCard, saveSeq, SEQ_EVENT, SEQ_STORAGE_KEY, shouldAutoResume, stopHere, subscribeSeq } from "./saved";
export { finishedToday, keepMinutes, lineKey, sameLine, todayLineDate } from "./today-line";
export { recordWorkout, summarize, type BlockSummary, type WorkoutSummary } from "./summary";
