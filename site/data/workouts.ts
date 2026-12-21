// 기본 훈련법 라이브러리. 이름과 묶음은 앱과 같은 말을 쓴다(목적별 묶음, 단거리·장거리로 나누지 않는다).
export const WORKOUT_GROUPS = ["기초 체력", "스피드", "지구력·페이스", "놀이·변화"] as const;
export type WorkoutGroup = (typeof WORKOUT_GROUPS)[number];
export type Effort = "편하게" | "조금 힘들게" | "힘들게";

export type Workout = {
  id: string;
  name: string;
  group: WorkoutGroup;
  effort: Effort;
  /** 기본 길이(분). 시작 전에 늘 바꿀 수 있다. */
  minutes: number;
  gist: string;
};

export const WORKOUTS: readonly Workout[] = [
  { id: "easy-run", name: "이지런", group: "기초 체력", effort: "편하게", minutes: 40, gist: "말할 수 있는 속도로" },
  { id: "recovery-run", name: "회복주", group: "기초 체력", effort: "편하게", minutes: 30, gist: "힘든 날 다음에 아주 가볍게" },
  { id: "run-walk", name: "걷뛰기(런앤워크)", group: "기초 체력", effort: "편하게", minutes: 30, gist: "달리기와 걷기를 번갈아" },
  { id: "lsd", name: "느린 롱런", group: "기초 체력", effort: "편하게", minutes: 100, gist: "길고 천천히" },
  { id: "long-run", name: "롱런", group: "기초 체력", effort: "편하게", minutes: 90, gist: "한 주에서 가장 긴 달리기" },
  { id: "interval-vo2max", name: "인터벌(VO2max)", group: "스피드", effort: "힘들게", minutes: 45, gist: "빠르게 3~5분, 쉬고 다시" },
  { id: "repeat-400", name: "400m 반복", group: "스피드", effort: "힘들게", minutes: 40, gist: "트랙 한 바퀴를 빠르게 여러 번" },
  { id: "repeat-800", name: "800m 반복", group: "스피드", effort: "힘들게", minutes: 45, gist: "트랙 두 바퀴를 빠르게 여러 번" },
  { id: "repeat-1k", name: "1km 반복", group: "스피드", effort: "힘들게", minutes: 50, gist: "1km를 일정하게 여러 번" },
  { id: "yasso-800", name: "야소 800", group: "스피드", effort: "힘들게", minutes: 60, gist: "800m 10번으로 풀코스 가늠" },
  { id: "pyramid", name: "피라미드 인터벌", group: "스피드", effort: "힘들게", minutes: 50, gist: "거리를 늘렸다가 줄이며" },
  { id: "strides", name: "스트라이드", group: "스피드", effort: "조금 힘들게", minutes: 15, gist: "20초 가볍게 빠르게, 여러 번" },
  { id: "hill-sprints", name: "언덕 스프린트", group: "스피드", effort: "힘들게", minutes: 25, gist: "짧은 오르막을 전력으로" },
  { id: "tempo-run", name: "템포런", group: "지구력·페이스", effort: "조금 힘들게", minutes: 35, gist: "조금 숨찬 속도를 길게" },
  { id: "threshold-run", name: "역치런", group: "지구력·페이스", effort: "조금 힘들게", minutes: 40, gist: "한 시간 버틸 수 있는 속도로" },
  { id: "cruise-intervals", name: "크루즈 인터벌", group: "지구력·페이스", effort: "조금 힘들게", minutes: 45, gist: "역치 속도를 짧게 끊어서" },
  { id: "build-up", name: "빌드업", group: "지구력·페이스", effort: "조금 힘들게", minutes: 40, gist: "구간마다 조금씩 빠르게" },
  { id: "progression-run", name: "프로그레션런", group: "지구력·페이스", effort: "조금 힘들게", minutes: 50, gist: "뒤로 갈수록 빠르게" },
  { id: "race-pace-run", name: "레이스 페이스런", group: "지구력·페이스", effort: "조금 힘들게", minutes: 45, gist: "대회 속도 몸에 익히기" },
  { id: "marathon-pace-run", name: "마라톤 페이스런", group: "지구력·페이스", effort: "조금 힘들게", minutes: 70, gist: "풀코스 목표 속도로 길게" },
  { id: "fartlek", name: "파틀렉", group: "놀이·변화", effort: "조금 힘들게", minutes: 40, gist: "기분대로 빠르게, 느리게" },
  { id: "hill-repeats", name: "언덕 반복", group: "놀이·변화", effort: "힘들게", minutes: 40, gist: "오르막을 오르고 내려와 다시" },
];

export function workoutsOf(group: WorkoutGroup) {
  return WORKOUTS.filter((workout) => workout.group === group);
}
