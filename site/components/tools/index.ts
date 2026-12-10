// 다른 화면에 끼우는 러닝 도구(대개편 11b). 쓰는 법: import { SplitsTool } from "@/components/tools";
//   <SplitsTool embed initial={{ d: "full", t: "4:30:00" }} />
// embed: 공유 버튼·이어지는 링크를 빼고 한 칸으로, 주소는 건드리지 않음(값 기억은 /tools/ 쪽과 같이 씀).
// initial: 그 화면이 아는 값(대회 거리·날씨 등). 기억한 값보다 앞선다. 값은 lib/tools/state.ts 의 기준 글(시간 "1:45:00", 페이스 "4:59"(1km당), 거리 "half"·km 숫자).
export { PaceTool, type PaceToolProps } from "./PaceTool";
export { PredictTool, type PredictToolProps } from "./PredictTool";
export { TrainingPaceTool, type TrainingPaceToolProps } from "./TrainingPaceTool";
export { HeartRateTool, type HeartRateToolProps } from "./HeartRateTool";
export { SplitsTool, type SplitsToolProps } from "./SplitsTool";
export { FuelTool, type FuelToolProps } from "./FuelTool";
export { TreadmillTool, type TreadmillToolProps } from "./TreadmillTool";
export { HeatTool, type HeatToolProps } from "./HeatTool";
export { TrackTool, type TrackToolProps } from "./TrackTool";
export { CadenceTool, type CadenceToolProps } from "./CadenceTool";
export { CaloriesTool, type CaloriesToolProps } from "./CaloriesTool";
export { RUNNING_TOOLS, TOOL_LINKS, toolById, type RunningTool } from "./tools";
