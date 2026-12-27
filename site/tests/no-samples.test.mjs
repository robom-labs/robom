// 진짜 사이트에 보기용(표본) 사람, 글, 방, 기록이 하나도 없는지. 사람에게 나가는 파일(public/m, dist/static)의 글을 그대로 읽는다.
// 이름을 바꾸거나 빼서 지나가게 하지 말 것. 새 표본이 생기면 여기에 이름을 더한다.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";

/** 새 화면 원본에 있던 사람과 기록(scripts/ui-swaps.mjs 가 비운다). */
const UI = ["성산동", "도윤", "서연", "민재", "하린", "태오", "1:31:20", "3:18:05", "25:40", "4.12km"];
/** 옛 사이트의 보기용 모임(data/meet-preview). 로그인 창구가 있는 빌드에서는 그리지 않는다. */
const MEET = ["마포 한강 러너", "합정 새벽 크루", "연남새벽"];
/** 보기용 「나」의 별명. 시험용 가짜 로그인(lib/auth/mock-backend)의 기본 별명이기도 해서 묶음의 코드에는 남는다(시험이 창에 씨를 넣을 때만 돎). 그려진 HTML에서만 본다. */
const PREVIEW_ME = "새벽러너";
const m = new URL("../public/m/", import.meta.url), html = new URL("../dist/static/", import.meta.url);
const read = (root, name) => readFileSync(new URL(name, root), "utf8");
const none = (name, text, words) => { for (const word of words) assert.ok(!text.includes(word), `${name}: 보기용 「${word}」 … ${text.slice(Math.max(0, text.indexOf(word) - 40), text.indexOf(word) + 40)}`); };

test("새 화면 묶음에 보기용 사람과 기록 0", { skip: !existsSync(m) && "npm run ui:build 뒤에" }, () => {
  const js = readdirSync(new URL("js/", m)).filter((name) => name.endsWith(".js"));
  assert.ok(js.length > 5, "묶음이 있음");
  for (const name of ["index.html", ...js.map((f) => `js/${f}`)]) none(name, read(m, name), [...UI, ...MEET]);
});

test("모임, 톡, 게시판의 첫 글(HTML)에 보기용 방과 사람 0", { skip: !existsSync(new URL("meet/index.html", html)) && "build 와 prerender 뒤에" }, () => {
  const live = /sb_publishable|supabase\.co/.test(readdirSync(new URL("assets/", html)).filter((f) => f.endsWith(".js")).map((f) => read(html, `assets/${f}`)).join("\n"));
  if (!live) return; // 로그인 창구가 없는 빌드(미리 보기)에는 보기용 방이 있다. 배포는 늘 창구가 있는 빌드다
  for (const page of ["meet/", "meet/chat/", "meet/chat/room/", "board/"]) if (existsSync(new URL(`${page}index.html`, html))) none(page, read(html, `${page}index.html`), [...MEET, PREVIEW_ME]);
});
