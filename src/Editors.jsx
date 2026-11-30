import React, { useState } from "react";
import { Field, Modal, Submit, Chips, ErrorBox, useTask } from "./ui";
import { tm, mins, uid, schemas, facilities, issues, byId } from "./domain";
import {
  editProgramme,
  sendRequest,
  createEvent,
  join,
  updateEventDetails,
} from "./backend";
export const singular = {
  rooms: "room",
  speakers: "speaker",
  resources: "service",
  sessions: "session",
  blocks: "unavailable window",
};
export function EntityEditor({ type, existing, p, event, close }) {
  const record = existing || {},
    [checks, setChecks] = useState(record.facilities || record.requires || []),
    [services, setServices] = useState(record.resources || []),
    [target, setTarget] = useState(record.target || "rooms"),
    t = useTask(),
    [version] = useState(p.version);
  const input = (key, title, opts = {}) => (
    <Field label={title}>
      <input
        required={!opts.optional}
        name={key}
        type={opts.type || "text"}
        defaultValue={record[key] ?? opts.value ?? ""}
        min={opts.min}
        max={opts.max}
        maxLength={opts.maxLength || 120}
      />
    </Field>
  );
  const time = (key, title, def) => (
    <Field label={title}>
      <input
        type="time"
        required
        name={key}
        defaultValue={tm(Math.min(record[key] ?? def, 1439))}
      />
    </Field>
  );
  const select = (key, title, items) => (
    <Field label={title}>
      <select
        name={key}
        required
        defaultValue={record[key] || items[0]?.id || ""}
      >
        {items.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name || x.title}
          </option>
        ))}
      </select>
    </Field>
  );
  const submit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    t.run(async () => {
      let v = { ...data, id: record.id || uid() };
      for (const k of ["start", "end"]) if (k in v) v[k] = mins(v[k]);
      for (const k of ["capacity", "duration", "audience"])
        if (k in v) v[k] = Number(v[k]);
      if (type === "rooms") v.facilities = checks;
      if (type === "sessions") {
        v.requires = checks;
        v.resources = services;
      }
      if (type === "blocks") v.target = target;
      v = schemas[type].parse(v);
      await editProgramme(
        event,
        version,
        (next, requests) => {
          next[type] = [...next[type].filter((x) => x.id !== v.id), v];
          if (type === "sessions") {
            const invalid = issues(next, v, requests);
            if (invalid.length) throw Error(invalid.join(" "));
          }
          return next;
        },
        (existing ? "Updated " : "Added ") +
          singular[type] +
          " · " +
          (v.name || v.title || v.reason),
        existing ? {} : { insert: { collection: type, id: v.id } },
      );
      close();
    });
  };
  return (
    <Modal title={(existing ? "Edit " : "Add ") + singular[type]} close={close}>
      <form onSubmit={submit}>
        {["rooms", "speakers", "resources"].includes(type) &&
          input("name", "Name")}
        {type === "rooms" && (
          <>
            {input("location", "Location", { maxLength: 160 })}
            {input("capacity", "Capacity", {
              type: "number",
              min: 1,
              max: 100000,
              value: 50,
            })}
            <Chips
              label="Confirmed facilities"
              choices={facilities}
              value={checks}
              set={setChecks}
            />
          </>
        )}
        {type === "resources" && (
          <>
            {input("provider", "Service provider")}
            <Field label="Facility supplied">
              <select name="facility" defaultValue={record.facility}>
                {facilities.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </Field>
          </>
        )}
        {["speakers", "resources"].includes(type) && (
          <div className="formGrid">
            {time("start", "Available from", 540)}
            {time("end", "Available until", 1020)}
          </div>
        )}
        {type === "sessions" && (
          <>
            {input("title", "Session title")}
            <Field label="Description">
              <textarea
                name="description"
                maxLength={1200}
                defaultValue={record.description}
              />
            </Field>
            <div className="formGrid">
              {input("track", "Track", { value: "General" })}
              {input("format", "Format", { value: "Talk" })}
            </div>
            <div className="formGrid">
              {select("speaker", "Speaker", p.speakers)}
              {select("room", "Room", p.rooms)}
            </div>
            <div className="formGrid">
              {time("start", "Start time", 540)}
              {input("duration", "Duration (minutes)", {
                type: "number",
                min: 5,
                max: 720,
                value: 45,
              })}
              {input("audience", "Expected attendance", {
                type: "number",
                min: 1,
                max: 100000,
                value: 25,
              })}
            </div>
            <Chips
              label="Required facilities"
              choices={facilities}
              value={checks}
              set={setChecks}
            />
            <fieldset className="chips">
              <legend>Book services</legend>
              <div>
                {p.resources.length ? (
                  p.resources.map((r) => (
                    <label key={r.id}>
                      <input
                        type="checkbox"
                        checked={services.includes(r.id)}
                        onChange={() =>
                          setServices(
                            services.includes(r.id)
                              ? services.filter((v) => v !== r.id)
                              : [...services, r.id],
                          )
                        }
                      />
                      {r.name}
                    </label>
                  ))
                ) : (
                  <small>No services configured.</small>
                )}
              </div>
            </fieldset>
          </>
        )}
        {type === "blocks" && (
          <>
            <Field label="Affected record type">
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              >
                {["rooms", "speakers", "resources"].map((k) => (
                  <option value={k} key={k}>
                    {singular[k]}
                  </option>
                ))}
              </select>
            </Field>
            {select("targetId", "Affected record", p[target])}
            <div className="formGrid">
              {time("start", "Unavailable from", 660)}
              {time("end", "Unavailable until", 720)}
            </div>
            {input("reason", "Operational reason")}
          </>
        )}
        <ErrorBox error={t.error} />
        <Submit busy={t.busy}>
          {type === "sessions"
            ? "Validate and publish"
            : "Save " + singular[type]}
        </Submit>
      </form>
    </Modal>
  );
}
export function RequestForm({ event, p, existing, session, close }) {
  const t = useTask();
  return (
    <Modal
      title={existing ? "Edit accommodation" : "Request an accommodation"}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          t.run(async () => {
            await sendRequest(
              event,
              f.get("session"),
              f.get("facility"),
              existing?.id,
            );
            close();
          });
        }}
      >
        <p className="intro">
          The event organizers will receive your account reference, the selected
          session and the facility you choose.
        </p>
        <Field label="Session">
          <select
            name="session"
            defaultValue={existing?.session || session || p.sessions[0]?.id}
            required
          >
            {p.sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Requested facility">
          <select name="facility" defaultValue={existing?.facility}>
            {facilities.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </Field>
        <ErrorBox error={t.error} />
        <Submit busy={t.busy}>Share request with organizers</Submit>
      </form>
    </Modal>
  );
}
export function EventForm({ orgs = [], open, close, event, existing }) {
  const t = useTask(),
    [org, setOrg] = useState("");
  return (
    <Modal
      title={existing ? "Edit event details" : "Create an event"}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          if (existing) {
            t.run(async () => {
              await updateEventDetails(event, f);
              close();
            });
            return;
          }
          t.run(async () =>
            open(
              await createEvent(
                {
                  ...f,
                  organization: org ? byId(orgs, org).name : f.organization,
                },
                false,
                org,
              ),
            ),
          );
        }}
      >
        {!existing && (
          <p className="intro">
            Start with one event day. Add rooms and speakers, then publish your
            first session.
          </p>
        )}
        {orgs.length > 0 && (
          <Field label="Workspace">
            <select value={org} onChange={(e) => setOrg(e.target.value)}>
              <option value="">Create an organization</option>
              {orgs.map((o) => (
                <option value={o.id} key={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {!org && !existing && (
          <Field label="Organization">
            <input required name="organization" maxLength={100} />
          </Field>
        )}
        <Field label="Event name">
          <input
            required
            name="title"
            defaultValue={existing?.title}
            maxLength={120}
          />
        </Field>
        <div className="formGrid">
          <Field label="Event date">
            <input
              required
              type="date"
              name="date"
              defaultValue={existing?.date}
              min="2000-01-01"
              max="2199-12-31"
            />
          </Field>
          <Field label="Venue and city">
            <input
              required
              name="venue"
              defaultValue={existing?.venue}
              maxLength={120}
            />
          </Field>
        </div>
        <Field label="Event description">
          <textarea
            name="description"
            defaultValue={existing?.description}
            maxLength={500}
          />
        </Field>
        <ErrorBox error={t.error} />
        <Submit busy={t.busy}>
          {existing ? "Save event details" : "Create workspace"}
        </Submit>
      </form>
    </Modal>
  );
}
export function JoinForm({ code, open, close }) {
  const t = useTask();
  return (
    <Modal title="Join an event" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          t.run(async () =>
            open(await join(f.get("code").trim(), f.get("name").trim())),
          );
        }}
      >
        <Field label="Invitation code">
          <input name="code" required defaultValue={code} maxLength={80} />
        </Field>
        <Field
          label="Your display name"
          hint="Visible to the event organizers."
        >
          <input name="name" required maxLength={80} />
        </Field>
        <ErrorBox error={t.error} />
        <Submit busy={t.busy}>Join event</Submit>
      </form>
    </Modal>
  );
}
