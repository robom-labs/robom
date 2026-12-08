// 로봄 registry의 평면 앱 레코드를 외부 의존성 없이 안전하게 읽고 검증한다.
import { readFile } from "node:fs/promises";

function stripInlineComment(value) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('"') || trimmed.startsWith("'")) return trimmed;
  const index = trimmed.indexOf(" #");
  return index === -1 ? trimmed : trimmed.slice(0, index).trimEnd();
}

function parseScalar(value) {
  const clean = stripInlineComment(value);
  if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
    return clean.slice(1, -1);
  }
  return clean;
}

export function parseRegistry(source) {
  const apps = [];
  let current = null;
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    if (!line.trim() || line.trimStart().startsWith("#") || line.trim() === "apps:") continue;
    const idMatch = line.match(/^\s{2}- id:\s*([^#]+?)\s*$/);
    if (idMatch) {
      current = { id: parseScalar(idMatch[1]), _line: index + 1 };
      apps.push(current);
      continue;
    }
    const fieldMatch = line.match(/^\s{4}([a-z0-9_]+):(?:\s*(.*))?$/);
    if (fieldMatch && current) current[fieldMatch[1]] = parseScalar(fieldMatch[2] ?? "");
  }
  return apps;
}

/** robom.kr 사이트가 싣는 앱(설치 안내 /get/<id>/·QR·워드마크·앱 메타데이터).
 *  예전 패밀리 앱(야외봄·청약봄·자격증봄)은 registry 에 운영 기록으로만 남고 사이트에는 싣지 않는다(12/8 피리님 결정). */
export const SITE_APP_IDS = ["runningbom"];
export const siteApps = (apps) => apps.filter((app) => SITE_APP_IDS.includes(app.id));

export async function readRegistry(url = new URL("../../registry/apps.yml", import.meta.url)) {
  return parseRegistry(await readFile(url, "utf8"));
}

export function validateRegistryShape(apps) {
  const required = [
    "id", "name", "english_name", "repo", "version", "data_version", "version_source", "web_url", "healthcheck_url",
    "deploy_provider", "base_path", "privacy_url", "support_url", "android_app_id", "ios_bundle_id",
    "google_play_url", "google_play_status", "app_store_url", "app_store_status", "pwa_install_url",
    "stable_install_url", "mobile_status", "family_spec_version", "last_verified_at", "last_deployed_sha",
    "last_data_sync_at", "freshness_status", "freshness_slo_hours", "test", "build",
  ];
  const errors = [];
  const ids = apps.map((app) => app.id);
  if (apps.length === 0) errors.push("registry에는 앱이 하나 이상 있어야 합니다.");
  if (new Set(ids).size !== ids.length) errors.push("registry 앱 ID가 중복됩니다.");
  for (const app of apps) {
    if (!/^[a-z][a-z0-9-]*$/.test(app.id ?? "")) errors.push(`${app.id || "unknown"}: 앱 ID 형식이 잘못됐습니다.`);
    for (const field of required) if (!(field in app)) errors.push(`${app.id}: ${field} 필드가 없습니다.`);
    if (!app.repo?.startsWith("robom-labs/")) errors.push(`${app.id}: repo는 robom-labs 조직이어야 합니다.`);
    if (app.stable_install_url !== `https://robom.kr/get/${app.id}`) errors.push(`${app.id}: 안정 설치 URL이 정본 패턴과 다릅니다.`);
    if (!/^kr\.robom\.[a-z]+$/.test(app.android_app_id ?? "")) errors.push(`${app.id}: Android 앱 ID 형식이 잘못됐습니다.`);
    if (app.ios_bundle_id !== app.android_app_id) errors.push(`${app.id}: iOS와 Android 식별자가 확정 후보와 다릅니다.`);
    if (!/^[0-9a-f]{40}$/.test(app.last_deployed_sha ?? "")) errors.push(`${app.id}: last_deployed_sha는 40자 commit SHA여야 합니다.`);
    if (!Number.isFinite(Number(app.freshness_slo_hours)) || Number(app.freshness_slo_hours) <= 0) {
      errors.push(`${app.id}: freshness_slo_hours는 양수여야 합니다.`);
    }
    for (const [statusField, urlField, allowed] of [
      ["google_play_status", "google_play_url", ["planned", "internal", "live"]],
      ["app_store_status", "app_store_url", ["planned", "testflight", "live"]],
    ]) {
      if (!allowed.includes(app[statusField])) errors.push(`${app.id}: ${statusField} 값이 잘못됐습니다.`);
      if (app[statusField] === "live" && !app[urlField]) errors.push(`${app.id}: live 스토어 URL이 없습니다.`);
      if (app[statusField] !== "live" && app[urlField]) errors.push(`${app.id}: 미출시 스토어에 URL을 넣을 수 없습니다.`);
    }
  }
  return errors;
}
