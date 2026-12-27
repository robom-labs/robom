// 앱 registry의 필수 계약과 원본 저장소 버전 일치를 검사한다.
import { fetchText } from "./lib/fetch-retry.mjs";
import { readRegistry, validateRegistryShape } from "./lib/registry.mjs";

const apps = await readRegistry();
const errors = validateRegistryShape(apps);
const localOnly = process.argv.includes("--local");

if (!localOnly) await Promise.all(apps.map(async (app) => {
  try {
    const sourceUrl = new URL(app.version_source);
    sourceUrl.searchParams.set("registry-check", Date.now().toString());
    const response = await fetchText(sourceUrl, {
      cache: "no-store",
      headers: { accept: "application/json", "cache-control": "no-cache" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const actual = JSON.parse(response.text).version;
    if (actual !== app.version) errors.push(`${app.id}: registry=${app.version}, source=${actual}`);
  } catch (error) {
    errors.push(`${app.id}: 버전 정본 확인 실패 (${error instanceof Error ? error.message : String(error)})`);
  }
}));

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${apps.length} apps · ${localOnly ? "local contract" : "remote version"} PASS`);
console.log(apps.map((app) => `${app.id}=${app.version} · ${app.stable_install_url}`).join("\n"));
