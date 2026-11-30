import { initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import {
  getAuth,
  initializeAuth,
  browserSessionPersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  sendPasswordResetEmail,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  collection,
  query,
  where,
  onSnapshot,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  deleteField,
  runTransaction,
  writeBatch,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import {
  uid,
  emptyProgramme,
  validateProgramme,
  issues,
  byId,
  facilityEvidence,
} from "./domain";
import { sampleMeta, sampleProgramme } from "./sample";
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
export const config = local
  ? {
      projectId: "demo-openseat",
      apiKey: "demo-emulator",
      appId: "1:123:web:example",
      authDomain: "localhost",
    }
  : await (async () => {
      const r = await fetch("/__/firebase/init.json");
      if (!r.ok) throw Error("Firebase configuration unavailable.");
      return r.json();
    })();
const pass = new URLSearchParams(location.search).get("pass");
if (pass && /^[a-zA-Z0-9_-]{16,80}$/.test(pass))
  sessionStorage.setItem("openseat-pass", pass);
export const passEvent = sessionStorage.getItem("openseat-pass");
export const app = passEvent
  ? initializeApp(config, "participant-" + passEvent)
  : initializeApp(config);
if (!local && import.meta.env.VITE_APP_CHECK_SITE_KEY)
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(
      import.meta.env.VITE_APP_CHECK_SITE_KEY,
    ),
    isTokenAutoRefreshEnabled: true,
  });
export const auth = passEvent
    ? initializeAuth(app, { persistence: browserSessionPersistence })
    : getAuth(app),
  db = getFirestore(app);
if (local) {
  connectAuthEmulator(auth, "http://127.0.0.1:9399", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8380);
}
export const signIn = (e, p) => signInWithEmailAndPassword(auth, e, p);
export const register = (e, p) =>
  auth.currentUser?.isAnonymous
    ? linkWithCredential(auth.currentUser, EmailAuthProvider.credential(e, p))
    : createUserWithEmailAndPassword(auth, e, p);
export const guest = () => auth.currentUser || signInAnonymously(auth);
export const reset = (e) => sendPasswordResetEmail(auth, e);
export async function logout() {
  const user = auth.currentUser;
  await signOut(auth);
  if (user)
    for (const k of Object.keys(localStorage))
      if (k.startsWith("seat:" + user.uid + ":")) localStorage.removeItem(k);
}
const eref = (e, ...p) => doc(db, "events", e, ...p);
const prog = (e) => eref(e, "shared", "programme");
export const profileKey = (e, k) =>
  "seat:" + auth.currentUser.uid + ":" + e + ":" + k;
export function readLocal(e, k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(profileKey(e, k))) ?? fallback;
  } catch {
    return fallback;
  }
}
export function saveLocal(e, k, v) {
  localStorage.setItem(profileKey(e, k), JSON.stringify(v));
}
export const watchRows = (q, cb, fail) =>
  onSnapshot(
    q,
    (s) => cb(s.docs.map((x) => ({ ...x.data(), id: x.id }))),
    fail,
  );
export const watchIndex = (u, cb, fail) =>
  watchRows(collection(db, "accounts", u, "events"), cb, fail);
export const watchDirectory = (cb, fail) =>
  watchRows(query(collection(db, "directory"), limit(100)), cb, fail);
export const watchOrgs = (u, cb, fail) =>
  watchRows(query(collection(db, "orgs"), where("owner", "==", u)), cb, fail);
export const watchMember = (e, u, cb, fail) =>
  onSnapshot(eref(e, "members", u), (s) => cb(s.data()), fail);
export const watchTeam = (e, cb, fail) =>
  watchRows(collection(db, "events", e, "members"), cb, fail);
export const watchEvent = (e, cb, fail) =>
  onSnapshot(eref(e), (s) => cb(s.data()), fail);
export const watchProgramme = (e, cb, fail) =>
  onSnapshot(
    prog(e),
    (s) => {
      if (!s.exists()) return;
      const programme = s.data();
      try {
        validateProgramme(programme);
      } catch {
        fail(
          new Error(
            "This programme contains invalid records. Contact the event organizer.",
          ),
        );
        return;
      }
      cb(programme);
    },
    fail,
  );
export function watchScoped(e, path, all, cb, fail) {
  const ref = collection(db, "events", e, path);
  return watchRows(
    all ? ref : query(ref, where("uid", "==", auth.currentUser.uid)),
    cb,
    fail,
  );
}
export async function createEvent(data, sample = false, existingOrg = "") {
  const u = auth.currentUser.uid,
    e = uid(),
    orgId = existingOrg || uid(),
    batch = writeBatch(db);
  const meta = { ...(sample ? sampleMeta : data), orgId, sample, owner: u };
  if (!existingOrg)
    batch.set(doc(db, "orgs", orgId), { owner: u, name: meta.organization });
  batch.set(eref(e), meta);
  batch.set(prog(e), sample ? sampleProgramme() : emptyProgramme());
  batch.set(eref(e, "members", u), {
    role: "owner",
    name: sample ? "Sample organizer" : "Event owner",
  });
  batch.set(doc(db, "accounts", u, "events", e), { title: meta.title });
  await batch.commit();
  return e;
}
export async function join(e, name) {
  if (!/^[a-zA-Z0-9_-]{16,80}$/.test(e))
    throw Error("Enter the full invitation code.");
  const u = auth.currentUser.uid,
    ref = eref(e, "members", u);
  await runTransaction(db, async (tx) => {
    const m = await tx.get(ref);
    if (m.exists()) {
      if (m.data().role === "removed")
        throw Error("Access was removed. Contact the event owner.");
      return;
    }
    tx.set(ref, { name, role: "attendee" });
  });
  const event = await getDoc(eref(e));
  await setDoc(doc(db, "accounts", u, "events", e), {
    title: event.data().title,
  });
  return e;
}
export const setRole = (e, u, role) =>
  updateDoc(eref(e, "members", u), { role });
