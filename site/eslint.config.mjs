import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // 대개편 0-B: 내 자료는 lib/runner 의 useRunner() 하나로. 화면이 예시 러너(피리) 파일을 직접 부르면 회원에게 샐 수 있다(12/9 급한 것 4).
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { paths: [{ name: "@/data/preview-runner", message: "내 자료는 useRunner()(@/lib/runner)로 받아요. 예시 러너를 직접 부르지 않아요." }] }],
    },
  },
  // 옮기는 중(각 화면 묶음이 자기 PR 에서 useRunner 로 바꾸고 이 목록에서 지운다 · work/REQUESTS.md).
  {
    files: [
      "app/today/TodayScreen.tsx", "app/plan/PlanScreen.tsx", "app/plan/new/PlanMaker.tsx", "app/log/LogAnalysis.tsx", "app/log/[[]id]/RunDetailView.tsx",
      "components/landing/art.tsx", "components/me/MeLive.tsx", "components/me/MeScreen.tsx", "components/train/DietTab.tsx", "components/train/RunTab.tsx",
    ],
    rules: { "no-restricted-imports": "off" },
  },
]);

export default eslintConfig;
