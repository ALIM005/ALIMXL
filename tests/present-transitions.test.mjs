import test from "node:test";
import assert from "node:assert/strict";
import {
  TRANSITIONS, TRANSITION_IDS, defaultVariant, validVariant, transitionFrames, transitionMs, speedSeconds, transitionPreviewStyle, runTransition, pickRandomTransition,
} from "../lib/present-transitions.mjs";
import { SOUNDS, SOUND_IDS, playSound } from "../lib/present-sound.mjs";

test("there are 36 transitions in LibreOffice order with unique ids", () => {
  assert.equal(TRANSITIONS.length, 36);
  assert.equal(new Set(TRANSITION_IDS).size, 36);
  assert.deepEqual(TRANSITION_IDS.slice(0, 6), ["none", "wipe", "wheel", "uncover", "bars", "checkers"]);
  assert.equal(TRANSITIONS.at(-1).label, "Newsflash");
});

test("variants resolve to a default and reject unknown values", () => {
  assert.equal(defaultVariant("wipe"), "left");
  assert.equal(defaultVariant("push"), "right");
  assert.equal(defaultVariant("fade"), "smooth");
  assert.equal(defaultVariant("dissolve"), null);
  assert.ok(validVariant("wipe", "top"));
  assert.ok(!validVariant("wipe", "diagonal"));
  assert.ok(!validVariant("nope", "top"));
});

test("every transition and variant builds consistent keyframes", () => {
  for (const t of TRANSITIONS) {
    const variants = t.variants.length ? t.variants.map((v) => v.id) : [undefined];
    for (const variant of variants) {
      const frames = transitionFrames(t.id, variant, 1280, 720);
      if (t.id === "none") {
        assert.deepEqual(frames, []);
        continue;
      }
      assert.ok(frames.length >= 2, t.id + " " + variant);
      const keys = (f) => Object.keys(f).filter((k) => k !== "offset").sort().join(",");
      for (const f of frames) assert.equal(keys(f), keys(frames[0]), t.id + " " + variant);
      if ("clipPath" in frames[0] && frames[0].clipPath.startsWith("path(")) {
        const shape = (s) => s.replace(/[-\d.]+/g, "#");
        for (const f of frames) assert.equal(shape(f.clipPath), shape(frames[0].clipPath), t.id);
      }
    }
  }
});

test("grid effects start fully hidden and end fully covering the slide", () => {
  const frames = transitionFrames("checkers", "across", 800, 600);
  const area = (path) => [...path.matchAll(/M[-\d.]+ [-\d.]+h([-\d.]+)v([-\d.]+)/g)].reduce((sum, m) => sum + Math.abs(Number(m[1]) * Number(m[2])), 0);
  assert.equal(area(frames[0].clipPath), 0);
  assert.ok(area(frames.at(-1).clipPath) >= 800 * 600 * 0.99);
});

test("durations come from the speed or an exact duration", () => {
  assert.equal(speedSeconds("slow"), 1.4);
  assert.equal(transitionMs({ speed: "fast" }), 350);
  assert.equal(transitionMs({ speed: "fast", duration: 2 }), 2000);
  assert.equal(transitionMs(undefined), 700);
});

test("preview styles exist for every transition except none", () => {
  assert.deepEqual(transitionPreviewStyle("none"), {});
  for (const id of TRANSITION_IDS.filter((x) => x !== "none")) assert.ok(Object.keys(transitionPreviewStyle(id)).length > 0, id);
});

test("runTransition animates, falls back, and cancels", () => {
  const calls = [];
  const fake = (fail) => ({
    getBoundingClientRect: () => ({ width: 640, height: 360 }),
    animate: (frames, options) => {
      if (fail && frames.length > 2 && frames[0].clipPath) throw new Error("no path()");
      calls.push({ frames, options });
      return { cancel: () => calls.push("cancel") };
    },
  });
  const cancel = runTransition(fake(false), { type: "wipe", variant: "top", speed: "slow", duration: 2 });
  assert.equal(calls[0].options.duration, 2000);
  assert.equal(calls[0].frames[0].clipPath, "inset(0% 0% 100% 0%)");
  cancel();
  assert.equal(calls.at(-1), "cancel");
  calls.length = 0;
  runTransition(fake(true), { type: "dissolve", speed: "fast" });
  assert.equal(calls.length, 1);
  assert.equal(runTransition(fake(false), { type: "none" })(), undefined);
  assert.equal(runTransition(null, { type: "fade" })(), undefined);
  assert.ok(TRANSITION_IDS.includes(pickRandomTransition(() => 0.5)));
  assert.notEqual(pickRandomTransition(() => 0), "none");
});

test("sounds list a silent default and ignore playback without audio", () => {
  assert.equal(SOUNDS[0].id, "none");
  assert.equal(new Set(SOUND_IDS).size, SOUNDS.length);
  assert.equal(playSound("none"), 0);
  assert.equal(playSound("chime"), 0);
});