export async function listEvent(e, meta, on) {
  const ref = doc(db, "directory", e);
  if (!on) return deleteDoc(ref);
  const { title, date, description, organization, venue } = meta;
  await setDoc(ref, { title, date, description, organization, venue });
}
export const sendMessage = (e, text) =>
  addDoc(collection(db, "events", e, "messages"), {
    uid: auth.currentUser.uid,
    text,
    time: serverTimestamp(),
  });
export function sendRequest(e, session, facility, id = uid()) {
  const userId = auth.currentUser.uid;
  return runTransaction(db, async (tx) => {
    const programme = (await tx.get(prog(e))).data();
    const sessionIndex = programme.sessions.findIndex((s) => s.id === session);
    if (sessionIndex < 0)
      throw Error(
        "This session is no longer available. Choose another session.",
      );
    tx.set(eref(e, "requests", id), {
      uid: userId,
      session,
      sessionIndex,
      facility,
      status: "Requested",
    });
  });
}
export const withdraw = (e, id) => deleteDoc(eref(e, "requests", id));
export async function editProgramme(
  e,
  version,
  change,
  note,
  { decision, insert } = {},
) {
  const requests = (
    await getDocs(
      query(
        collection(db, "events", e, "requests"),
        where("status", "==", "Confirmed"),
      ),
    )
  ).docs.map((d) => d.data());
  await runTransaction(db, async (tx) => {
    const ref = prog(e),
      p = (await tx.get(ref)).data();
    // Rebuild independent insertions against the latest revision. Existing records
    // and decisions always require the revision the organizer actually reviewed.
    if (
      (insert && byId(p[insert.collection], insert.id)) ||
      (!insert && p.version !== version)
    )
      throw Error(
        "The programme changed. Review the latest version and try again.",
      );
    if (decision) {
      const r = await tx.get(eref(e, "requests", decision.id));
      if (
        !r.exists() ||
        JSON.stringify([
          r.data().session,
          r.data().facility,
          r.data().status,
        ]) !==
          JSON.stringify([decision.session, decision.facility, decision.status])
      )
        throw Error("This request changed. Review it again.");
      let changeStatus = { status: decision.next, evidence: deleteField() };
      if (decision.next === "Confirmed") {
        const session = byId(p.sessions, decision.session);
        if (
          !session ||
          issues(p, session, [
            ...requests,
            { ...decision, status: "Confirmed" },
          ]).length
        )
          throw Error(
            "The schedule cannot deliver this request yet. Update the room or service first.",
          );
        const evidence = facilityEvidence(p, session, decision.facility);
        if (!evidence)
          throw Error("This facility has no current room or service coverage.");
        changeStatus = {
          status: decision.next,
          sessionIndex: p.sessions.indexOf(session),
          evidence,
        };
      }
      tx.update(r.ref, changeStatus);
    }
    const next = change(structuredClone(p), requests);
    validateProgramme(next);
    if (note)
      next.updates = [
        { text: note.slice(0, 350), at: Date.now() },
        ...p.updates,
      ].slice(0, 80);
    tx.set(ref, { ...next, version: p.version + 1 });
  });
}

export function watchAssignments(e, all, cb, fail) {
  const ref = collection(db, "events", e, "serviceAssignments");
  return watchRows(
    all ? ref : query(ref, where("providerUid", "==", auth.currentUser.uid)),
    cb,
    fail,
  );
}
export const assignService = (e, r, providerUid) =>
  setDoc(eref(e, "serviceAssignments", r.id), {
    providerUid,
    start: r.start,
    end: r.end,
    state: "Assigned",
  });
export const proposeService = (e, id, start, end) =>
  updateDoc(eref(e, "serviceAssignments", id), {
    start,
    end,
    state: "Proposed",
  });
export async function acceptService(e, a) {
  await runTransaction(db, async (tx) => {
    const target = eref(e, "serviceAssignments", a.id),
      current = (await tx.get(target)).data(),
      schedule = (await tx.get(prog(e))).data();
    if (
      !current ||
      current.state !== "Proposed" ||
      current.start !== a.start ||
      current.end !== a.end ||
      current.providerUid !== a.providerUid
    )
      throw Error("The provider window changed. Review the latest proposal.");
    const item = byId(schedule.resources, a.id);
    if (!item) throw Error("The service no longer exists.");
    item.start = a.start;
    item.end = a.end;
    validateProgramme(schedule);
    tx.update(target, {
      state: "Accepted",
      serviceIndex: schedule.resources.indexOf(item),
    });
    tx.set(prog(e), {
      ...schedule,
      version: schedule.version + 1,
      updates: [
        { text: "Service hours updated · " + item.name, at: Date.now() },
        ...schedule.updates,
      ].slice(0, 80),
    });
  });
}

export async function updateEventDetails(e, details) {
  const user = auth.currentUser.uid;
  await runTransaction(db, async (tx) => {
    const ref = eref(e),
      listing = doc(db, "directory", e);
    const [current, publicListing] = await Promise.all([
      tx.get(ref),
      tx.get(listing),
    ]);
    const { title, date, venue, description } = details;
    const fields = { title, date, venue, description };
    tx.update(ref, fields);
    tx.set(doc(db, "accounts", user, "events", e), { title });
    if (publicListing.exists())
      tx.set(listing, { ...fields, organization: current.data().organization });
  });
}
