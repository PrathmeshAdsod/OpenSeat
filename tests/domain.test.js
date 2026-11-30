import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateProgramme,
  issues,
  candidates,
  supplied,
  defaultPrefs,
  itinerary,
  fit,
} from "../src/domain.js";
import { sampleProgramme } from "../src/sample.js";
test("every fictional session starts feasible and valid", () => {
  const p = sampleProgramme();
  validateProgramme(p);
  for (const s of p.sessions) assert.deepEqual(issues(p, s), []);
});
test("parallel disruptions and an accommodation change the feasible options", () => {
  const p = sampleProgramme(),
    s = p.sessions.find((x) => x.id === "robots");
  p.blocks.push(
    {
      id: "b",
      target: "rooms",
      targetId: "studio",
      start: 675,
      end: 765,
      reason: "Closed for ventilation",
    },
    {
      id: "c",
      target: "resources",
      targetId: "caption",
      start: 680,
      end: 745,
      reason: "Captioner on break",
    },
  );
  const req = [
    { session: s.id, facility: "Step-free access", status: "Confirmed" },
  ];
  assert.equal(issues(p, s, req).length, 3);
  const opts = candidates(p, s, req);
  assert.ok(opts.valid.length > 0);
  for (const opt of opts.valid)
    assert.deepEqual(issues(p, opt.change, req), []);
  assert.ok(opts.invalid.every((x) => x.reasons.length));
});
test("weighted itinerary includes hard needs and transition buffer", () => {
  const p = sampleProgramme(),
    prefs = {
      ...defaultPrefs(),
      required: ["Live captions"],
      interests: ["robotics"],
      gap: 15,
    };
  const ids = itinerary(p, prefs);
  assert.ok(ids.includes("robots"));
  let end = -100;
  for (const id of ids) {
    const s = p.sessions.find((x) => x.id === id);
    assert.ok(s.start >= end + 15);
    assert.ok(supplied(p, s).includes("Live captions"));
    end = s.start + s.duration;
  }
  p.blocks.push({
    target: "rooms",
    targetId: "studio",
    start: 660,
    end: 760,
    reason: "Room closed",
  });
  assert.ok(!itinerary(p, prefs).includes("robots"));
  assert.ok(
    fit(
      p,
      p.sessions.find((x) => x.id === "robots"),
      prefs,
    ).reasons.includes("Room closed"),
  );
});
test("two adjacent sessions share a speaker without overlap, exact capacity is valid", () => {
  const p = sampleProgramme();
  const a = p.sessions[0],
    b = { ...a, id: "next", start: a.start + a.duration };
  p.sessions = [a, b];
  assert.deepEqual(issues(p, b), []);
  b.start--;
  assert.ok(issues(p, b).some((x) => x.startsWith("Speaker booked")));
  b.start++;
  b.audience = 181;
  assert.ok(issues(p, b).includes("Room capacity is insufficient."));
});
test("manual imports cannot create dangling references", () => {
  const p = sampleProgramme();
  p.sessions[0].room = "absent";
  assert.throws(() => validateProgramme(p));
});

test("private review drops unmentioned model suggestions and respects preference strength", async () => {
  const { groundPreferences } = await import("../src/grounding.js");
  const draft = {
    ...defaultPrefs(),
    required: ["Live captions", "Quiet space", "Projection"],
    preferred: ["Live captions", "Quiet space"],
  };
  const p = groundPreferences(
    "I need captions but prefer a quiet space.",
    draft,
  );
  assert.deepEqual(p.required, ["Live captions"]);
  assert.deepEqual(p.preferred, ["Quiet space"]);
  assert.deepEqual(
    groundPreferences("I don't need captions.", draft).required,
    [],
  );
});
