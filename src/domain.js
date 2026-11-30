import { z } from "zod";
export const facilities = [
  "Live captions",
  "Step-free access",
  "Quiet space",
  "Hearing loop",
  "Projection",
];
const short = z.string().trim().min(1).max(120);
const key = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const number = z.number().int();
const minute = number.min(0).max(1440);
const features = z.array(z.enum(facilities)).max(facilities.length);
const period = { start: minute, end: minute };
export const schemas = {
  rooms: z.object({
    id: key,
    name: short,
    capacity: number.min(1).max(100000),
    facilities: features,
    location: z.string().max(160),
  }),
  speakers: z
    .object({ id: key, name: short, ...period })
    .refine((x) => x.end > x.start, "End must follow start"),
  resources: z
    .object({
      id: key,
      name: short,
      provider: short,
      facility: z.enum(facilities),
      ...period,
    })
    .refine((x) => x.end > x.start, "End must follow start"),
  sessions: z
    .object({
      id: key,
      title: short,
      description: z.string().max(1200),
      track: short,
      format: short,
      speaker: key,
      room: key,
      start: minute,
      duration: number.min(5).max(720),
      audience: number.min(1).max(100000),
      requires: features,
      resources: z.array(key).max(24),
    })
    .refine((x) => x.start + x.duration <= 1440, "Session ends after midnight"),
  blocks: z
    .object({
      id: key,
      target: z.enum(["rooms", "speakers", "resources"]),
      targetId: key,
      ...period,
      reason: short,
    })
    .refine((x) => x.end > x.start, "End must follow start"),
};
const unique = (a) => new Set(a.map((x) => x.id)).size === a.length;
export function validateProgramme(p) {
  z.number().int().nonnegative().parse(p.version);
  z.array(z.object({ text: z.string().max(350), at: z.number().finite() }))
    .max(80)
    .parse(p.updates);
  for (const [type, schema] of Object.entries(schemas)) {
    const records = z.array(schema).max(160).parse(p[type]);
    if (!unique(records)) throw Error("Duplicate record identifiers.");
  }
  for (const s of p.sessions) {
    if (
      !byId(p.rooms, s.room) ||
      !byId(p.speakers, s.speaker) ||
      s.resources.some((id) => !byId(p.resources, id))
    )
      throw Error("Select existing rooms, speakers and resources.");
  }
  for (const b of p.blocks)
    if (!byId(p[b.target], b.targetId))
      throw Error("The affected record no longer exists.");
}
export const byId = (rows, id) => rows.find((x) => x.id === id);
export const uid = () => crypto.randomUUID();
export const tm = (n) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export const mins = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const overlap = (a, b, c, d) => a < d && c < b;
export const defaultPrefs = () => ({
  required: [],
  preferred: [],
  interests: [],
  gap: 0,
  from: 0,
  until: 1440,
});
export const prefSchema = z
  .object({
    required: features,
    preferred: features,
    interests: z.array(z.string().trim().min(1).max(80)).max(12),
    gap: number.min(0).max(180),
    from: minute,
    until: minute,
  })
  .refine((p) => p.until > p.from, "End of day must follow start");
