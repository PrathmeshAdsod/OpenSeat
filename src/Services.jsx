import React, { useEffect, useState } from "react";
import { Cable } from "lucide-react";
import {
  watchAssignments,
  assignService,
  acceptService,
  proposeService,
} from "./backend";
import { byId, tm, mins } from "./domain";
import { Field, Submit, ErrorBox, useTask, friendly } from "./ui";
export function Services({ event, p, team, manage }) {
  const [assignments, setAssignments] = useState([]),
    t = useTask();
  useEffect(
    () =>
      watchAssignments(event, manage, setAssignments, (e) =>
        t.setError(friendly(e)),
      ),
    [event, manage],
  );
  const providers = team.filter((x) => x.role === "provider"),
    items = manage
      ? p.resources
      : p.resources.filter((r) => byId(assignments, r.id));
  if (!items.length) return null;
  return (
    <section className="workSection">
      <h3>
        <Cable size={18} /> Service commitments
      </h3>
      <p>
        {manage
          ? "Give a team member the provider role in Venue & team. Assign their service here and review proposed coverage."
          : "Propose your service hours for organizer approval."}
      </p>
      {items.map((r) => {
        const a = byId(assignments, r.id);
        return (
          <div className="serviceRow" key={r.id}>
            <strong>{r.name}</strong>
            <small>
              {r.facility} · Published {tm(r.start)} – {tm(r.end)}
            </small>
            {manage ? (
              <>
                <Field label={"Provider for " + r.name}>
                  <select
                    value={a?.providerUid || ""}
                    disabled={t.busy || !providers.length}
                    onChange={(e) =>
                      t.run(() => assignService(event, r, e.target.value))
                    }
                  >
                    <option value="" disabled>
                      {providers.length
                        ? "Choose provider"
                        : "Add a provider in Event access"}
                    </option>
                    {providers.map((x) => (
                      <option value={x.id} key={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                </Field>
                {a?.state === "Proposed" && (
                  <button
                    className="secondary"
                    disabled={t.busy}
                    onClick={() => t.run(() => acceptService(event, a))}
                  >
                    Publish coverage {tm(a.start)} – {tm(a.end)}
                  </button>
                )}
              </>
            ) : (
              <form
                key={a?.start + "-" + a?.end}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget),
                    start = mins(f.get("start")),
                    end = mins(f.get("end"));
                  t.run(() => {
                    if (end <= start) throw Error("End must follow start.");
                    return proposeService(event, r.id, start, end);
                  });
                }}
              >
                <div className="formGrid">
                  <Field label="Service available from">
                    <input
                      name="start"
                      type="time"
                      defaultValue={tm(a.start)}
                      required
                    />
                  </Field>
                  <Field label="Service available until">
                    <input
                      type="time"
                      name="end"
                      defaultValue={tm(Math.min(a.end, 1439))}
                      required
                    />
                  </Field>
                </div>
                <Submit busy={t.busy}>Propose service hours</Submit>
              </form>
            )}
            {a && <small>Commitment status · {a.state}</small>}
          </div>
        );
      })}
      <ErrorBox error={t.error} />
    </section>
  );
}
