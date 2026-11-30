import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import { sampleProgramme } from "../src/sample.js";
let env;
const db = (u) => env.authenticatedContext(u).firestore();
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-openseat",
    firestore: {
      host: "127.0.0.1",
      port: 8380,
      rules: await readFile("firestore.rules", "utf8"),
    },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore(),
      batch = writeBatch(d);
    for (const [key, value] of Object.entries({
      "events/example": { owner: "owner" },
      "events/example/members/owner": { name: "Owner", role: "owner" },
      "events/example/members/a": { name: "A", role: "attendee" },
      "events/example/members/p": { name: "P", role: "provider" },
      "events/example/shared/programme": sampleProgramme(),
      "events/example/requests/r": {
        uid: "a",
        facility: "Live captions",
        session: "robots",
        status: "Requested",
      },
    }))
      batch.set(doc(d, key), value);
    await batch.commit();
  });
});
after(() => env.cleanup());
test("outsider and unauthenticated clients cannot read a private programme", async () => {
  for (const d of [db("other"), env.unauthenticatedContext().firestore()])
    await assertFails(getDoc(doc(d, "events/example/shared/programme")));
});
test("member reads own request; provider cannot read attendee requests", async () => {
  await assertSucceeds(getDoc(doc(db("a"), "events/example/requests/r")));
  await assertFails(getDoc(doc(db("p"), "events/example/requests/r")));
});
test("attendee cannot elevate their role, publish or confirm a request", async () => {
  const d = db("a");
  await assertFails(
    updateDoc(doc(d, "events/example/members/a"), { role: "organizer" }),
  );
  await assertFails(
    updateDoc(doc(d, "events/example/shared/programme"), { version: 1 }),
  );
  await assertFails(
    updateDoc(doc(d, "events/example/requests/r"), { status: "Confirmed" }),
  );
});
test("sharing contract rejects extra personal text fields and another identity", async () => {
  const d = db("a"),
    v = {
      uid: "a",
      facility: "Live captions",
      session: "robots",
      status: "Requested",
    };
  await assertFails(
    setDoc(doc(d, "events/example/requests/no"), { ...v, note: "private" }),
  );
  await assertFails(
    setDoc(doc(d, "events/example/requests/no"), { ...v, uid: "p" }),
  );
});
test("only owner manages roles and removal prevents self-rejoining", async () => {
  const d = db("owner");
  await assertSucceeds(
    updateDoc(doc(d, "events/example/members/p"), { role: "removed" }),
  );
  await assertFails(getDoc(doc(db("p"), "events/example/shared/programme")));
  await assertFails(
    setDoc(doc(db("p"), "events/example/members/p"), {
      name: "P",
      role: "attendee",
    }),
  );
  await assertSucceeds(
    updateDoc(doc(d, "events/example/members/p"), { role: "provider" }),
  );
});
test("request decision must advance programme revision atomically", async () => {
  const d = db("owner");
  await assertFails(
    updateDoc(doc(d, "events/example/requests/r"), { status: "Confirmed" }),
  );
  const batch = writeBatch(d);
  batch.update(doc(d, "events/example/shared/programme"), { version: 1 });
  batch.update(doc(d, "events/example/requests/r"), {
    status: "Confirmed",
    sessionIndex: 3,
    evidence: { roomIndex: 1, serviceIndex: 0 },
  });
  await assertSucceeds(batch.commit());
  await assertFails(deleteDoc(doc(db("p"), "events/example/requests/r")));
  await assertSucceeds(deleteDoc(doc(db("a"), "events/example/requests/r")));
});

test("only an assigned provider can propose hours and organizers accept them", async () => {
  const path = "events/example/serviceAssignments/caption";
  await assertSucceeds(
    setDoc(doc(db("owner"), path), {
      providerUid: "p",
      start: 540,
      end: 780,
      state: "Assigned",
    }),
  );
  await assertFails(getDoc(doc(db("a"), path)));
  await assertSucceeds(
    updateDoc(doc(db("p"), path), { end: 840, state: "Proposed" }),
  );
  await assertFails(updateDoc(doc(db("p"), path), { state: "Accepted" }));
  await assertFails(
    updateDoc(doc(db("p"), path), { start: 900, end: 780, state: "Proposed" }),
  );
  const owner = db("owner");
  await assertFails(updateDoc(doc(owner, path), { state: "Accepted" }));
  const ref = doc(owner, "events/example/shared/programme");
  const current = (await getDoc(ref)).data();
  const batch = writeBatch(owner);
  batch.update(ref, {
    version: current.version + 1,
    resources: current.resources.map((r) =>
      r.id === "caption" ? { ...r, end: 840 } : r,
    ),
  });
  batch.update(doc(owner, path), { state: "Accepted", serviceIndex: 0 });
  await assertSucceeds(batch.commit());
});

test("a request identifies its actual published session, including after programme reorder", async () => {
  const d = db("a"),
    ref = doc(d, "events/example/requests/real-session");
  const request = {
    uid: "a",
    session: "robots",
    sessionIndex: 3,
    facility: "Quiet space",
    status: "Requested",
  };
  await assertSucceeds(setDoc(ref, request));
  await assertFails(setDoc(ref, { ...request, session: "missing" }));
  await assertFails(setDoc(ref, { ...request, sessionIndex: 1 }));
  await assertFails(
    setDoc(ref, { ...request, note: "Extra private information" }),
  );
});

test("confirming requires a matching room facility or a booked service covering the session", async () => {
  const d = db("owner"),
    prog = doc(d, "events/example/shared/programme");
  const version = (await getDoc(prog)).data().version;
  for (const evidence of [
    { roomIndex: 1, serviceIndex: -1 },
    { roomIndex: 3, serviceIndex: -1 },
    { roomIndex: 1, serviceIndex: 0 },
  ]) {
    const b = writeBatch(d);
    b.update(prog, { version: version + 1 });
    b.update(doc(d, "events/example/requests/real-session"), {
      status: "Confirmed",
      sessionIndex: 3,
      evidence,
    });
    await assertFails(b.commit());
  }
});