function serviceAvailable(p, s, r) {
  const end = s.start + s.duration;
  return (
    r.start <= s.start &&
    r.end >= end &&
    !p.blocks.some(
      (b) =>
        b.target === "resources" &&
        b.targetId === r.id &&
        overlap(s.start, end, b.start, b.end),
    ) &&
    !p.sessions.some(
      (other) =>
        other.id !== s.id &&
        other.resources.includes(r.id) &&
        overlap(s.start, end, other.start, other.start + other.duration),
    )
  );
}
export function supplied(p, s) {
  const room = byId(p.rooms, s.room);
  const closed = p.blocks.some(
    (b) =>
      b.target === "rooms" &&
      b.targetId === s.room &&
      overlap(s.start, s.start + s.duration, b.start, b.end),
  );
  if (closed) return [];
  return [
    ...new Set([
      ...(room?.facilities || []),
      ...p.resources
        .filter((r) => s.resources.includes(r.id) && serviceAvailable(p, s, r))
        .map((r) => r.facility),
    ]),
  ];
}
// Firestore can verify specific list positions without scanning an unbounded array in a rule.
export function facilityEvidence(programme, session, facility) {
  const roomIndex = programme.rooms.findIndex(
    (room) => room.id === session.room,
  );
  if (roomIndex < 0 || !supplied(programme, session).includes(facility))
    return null;
  if (programme.rooms[roomIndex].facilities.includes(facility))
    return { roomIndex, serviceIndex: -1 };
  const serviceIndex = programme.resources.findIndex(
    (r) =>
      r.facility === facility &&
      session.resources.includes(r.id) &&
      serviceAvailable(programme, session, r),
  );
  return serviceIndex < 0 ? null : { roomIndex, serviceIndex };
}
export function issues(p, s, commitments = []) {
  const why = [],
    room = byId(p.rooms, s.room),
    speaker = byId(p.speakers, s.speaker),
    end = s.start + s.duration;
  if (!room || s.audience > room.capacity)
    why.push("Room capacity is insufficient.");
  if (end > 1440 || s.start < 0) why.push("Outside the event day.");
  if (!speaker || s.start < speaker.start || end > speaker.end)
    why.push("Speaker is unavailable.");
  const needs = new Set([
    ...s.requires,
    ...commitments
      .filter((r) => r.session === s.id && r.status === "Confirmed")
      .map((r) => r.facility),
  ]);
  const available = supplied(p, s);
  for (const f of needs)
    if (!available.includes(f)) why.push(f + " is unconfirmed.");
  for (const id of s.resources) {
    const r = byId(p.resources, id);
    if (!r || s.start < r.start || end > r.end)
      why.push((r?.name || "Service") + " is unavailable.");
  }
  for (const b of p.blocks) {
    const affected =
      b.target === "rooms"
        ? s.room === b.targetId
        : b.target === "speakers"
          ? s.speaker === b.targetId
          : s.resources.includes(b.targetId);
    if (affected && overlap(s.start, end, b.start, b.end)) why.push(b.reason);
  }
  for (const other of p.sessions) {
    if (
      other.id === s.id ||
      !overlap(s.start, end, other.start, other.start + other.duration)
    )
      continue;
    if (other.room === s.room) why.push("Room booked for " + other.title + ".");
    if (other.speaker === s.speaker)
      why.push("Speaker booked for " + other.title + ".");
    if (other.resources.some((r) => s.resources.includes(r)))
      why.push("Shared service booked for " + other.title + ".");
  }
  return [...new Set(why)];
}
export function candidates(p, s, requests = []) {
  const startTimes = new Set([
    s.start,
    0,
    1440 - s.duration,
    ...p.blocks.map((b) => b.end),
    ...p.blocks.map((b) => b.start - s.duration),
    ...p.sessions.map((x) => x.start + x.duration),
    ...p.sessions.map((x) => x.start - s.duration),
    ...p.resources.map((r) => r.start),
    ...p.resources.map((r) => r.end - s.duration),
    ...p.speakers.filter((x) => x.id === s.speaker).map((x) => x.start),
    ...p.speakers
      .filter((x) => x.id === s.speaker)
      .map((x) => x.end - s.duration),
  ]);
  for (
    let t = Math.max(0, s.start - 120);
    t <= Math.min(1440 - s.duration, s.start + 240);
    t += 15
  )
    startTimes.add(t);
  const needs = [
    ...s.requires,
    ...requests
      .filter((r) => r.session === s.id && r.status === "Confirmed")
      .map((r) => r.facility),
  ];
  const valid = [],
    invalid = [];
  const orderedTimes = [...startTimes].sort(
    (a, b) => Math.abs(a - s.start) - Math.abs(b - s.start) || a - b,
  );
  for (const start of orderedTimes) {
    if (start < 0 || start + s.duration > 1440) continue;
    if (
      valid.length === 5 &&
      invalid.length === 3 &&
      Math.abs(start - s.start) >
        Math.max(valid.at(-1).cost, invalid.at(-1).cost)
    )
      break;
    const availableServices = p.resources.filter((r) =>
      serviceAvailable(p, { ...s, start }, r),
    );
    for (const room of p.rooms) {
      const base = { ...s, room: room.id, start };

      const booked = availableServices.filter(
        (r) =>
          s.resources.includes(r.id) && !room.facilities.includes(r.facility),
      );
      // Each service supplies one facility. Choose an available booking for each missing facility.
      const bookedFacilities = s.resources
        .map((id) => byId(p.resources, id)?.facility)
        .filter(Boolean);
      let retainedBookings = true;
      for (const facility of new Set([...needs, ...bookedFacilities])) {
        if (
          room.facilities.includes(facility) ||
          booked.some((r) => r.facility === facility)
        )
          continue;
        const replacement = availableServices.find(
          (r) => r.facility === facility,
        );
        if (replacement) booked.push(replacement);
        else if (bookedFacilities.includes(facility)) retainedBookings = false;
      }
      const sets = retainedBookings
        ? [s.resources, booked.map((r) => r.id)]
        : [s.resources];
      const seen = new Set();
      for (const resources of sets) {
        const key = [...resources].sort().join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        const change = { ...base, resources };
        if (
          start === s.start &&
          room.id === s.room &&
          JSON.stringify(resources) === JSON.stringify(s.resources)
        )
          continue;
        const cost =
          Math.abs(start - s.start) +
          (room.id === s.room ? 0 : 5) +
          (resources.join() === s.resources.join() ? 0 : 3);
        if (
          valid.length === 5 &&
          invalid.length === 3 &&
          cost > Math.max(valid.at(-1).cost, invalid.at(-1).cost)
        )
          continue;
        const reasons = issues(p, change, requests);
        const group = reasons.length ? invalid : valid,
          max = reasons.length ? 3 : 5;
        group.push({ change, reasons, cost });
        group.sort(
          (a, b) => a.cost - b.cost || a.change.start - b.change.start,
        );
        if (group.length > max) group.pop();
      }
    }
  }
  return { valid, invalid };
}
export function fit(p, s, prefs) {
  const features = supplied(p, s),
    missing = prefs.required.filter((f) => !features.includes(f));
  const words = [s.track, s.title, s.description, s.format]
    .join(" ")
    .toLowerCase();
  const interests = prefs.interests.filter((v) =>
    words.includes(v.toLowerCase()),
  );
  const reasons = [
    ...missing.map((f) => f + " is unconfirmed."),
    ...issues(p, s),
  ];
  if (s.start < prefs.from || s.start + s.duration > prefs.until)
    reasons.push("Outside your available hours.");
  return {
    reasons: [...new Set(reasons)],
    interests,
    score:
      1 +
      interests.length * 4 +
      prefs.preferred.filter((f) => features.includes(f)).length * 2,
  };
}
// Weighted interval scheduling, with requested transition time between every two sessions.
export function itinerary(p, prefs, exclude = []) {
  const rows = p.sessions
    .filter((s) => !exclude.includes(s.id))
    .map((s) => ({ s, ...fit(p, s, prefs) }))
    .filter((x) => !x.reasons.length)
    .sort(
      (a, b) =>
        a.s.start + a.s.duration - b.s.start - b.s.duration ||
        a.s.id.localeCompare(b.s.id),
    );
  const best = [{ value: 0, ids: [] }];
  rows.forEach(({ s, score }, i) => {
    let j = i;
    while (
      j > 0 &&
      rows[j - 1].s.start + rows[j - 1].s.duration + prefs.gap > s.start
    )
      j--;
    const take = { value: best[j].value + score, ids: [...best[j].ids, s.id] };
    best.push(take.value > best[i].value ? take : best[i]);
  });
  return best.at(-1).ids;
}
export function emptyProgramme() {
  return {
    rooms: [],
    speakers: [],
    resources: [],
    sessions: [],
    blocks: [],
    updates: [],
    version: 0,
  };
}
