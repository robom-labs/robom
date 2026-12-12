// 앱 → 웹 기록 받기(AppRecordsInbox)는 공용 틀(AppShell)에 달려 있고, 앱 UA(RobomApp/<숫자>)일 때만 묶음을 불러요.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const src = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("AppShell 이 AppRecordsInbox 를 단다(앱 기록이 모든 틀 쪽에서 들어오게)", async () => {
  const shell = await src("components/shell/AppShell.tsx");
  assert.match(shell, /^import AppRecordsInbox from "@\/components\/records\/AppRecordsInbox";$/m);
  assert.match(shell, /<AppRecordsInbox \/>/);
});

test("AppRecordsInbox 는 앱 UA 검사보다 먼저 기록 묶음을 부르지 않는다(보통 웹은 아무 일도 없음)", async () => {
  const inbox = await src("components/records/AppRecordsInbox.tsx");
  const guard = inbox.search(/if \(!\/\\bRobomApp\\\/\\d\/\.test\(window\.navigator\.userAgent\)\) return;/);
  const load = inbox.indexOf('import("@/lib/records/app-inbox")');
  assert.ok(guard > 0, "RobomApp/<숫자> UA 검사");
  assert.ok(load > guard, "묶음은 UA 검사 뒤에 동적으로만");
  assert.doesNotMatch(inbox, /^import .*lib\/records\/app-inbox/m, "정적 import 금지");
});
