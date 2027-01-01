// 앱은 아래 시스템 단추 자리를 스스로 비운다. 화면이 그만큼을 한 번 더 비우면 하단바가 두꺼워지고 단추가 가려진다(525).
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8"), list = (d, x) => readdirSync(new URL(`../${d}/`, import.meta.url)).filter((f) => f.endsWith(x)).map((f) => `${d}/${f}`);
const build = src("scripts/build-ui.mjs"), sab = new Function(`${/const sab = .*;/.exec(build)[0]}\nreturn sab;`)();
const bare = (t) => t.replaceAll(/var\(--sab,env\(safe-area-inset-bottom(,\s*0px)?\)\)/g, "").includes("safe-area-inset-bottom");

test("아래 여백은 css 도 js 안의 글도 --sab 를 먼저 본다", () => {
  assert.equal(sab("height:calc(70px + env(safe-area-inset-bottom))"), "height:calc(70px + var(--sab,env(safe-area-inset-bottom)))");
  assert.equal(sab("env(safe-area-inset-bottom,0px)"), "var(--sab,env(safe-area-inset-bottom,0px))");
  for (const f of [...list("ui/css", ".css"), ...list("ui/js", ".js"), ...list("ui-src", ".js"), "ui-src/real.css"]) assert.equal(bare(sab(src(f))), false, `${f} 에 그냥 쓴 아래 여백`);
  assert.match(build, /const parts = list\.map\(sab\)/, "화면 js");
  assert.match(build, /transform\(sab\(pick\(/, "css");
  assert.match(build, /contents: sab\(read\(path\)\), loader: "js"/, "나중에 받는 조각(톡, 정모)");
});

test("앱이면 첫 그림부터 0, 브라우저면 이 이름을 만들지 않는다", () => {
  const html = src("ui-src/index.html"), code = /<script>(if\(\/RobomApp[^<]+)<\/script>/.exec(html);
  assert.ok(code && html.indexOf(code[0]) < html.indexOf("<!--css-->"), "css 보다 먼저");
  const run = (userAgent) => { const set = {}; new Function("navigator", "document", code[1])({ userAgent }, { documentElement: { style: { setProperty: (k, v) => { set[k] = v; } } } }); return set; };
  assert.deepEqual(run("Mozilla/5.0 (Linux; Android 17) Chrome/140 Mobile RobomApp/2.0"), { "--sab": "0px" });
  assert.deepEqual(run("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1"), {});
  assert.match(src("ui-src/real-a.js"), /setProperty\("--sab", `\$\{px\(m\.safe\.b\)\}px`\)/, "앱이 값을 주면 그 값");
});

test("묶은 파일에도 그냥 쓴 것이 없다", { skip: !existsSync(new URL("../public/m/js", import.meta.url)) }, () => {
  for (const f of [...list("public/m/js", ".js"), ...list("public/m/css", ".css")]) assert.equal(bare(src(f)), false, f);
});
