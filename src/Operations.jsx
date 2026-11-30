import React, { useMemo, useState } from "react";
import {
  Wrench,
  TriangleAlert,
  CheckCheck,
  ArrowRight,
  Plus,
  Cloud,
  Inbox,
  MapPinned,
  Users,
  ClipboardList,
  Pencil,
  Check,
  Clock3,
  ChevronRight,
} from "lucide-react";
import {
  Modal,
  Submit,
  Field,
  Empty,
  ErrorBox,
  useTask,
  LinkButton,
} from "./ui";
import { issues, candidates, tm, byId, uid, schemas } from "./domain";
import { editProgramme, sendMessage, setRole, listEvent } from "./backend";
import { EntityEditor, EventForm, singular } from "./Editors";
import { interpretShared, sharedContext } from "./intelligence";
import { Services } from "./Services";
import { sampleMessage } from "./sample";
export function Resolution({ event, p, session, requests, close }) {
  const [version] = useState(p.version),
    [selected, setSelected] = useState(0),
    t = useTask(),
    opts = useMemo(
      () => candidates(p, session, requests),
      [p, session, requests],
    ),
    room = (id) => byId(p.rooms, id)?.name;
  const publish = () =>
    t.run(async () => {
      const s = opts.valid[selected]?.change;
      if (!s) throw Error("Select a feasible option.");
      await editProgramme(
        event,
        version,
        (next, confirmed) => {
          const problems = issues(next, s, confirmed);
          if (problems.length) throw Error(problems.join(" "));
          next.sessions = next.sessions.map((x) => (x.id === s.id ? s : x));
          return next;
        },
        s.title +
          " moved from " +
          room(session.room) +
          " at " +
          tm(session.start) +
          " to " +
          room(s.room) +
          " at " +
          tm(s.start) +
          ".",
      );
      close();
    });
  return (
    <Modal title="Compare schedule changes" close={close} wide>
      <div className="inset">
        <small>Currently scheduled</small>
        <h3>{session.title}</h3>
        <p>
          {tm(session.start)} – {tm(session.start + session.duration)} ·{" "}
          {room(session.room)}
        </p>
      </div>
      <h3>Feasible alternatives</h3>
      {opts.valid.length ? (
        <fieldset className="choices">
          <legend className="sr">Select a schedule change</legend>
          {opts.valid.map(({ change: s }, i) => (
            <label key={i}>
              <input
                type="radio"
                checked={i === selected}
                onChange={() => setSelected(i)}
              />
              <span>
                <strong>{room(s.room)}</strong>
                <small>
                  {tm(s.start)} – {tm(s.start + s.duration)} ·{" "}
                  {s.resources
                    .map((id) => byId(p.resources, id)?.name)
                    .join(", ") || "Room facilities"}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <p>
          No feasible option in the search window. Adjust service coverage, room
          capacity or speaker hours.
        </p>
      )}
      {!!opts.invalid.length && (
        <details>
          <summary>Why other options failed</summary>
          {opts.invalid.map(({ change: s, reasons }, i) => (
            <p key={i}>
              <strong>
                {room(s.room)} · {tm(s.start)}
              </strong>
              <br />
              {reasons.join(" ")}
            </p>
          ))}
        </details>
      )}
      <ErrorBox error={t.error} />
      <button
        className="primary"
        disabled={t.busy || !opts.valid.length || p.version !== version}
        onClick={publish}
      >
        Publish selected change
      </button>
      {p.version !== version && (
        <p role="alert">Programme changed. Close and compare again.</p>
      )}
    </Modal>
  );
}
export function Interpret({ event, p, message, close }) {
  const [draft, setDraft] = useState(null),
    [chosen, choose] = useState([]),
    [base] = useState(p.version),
    t = useTask();
  const read = () =>
    t.run(async () => {
      const res = await interpretShared(message.text, p);
      setDraft(res);
      choose(res.blocks.map(() => false));
    });
  return (
    <Modal title="Interpret operational update" close={close} wide>
      <p className="intro">
        Cloud Gemini receives the message below and the shared programme. Review
        its interpretation before applying any unavailable windows.
      </p>
      <blockquote>{message.text}</blockquote>
      <details>
        <summary>Inspect programme sent to Gemini</summary>
        <pre>{JSON.stringify(sharedContext(p), null, 2)}</pre>
      </details>
      {!draft && (
        <button className="primary" disabled={t.busy} onClick={read}>
          <Cloud size={16} />
          {t.busy ? "Interpreting…" : "Analyze in cloud"}
        </button>
      )}
      {draft && (
        <>
          <span className="tag">Firebase AI Logic · {draft.source}</span>
          <h3>Operational assessment</h3>
          <p>{draft.summary}</p>
          {draft.questions.length > 0 && (
            <>
              <h4>Confirm with the team</h4>
              <ul>
                {draft.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </>
          )}
          <fieldset className="choices">
            <legend>Unavailable windows to apply</legend>
            {draft.blocks.length ? (
              draft.blocks.map((b, i) => (
                <label key={i}>
                  <input
                    type="checkbox"
                    checked={chosen[i]}
                    onChange={() =>
                      choose(chosen.map((v, j) => (i === j ? !v : v)))
                    }
                  />
                  <span>
                    <strong>
                      {byId(p[b.target], b.targetId)?.name} · {tm(b.start)} –{" "}
                      {tm(b.end)}
                    </strong>
                    <small>{b.quote}</small>
                  </span>
                </label>
              ))
            ) : (
              <p>No confirmed unavailable windows in this message.</p>
            )}
          </fieldset>
          <button
            className="primary"
            disabled={!chosen.some(Boolean) || t.busy}
            onClick={() =>
              t.run(async () => {
                const blocks = draft.blocks
                  .filter((_, i) => chosen[i])
                  .map((b) => schemas.blocks.parse({ ...b, id: uid() }));
                await editProgramme(
                  event,
                  base,
                  (next) => {
                    next.blocks.push(...blocks);
                    return next;
                  },
                  "Availability updated · " +
                    blocks
                      .map((b) => byId(p[b.target], b.targetId)?.name)
                      .join(", "),
                );
                close();
              })
            }
          >
            Apply reviewed windows
          </button>
        </>
      )}
      <ErrorBox error={t.error} />
    </Modal>
  );
}
export function Operations({
  event,
  meta,
  p,
  requests,
  messages,
  canManage,
  team,
  role,
  listed,
  tab,
}) {
  const [editMeta, setEditMeta] = useState(false);
  const [editor, setEditor] = useState(null),
    [resolution, resolve] = useState(null),
    [message, inspect] = useState(null),
    [note, setNote] = useState(""),
    [kind, setKind] = useState("rooms"),
    [ack, setAck] = useState(""),
    t = useTask();
  const close = () => {
    setEditor(null);
    resolve(null);
    inspect(null);
  };
  const problems = p.sessions
    .map((s) => ({ s, why: issues(p, s, requests) }))
    .filter((x) => x.why.length);
  const decision = (r, next) =>
    t.run(async () => {
      await editProgramme(event, p.version, (n) => n, "", {
        decision: { ...r, next },
      });
      setAck("Request updated.");
    });
  const clear = (b) =>
    t.run(async () => {
      await editProgramme(
        event,
        p.version,
        (n) => ({ ...n, blocks: n.blocks.filter((x) => x.id !== b.id) }),
        "Availability restored · " + byId(p[b.target], b.targetId)?.name,
      );
      setAck("Window cleared.");
    });
  return (
    <>
      <ErrorBox error={t.error} />
      {ack && (
        <p role="status" className="success">
          {ack}
        </p>
      )}
      {tab === "Operations" && (
        <>
          <div className="sectHead">
            <div>
              <span className="sectionlabel">
                <Wrench size={15} /> Organizer desk
              </span>
              <h2>Operations</h2>
            </div>
            {canManage && (
              <button
                className="secondary"
                onClick={() => setEditor({ type: "blocks" })}
              >
                <Plus size={16} /> Unavailable window
              </button>
            )}
          </div>
          {canManage && (
            <section className="workSection">
              <h3>
                <TriangleAlert size={19} /> Schedule conflicts{" "}
                <span className="count">{problems.length}</span>
              </h3>
              {!problems.length ? (
                <div className="notice">
                  <CheckCheck size={20} />
                  <div>
                    <strong>Programme checks pass</strong>
                    <p>
                      Room, speaker, service and confirmed accommodation checks
                      are clear.
                    </p>
                  </div>
                </div>
              ) : (
                problems.map(({ s, why }) => (
                  <div className="conflict" key={s.id}>
                    <div>
                      <strong>{s.title}</strong>
                      <ul className="conflictReasons">
                        {why.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                    <button className="secondary" onClick={() => resolve(s)}>
                      Compare changes
                    </button>
                  </div>
                ))
              )}
            </section>
          )}
          <section className="workSection">
            <h3>
              <Inbox size={19} /> Operations inbox
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                t.run(async () => {
                  await sendMessage(event, note.trim());
                  setNote("");
                  setAck("Update sent to the organizer desk.");
                });
              }}
            >
              <Field
                label="Venue or service update"
                hint="Shared with organizers. Include the affected room or service and its availability."
              >
                <textarea
                  required
                  maxLength={2400}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                />
              </Field>
              <div className="inline">
                <Submit busy={t.busy}>Send update</Submit>
                {meta.sample && (
                  <button
                    type="button"
                    className="link"
                    onClick={() => setNote(sampleMessage)}
                  >
                    Use fictional venue message
                  </button>
                )}
              </div>
            </form>
            {messages
              .slice()
              .sort((a, b) => (b.time?.seconds || 0) - (a.time?.seconds || 0))
              .map((m) => (
                <article className="message" key={m.id}>
                  <p>{m.text}</p>
                  {canManage && (
                    <LinkButton onClick={() => inspect(m)}>
                      Review with Gemini
                    </LinkButton>
                  )}
                </article>
              ))}
          </section>
          {canManage && (
            <section className="workSection">
              <h3>
                <ClipboardList size={19} /> Accommodation desk
              </h3>
              {requests.length ? (
                requests.map((r) => (
                  <div className="record" key={r.id}>
                    <span>
                      <strong>{r.facility}</strong>
                      <small>
                        {byId(p.sessions, r.session)?.title ||
                          "Session removed"}{" "}
                        · {r.status}
                      </small>
                    </span>
                    <div className="inline">
                      {r.status !== "Confirmed" && (
                        <button
                          className="secondary"
                          disabled={t.busy}
                          onClick={() => decision(r, "Confirmed")}
                        >
                          Confirm
                        </button>
                      )}
                      {r.status !== "Needs review" && (
                        <button
                          className="plain"
                          disabled={t.busy}
                          onClick={() => decision(r, "Needs review")}
                        >
                          Needs review
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <Empty title="No shared requests">
                  Attendees can share a specific facility request from the
                  companion.
                </Empty>
              )}
            </section>
          )}
        </>
      )}
      {tab === "Venue & team" && (
        <>
          <div className="sectHead">
            <div>
              <span className="sectionlabel">
                <MapPinned size={15} /> Event setup
              </span>
              <h2>Venue & team</h2>
            </div>
            {role === "owner" && (
              <button className="secondary" onClick={() => setEditMeta(true)}>
                Edit event details
              </button>
            )}
          </div>
          <section className="workSection">
            <div className="filters">
              {Object.keys(singular).map((k) => (
                <button
                  key={k}
                  aria-pressed={k === kind}
                  onClick={() => setKind(k)}
                >
                  {
                    {
                      resources: "Services",
                      blocks: "Unavailable windows",
                      rooms: "Rooms",
                      sessions: "Sessions",
                      speakers: "Speakers",
                    }[k]
                  }
                </button>
              ))}
            </div>
            <div className="sectHead">
              <h3>
                {p[kind].length}{" "}
                {kind === "blocks"
                  ? "unavailable windows"
                  : kind === "resources"
                    ? "services"
                    : kind}
              </h3>
              <button
                className="secondary"
                disabled={
                  kind === "sessions" && (!p.rooms.length || !p.speakers.length)
                }
                onClick={() => setEditor({ type: kind })}
              >
                <Plus size={15} /> Add {singular[kind]}
              </button>
            </div>
            {kind === "sessions" && (!p.rooms.length || !p.speakers.length) && (
              <p>Add a room and a speaker before creating a session.</p>
            )}
            {p[kind].map((x) => (
              <div className="record" key={x.id}>
                <div>
                  <strong>{x.title || x.name || x.reason}</strong>
                  <small>
                    {kind === "rooms"
                      ? x.location +
                        " · " +
                        x.capacity +
                        " seats · " +
                        (x.facilities.join(", ") || "Facilities unconfirmed")
                      : kind === "blocks"
                        ? byId(p[x.target], x.targetId)?.name +
                          " · " +
                          tm(x.start) +
                          " – " +
                          tm(x.end)
                        : kind === "resources"
                          ? x.provider +
                            " · " +
                            x.facility +
                            " · " +
                            tm(x.start) +
                            " – " +
                            tm(x.end)
                          : tm(x.start) +
                            " – " +
                            tm(x.end ?? x.start + x.duration)}
                  </small>
                </div>
                <div className="inline">
                  {kind === "sessions" && (
                    <button className="link" onClick={() => resolve(x)}>
                      Compare changes
                    </button>
                  )}
                  <button
                    className="iconbtn"
                    aria-label={"Edit " + (x.name || x.title || x.reason)}
                    onClick={() => setEditor({ type: kind, existing: x })}
                  >
                    <Pencil size={15} />
                  </button>
                  {kind === "blocks" && (
                    <button
                      className="plain"
                      disabled={t.busy}
                      onClick={() => clear(x)}
                    >
                      Restore
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
          <section className="workSection">
            <h3>
              <Users size={19} /> Event access
            </h3>
            <Field
              label="Invitation code"
              hint="Anyone with this code can join as an attendee. Only the owner can assign a team role."
            >
              <input readOnly value={event} />
            </Field>
            <div className="inline">
              <button
                className="secondary"
                onClick={() =>
                  t.run(async () => {
                    await navigator.clipboard.writeText(
                      location.origin + "/?join=" + event,
                    );
                    setAck("Invitation link copied.");
                  })
                }
              >
                Copy invitation link
              </button>
              {meta.sample && (
                <a
                  className="secondary"
                  href={"/?pass=" + encodeURIComponent(event)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open participant pass
                </a>
              )}
              {role === "owner" && !meta.sample && (
                <button
                  className="secondary"
                  disabled={t.busy}
                  onClick={() => t.run(() => listEvent(event, meta, !listed))}
                >
                  {listed ? "Remove public listing" : "List in event discovery"}
                </button>
              )}
            </div>
            {team.map((u) => (
              <div className="record" key={u.id}>
                <strong>{u.name}</strong>
                {role === "owner" && u.role !== "owner" ? (
                  <select
                    aria-label={"Role for " + u.name}
                    value={u.role}
                    onChange={(e) => {
                      const r = e.target.value;
                      t.run(() => setRole(event, u.id, r));
                    }}
                  >
                    {["attendee", "provider", "organizer", "removed"].map(
                      (r) => (
                        <option key={r}>{r}</option>
                      ),
                    )}
                  </select>
                ) : (
                  <span>{u.role}</span>
                )}
              </div>
            ))}
          </section>
        </>
      )}
      {tab === "Operations" && (
        <Services event={event} p={p} team={team} manage={canManage} />
      )}
      {editMeta && (
        <EventForm
          existing={meta}
          event={event}
          close={() => setEditMeta(false)}
        />
      )}
      {editor && <EntityEditor {...editor} event={event} p={p} close={close} />}
      {resolution && (
        <Resolution
          event={event}
          p={p}
          session={resolution}
          requests={requests}
          close={close}
        />
      )}
      {message && (
        <Interpret event={event} p={p} message={message} close={close} />
      )}
    </>
  );
}
