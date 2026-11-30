import React, { useEffect, useState } from "react";
import { LockKeyhole, Sparkles } from "lucide-react";
import { Modal, Field, Chips, Submit, useTask, ErrorBox } from "./ui";
import { defaultPrefs, facilities, prefSchema, tm, mins } from "./domain";
import { deviceStatus, interpretPrivate } from "./intelligence";
export function Preferences({ initial, save, close }) {
  const [p, set] = useState(initial),
    [interests, setInterests] = useState(initial.interests.join(", ")),
    [note, setNote] = useState(""),
    [availability, setA] = useState("checking"),
    [source, setSource] = useState(""),
    [progress, setProgress] = useState(""),
    t = useTask();
  useEffect(() => {
    deviceStatus().then(setA);
  }, []);
  const patch = (k, v) => set((prev) => ({ ...prev, [k]: v }));
  const interpret = () =>
    t.run(async () => {
      const answer = await interpretPrivate(note, (v) =>
        setProgress(typeof v === "number" ? Math.round(v * 100) + "%" : ""),
      );
      set(answer.value);
      setInterests(answer.value.interests.join(", "));
      setSource(answer.source);
    });
  return (
    <Modal title="Private preferences" close={close} wide>
      <div className="notice">
        <LockKeyhole size={18} />
        <div>
          <strong>Only on this device</strong>
          <p>
            Your note stays in this browser. Review your choices before saving.
            Sharing an accommodation is a separate action.
          </p>
        </div>
      </div>
      <Field
        label="Describe your day"
        hint="For example, I’m interested in robotics, need captions and want 15 minutes between sessions."
      >
        <textarea
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
        />
      </Field>
      <div className="inline">
        <button
          className="secondary"
          onClick={interpret}
          disabled={!note.trim() || t.busy || availability === "unavailable"}
        >
          <Sparkles size={16} />
          {t.busy ? "Interpreting locally " + progress : "Interpret on device"}
        </button>
        <small>
          {availability === "unavailable"
            ? "On-device AI unavailable. Use the fields below."
            : availability === "downloadable"
              ? "Chrome model download required."
              : availability === "available"
                ? "Gemini Nano available"
                : availability}
        </small>
      </div>
      {source && (
        <p className="success" role="status">
          Gemini Nano draft · {source}. Review each field below.
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          t.run(() => {
            save(
              prefSchema.parse({
                ...p,
                interests: interests
                  .split(",")
                  .map((v) => v.trim())
                  .filter(Boolean),
              }),
            );
            close();
          });
        }}
      >
        <Field label="Topics of interest" hint="Separate topics with commas.">
          <input
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
            maxLength={300}
          />
        </Field>
        <Chips
          label="Required facilities"
          choices={facilities}
          value={p.required}
          set={(v) => patch("required", v)}
        />
        <Chips
          label="Preferred facilities"
          choices={facilities}
          value={p.preferred}
          set={(v) => patch("preferred", v)}
        />
        <div className="formGrid">
          <Field label="Transition time (minutes)">
            <input
              type="number"
              min="0"
              max="180"
              value={p.gap}
              onChange={(e) => patch("gap", Number(e.target.value))}
            />
          </Field>
          <Field label="Available from">
            <input
              type="time"
              required
              value={tm(p.from)}
              onChange={(e) => patch("from", mins(e.target.value))}
            />
          </Field>
          <Field label="Available until">
            <input
              type="time"
              required
              value={tm(Math.min(p.until, 1439))}
              onChange={(e) => patch("until", mins(e.target.value))}
            />
          </Field>
        </div>
        <ErrorBox error={t.error} />
        <div className="inline">
          <Submit busy={t.busy}>Save preferences</Submit>
          <button
            className="plain"
            type="button"
            onClick={() => {
              set(defaultPrefs());
              setInterests("");
              setNote("");
              setSource("");
            }}
          >
            Clear fields
          </button>
        </div>
      </form>
    </Modal>
  );
}
