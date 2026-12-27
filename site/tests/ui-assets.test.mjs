// 새 화면이 부르는 파일이 빠지면 만들기가 멈추는지.
import assert from "node:assert/strict";
import test from "node:test";
import { differs, missingAssets, refsOf } from "../scripts/ui-assets.mjs";

test("글에서 부르는 이름을 찾는다: 그대로, 꼴, 앞머리", () => {
  const { exact, some } = refsOf('a = "img/map.webp"; b = `img/th_${k}.webp`; fetch("data/ct_" + k); url(../img/sky.png); "/data/x.json"; "snd/"');
  assert.deepEqual([...exact], ["img/map.webp", "img/sky.png"]);
  assert.deepEqual([...some], ["img/th_${k}.webp", "data/ct_"]);
});

test("하나라도 없으면 그 이름을 돌려준다", () => {
  const base = { texts: ['"img/a.webp" `img/th_${x ? `${y}` : 1}.webp`'], files: ["img/a.webp", "img/th_ink.webp", "mv/run.webp", "still/run.webp", "look/f1.webp", "snd90/hi.mp3", "m9/f/r.webp", "m9/m/r.webp"], clips: { run: [1, 1, 1, 1, 1] }, looks: ["f1"], spoken: ["snd90/hi.mp3"] };
  assert.deepEqual(missingAssets(base), []);
  for (const gone of base.files) assert.equal(missingAssets({ ...base, files: base.files.filter((f) => f !== gone) }).length, 1, gone);
});

test("적어 둔 목록과 크기가 다르면 걸린다", () => {
  assert.deepEqual(differs({ "a/1": 3, "a/2": 4, "a/3": 5 }, { "a/1": 3, "a/2": 9 }), ["a/2(다른 것)", "a/3"]);
});

test("새 녹음 폴더(snd236)도 본다: 그대로 부르는 것과 이어 붙이는 것", () => {
  const texts = ['fetch("snd236/" + k + ".mp3"); new Audio("snd236/go.mp3"); `snd236/${c}_${g}.mp3`'];
  assert.deepEqual(missingAssets({ texts, files: ["snd90/go.mp3"] }), ["snd236/${c}_${g}.mp3", "snd236/go.mp3"]);
  assert.deepEqual(missingAssets({ texts, files: ["snd236/go.mp3", "snd236/dj_f.mp3"] }), []);
});
