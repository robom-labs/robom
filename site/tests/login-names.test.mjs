// 로그인 화면 글의 로그인 방법 이름은 켜진 방법 목록(PROVIDER_NAMES, NEXT_PUBLIC_AUTH_NAVER 플래그)에서 만든다.
// 운영처럼 네이버가 꺼져 있으면(=0) 화면 글에 '네이버'가 한 번도 나오면 안 된다.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../", import.meta.url));

/** 플래그 값을 바꿔 새 node 에서 providers.ts 를 불러온다(플래그는 모듈을 불러올 때 한 번 읽힌다). */
function namesWith(flag) {
  const env = { ...process.env };
  if (flag === undefined) delete env.NEXT_PUBLIC_AUTH_NAVER;
  else env.NEXT_PUBLIC_AUTH_NAVER = flag;
  const code = `import { register } from "node:module";
register("./tests/support/ts-resolve.mjs", import.meta.url.replace(/[^/]*$/, ""));
const p = await import("./lib/auth/providers.ts");
console.log(JSON.stringify({ names: p.PROVIDER_NAMES, keys: p.PROVIDERS.map((item) => item.key) }));`;
  const out = execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { cwd: site, env, encoding: "utf8" });
  return JSON.parse(out.trim().split("\n").pop());
}

test("네이버 플래그 0 이면 로그인 방법 글은 '카카오·Google' — '네이버' 0번", () => {
  const off = namesWith("0");
  assert.equal(off.names, "카카오·Google");
  assert.equal((off.names.match(/네이버/g) ?? []).length, 0);
  assert.deepEqual(off.keys, ["kakao", "google"]);
});

test("플래그가 없거나 1 이면 '카카오·네이버·Google' 순서", () => {
  assert.equal(namesWith(undefined).names, "카카오·네이버·Google");
  assert.equal(namesWith("1").names, "카카오·네이버·Google");
});

/** 주석을 뺀 코드(글은 남는다). */
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

test("로그인 화면 글(login · LoginPanel · LoginSheet · 회원 문 로그인 안내 · ShellAuth · 나 메뉴)에 로그인 방법 이름을 박지 않는다", async () => {
  // 틀 1차 B: 회원 문의 로그인 안내 글은 MemberGate → GateLoginFirst 로 나뉘었다. MemberGate 에는 글이 남지 않았는지만 본다.
  const gate = code(await readFile(`${site}components/auth/MemberGate.tsx`, "utf8"));
  assert.doesNotMatch(gate, /네이버/, "MemberGate: '네이버'는 PROVIDER_NAMES 로");
  assert.doesNotMatch(gate, /카카오\s*·\s*Google/, "MemberGate: 이름 목록은 PROVIDER_NAMES 로");
  for (const path of ["app/login/page.tsx", "components/auth/LoginPanel.tsx", "components/auth/LoginSheet.tsx", "components/auth/GateLoginFirst.tsx", "components/auth/ShellAuth.tsx", "components/shell/MeMenu.tsx"]) {
    const body = code(await readFile(`${site}${path}`, "utf8"));
    assert.doesNotMatch(body, /네이버/, `${path}: '네이버'는 PROVIDER_NAMES 로`);
    assert.doesNotMatch(body, /카카오\s*·\s*Google/, `${path}: 이름 목록은 PROVIDER_NAMES 로`);
    assert.match(body, /PROVIDER_NAMES/, `${path}: PROVIDER_NAMES 를 써야 함`);
  }
});
