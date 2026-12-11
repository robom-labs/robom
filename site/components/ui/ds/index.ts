// 대개편 공용 부품(디자인 규칙 OVERHAUL_PLAN ④). 새 화면은 여기서만 꺼내 쓴다:
//   import { Button, Card, Sheet, WorkoutBadge } from "@/components/ui/ds";
// 옛 부품(@/components/ui 의 Button·Card·Chip·Modal·EmptyState·Toast)은 화면 묶음이 갈아 끼우는 동안만 남겨 둔다.
// 쓰는 법: robom-site-work/overhaul-2026-12-10/work/0a/USAGE.md
export { Button, dsButtonClass, type ButtonVariant, type ButtonSize } from "./Button";
export { IconButton } from "./IconButton";
export { Card } from "./Card";
export { Chip, ToggleChip, type DsChipTone } from "./Chip";
export { Tabs, TabPanel, LinkTabs, type TabItem } from "./Tabs";
export { Sheet } from "./Sheet";
export { Panes, useMedia, PANES_BP, type PaneSlot } from "./Panes";
export { useDockHeight, DOCK_VAR } from "./dock";
export { ListRow, ListGroup } from "./ListRow";
export { StatNumber } from "./StatNumber";
export { Skeleton, SkeletonBox } from "./Skeleton";
export { EmptyState } from "./EmptyState";
export { ErrorState } from "./ErrorState";
export { OfflineBar } from "./OfflineBar";
export { showToast, ToastHost, type ToastTone } from "./Toast";
export { Term, TERM_TOPIC, termHref, type TermEntry, type TermTopic } from "./Term";
export { WorkoutBadge } from "./WorkoutBadge";
export { WeekStrip, type WeekDay, type DayStatus } from "./WeekStrip";
export { Celebrate, claimBigCelebration, CELEBRATE_STORAGE_KEY } from "./Celebrate";
export { useReducedMotion, shouldReduceMotion, isLowEndDevice, readMotionPref, setMotionPref, MOTION_STORAGE_KEY, type MotionPref } from "./motion";
export { WORKOUTS, WORKOUT_ORDER, isWorkoutKind, type WorkoutKind, type WorkoutMeta } from "./workout";
