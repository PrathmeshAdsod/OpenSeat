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
  facilityEvidence,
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
  const reasons = issues(p, s, req);
  for (const reason of [
    "Closed for ventilation",
    "Captioner on break",
    "Live captions is unconfirmed.",
    "Step-free access is unconfirmed.",
  ])
    assert.ok(reasons.includes(reason));
  const opts = candidates(p, s, req);
  assert.ok(opts.valid.length > 0);
  for (const opt of opts.valid)
    assert.deepEqual(issues(p, opt.change, req), []);
  assert.ok(opts.invalid.every((x) => x.reasons.length));
});

test("the nearest feasible time can end at an off-grid closure boundary", () => {
  const p = sampleProgramme(),
    s = p.sessions.find((x) => x.id === "robots");
  p.rooms = p.rooms.filter((r) => r.id === s.room);
  p.sessions = [s];
  p.blocks = [
    {
      id: "closure",
      target: "rooms",
      targetId: s.room,
      start: 715,
      end: 1440,
      reason: "Venue closed",
    },
  ];
  const best = candidates(p, s).valid[0].change;
  assert.equal(best.start, 715 - s.duration);
  assert.deepEqual(issues(p, best), []);
});

test("the scheduler finds the available provider after eight unavailable alternatives", () => {
  const p = sampleProgramme(),
    s = p.sessions.find((x) => x.id === "robots");
  p.sessions = [s];
  p.rooms = p.rooms.filter((r) => r.id === s.room);
  p.resources = Array.from({ length: 9 }, (_, i) => ({
    ...p.resources[0],
    id: "service-" + i,
  }));
  s.resources = ["service-0"];
  p.blocks = p.resources
    .slice(0, 8)
    .map((r) => ({
      id: "block-" + r.id,
      target: "resources",
      targetId: r.id,
      start: 0,
      end: 1440,
      reason: "Service unavailable",
    }));
  const best = candidates(p, s).valid[0].change;
  assert.equal(best.start, s.start);
  assert.deepEqual(best.resources, ["service-8"]);
  assert.equal(facilityEvidence(p, s, "Live captions"), null);
  assert.deepEqual(facilityEvidence(p, best, "Live captions"), {
    roomIndex: 0,
    serviceIndex: 8,
  });
});

test("a portable captioning service cannot be shown as confirmed in two simultaneous rooms", () => {
  const p = sampleProgramme(),
    s = p.sessions.find((x) => x.id === "robots");
  p.sessions.push({ ...s, id: "other", room: "hall", speaker: "mira" });
  assert.ok(!supplied(p, s).includes("Live captions"));
  assert.equal(facilityEvidence(p, s, "Live captions"), null);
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
