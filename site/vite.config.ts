import vinext from "vinext";
import { defineConfig } from "vite";
import hostingConfig from "./.openai/hosting.json";
import { placeLines } from "./build/place-lines-plugin";
import { placePanel } from "./build/place-panel-plugin";
import { dataPlaces } from "./build/data-places-plugin";
import { PLACE_INFO_META, placeFacts } from "./data/place-info";
import { sites } from "./build/sites-vite-plugin";

const SITE_CREATOR_PLACEHOLDER_DATABASE_ID =
  "00000000-0000-4000-8000-000000000000";

const { d1, r2 } = hostingConfig;

// macOS Seatbelt blocks FSEvents, so Codex previews need polling for HMR.
const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";

const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  d1_databases: d1
    ? [
        {
          binding: d1,
          database_name: "site-creator-d1",
          database_id: SITE_CREATOR_PLACEHOLDER_DATABASE_ID,
        },
      ]
    : [],
  r2_buckets: r2
    ? [
        {
          binding: r2,
          bucket_name: "site-creator-r2",
        },
      ]
    : [],
};

export default defineConfig(async () => {
  // 정적 HTML 의 '오늘'(lib/render-day.ts): 굽는 날 한국 날짜를 서버·브라우저 묶음에 같은 글자로 넣는다.
  // 3시간마다 다시 굽는 배포가 이 값으로 지난 대회를 '끝남'으로, 다가오는 목록에서 빼게 한다(자료 수정 없이).
  // 시험에서 날을 고정하려면 NEXT_PUBLIC_BUILD_DAY=YYYY-MM-DD 를 주고 빌드한다.
  process.env.NEXT_PUBLIC_BUILD_DAY ??= new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);

  // ㉒ 여는 단계(lib/site.ts 의 LAUNCH_PHASE · open|notice|paid): 주지 않으면 빈 글자를 넣어 site.ts 의 기본값("open")을 따른다.
  // 빈 글자라도 넣어 두어야 브라우저 묶음에 process.env 가 남지 않는다. 옛 화면을 보려면 NEXT_PUBLIC_LAUNCH_PHASE=paid 로 빌드한다.
  process.env.NEXT_PUBLIC_LAUNCH_PHASE ??= "";

  // Keep Wrangler and Miniflare state project-local. These are non-secret tool
  // settings; application environment belongs in ignored `.env*` files.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    server: isCodexSeatbeltSandbox
      ? { watch: { useFsEvents: false, usePolling: true } }
      : undefined,
    plugins: [
      vinext(),
      placeLines(),
      placePanel({ facts: placeFacts, meta: PLACE_INFO_META }),
      dataPlaces(),
      sites(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: localBindingConfig,
      }),
    ],
  };
});
