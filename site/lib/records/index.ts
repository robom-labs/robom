// 기록(MASTER_PLAN_V2 ⑥-5 · ⑨ 4): 10초 적기 · 파일 가져오기(GPX · TCX · FIT) · 달 보기 · 연속 주 · 개인 최고.
// 화면은 여기서만 꺼내 써요. 전부 브라우저 안 계산이고 파일은 어디에도 올리지 않아요.
export * from "./types";
export { parseGpx, parseTcx } from "./xml";
export { FitError, parseFit } from "./fit";
export { fileHash, haversine, IMPORT_ACCEPT, IMPORT_ERROR, IMPORT_MAX_BYTES, importBlob, importFile, koreaDate, logRunInput, sameRun, sniffKind, summarize } from "./summary";
export { activeStreak, recentWeeks, streak, type ActiveDay, type Streak, type WeekCell } from "./streak";
export { newBests, personalBests, timeAt, type Best, type BestKey, type BestRun, type Bests, type NewBest } from "./bests";
export { dayLevel, monthTotals, monthView, shiftMonth, type DayCell, type MonthTotals, type MonthView } from "./month";
export { addImported, addQuick, addRecord, kindOf, originOf, patchRun, type RecordKind, type RecordOrigin, LOG_EVENT, LOG_KEEP, LOG_STORAGE_KEY, markSynced, parseDuration, parseKm, parseLog, QUICK_ERROR, quickRun, readLog, removeRun, subscribeLog, type DeviceRun, type QuickRun } from "./quick";
export { addManual, formFromBlock, LAP_M, MANUAL_ERROR, MANUAL_SAVE_ERROR, manualEntry, recordFromEntry, recordKindOf, type ManualEntry, type ManualForm } from "./manual";
export { keepApart, MERGE_DISTANCE_GAP, MERGE_OVERLAP, MERGE_START_GAP_SEC, mergeLog, mergeTwo, overlapOf, sameActivity, chooseWatchDistance, type DistanceChoice, type LogCard } from "./merge";
export { answerMatch, doneBlocks, linkedBlocks, MATCH_TIME_GAP, matchCandidate, type MatchCandidate } from "./match";
