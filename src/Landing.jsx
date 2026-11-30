import React, { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  LockKeyhole,
  AudioLines,
  Route,
  Menu,
  Ticket,
  ScanLine,
  Compass,
} from "lucide-react";
import {
  Brand,
  Field,
  Modal,
  Submit,
  ErrorBox,
  useTask,
  dateLabel,
} from "./ui";
import { signIn, register, reset } from "./backend";
import { sampleProgramme, sampleMeta } from "./sample";
import { tm } from "./domain";
const preview = sampleProgramme();
export function Access({ type, onDone, close }) {
  const [mode, setMode] = useState(type),
    t = useTask(),
    [sent, setSent] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    t.run(async () => {
      const email = f.get("email").trim();
      if (mode === "reset") {
        await reset(email);
        setSent(true);
        return;
      }
      await (mode === "signin" ? signIn : register)(email, f.get("password"));
      onDone();
    });
  };
  return (
    <Modal
      title={
        mode === "signin"
          ? "Welcome back"
          : mode === "reset"
            ? "Reset your password"
            : "Create your account"
      }
      close={close}
    >
      <form onSubmit={submit}>
        <p className="intro">
          {mode === "register"
            ? "Create or join an event and keep your personal plan on this device."
            : mode === "reset"
              ? "We’ll email a recovery link if an account exists."
              : "Sign in to open your event workspaces."}
        </p>
        <Field label="Email address">
          <input
            autoFocus
            type="email"
            name="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </Field>
        {mode !== "reset" && (
          <Field
            label="Password"
            hint={mode === "register" ? "Use at least 10 characters." : null}
          >
            <input
              type="password"
              name="password"
              minLength={mode === "register" ? 10 : 1}
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              required
              maxLength={128}
            />
          </Field>
        )}
        <ErrorBox error={t.error} />
        {sent && <p role="status">Check your email for a recovery link.</p>}
        <Submit busy={t.busy}>
          {mode === "signin"
            ? "Sign in"
            : mode === "reset"
              ? "Send recovery email"
              : "Create account"}
        </Submit>
        <div className="inline">
          {mode === "signin" && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setMode("reset");
                t.setError("");
              }}
            >
              Forgot password?
            </button>
          )}
          <button
            type="button"
            className="link"
            onClick={() => {
              setMode(mode === "signin" ? "register" : "signin");
              setSent(false);
              t.setError("");
            }}
          >
            {mode === "signin" ? "Create an account" : "Sign in instead"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Landing({
  user,
  openAuth,
  openDesk,
  explore,
  busy,
  error,
  directory,
  join,
}) {
  const [track, setTrack] = useState("All sessions");
  return (
    <>
      <header className="siteHead">
        <div className="shell navinner">
          <Brand
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          />
          <nav aria-label="Main navigation">
            <a href="#programme">Programme</a>
            <a href="#how">How it works</a>
          </nav>
          <div className="headerActions">
            {user ? (
              <button className="primary" onClick={openDesk}>
                My events <ArrowRight size={16} />
              </button>
            ) : (
              <>
                <button className="plain" onClick={() => openAuth("signin")}>
                  Sign in
                </button>
                <button
                  className="primary"
                  onClick={() => openAuth("register")}
                >
                  Get started <ArrowRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="shell landing">
        <section className="hero">
          <div className="heroCopy">
            <div className="sectionlabel">
              <span className="pulse" /> The adaptive event companion
            </div>
            <h1>
              An event that
              <br />
              moves with you.
            </h1>
            <p>
              Find sessions that fit your interests and access needs. When the
              room, speaker or schedule changes, your plan moves with it.
            </p>
            <div className="heroActions">
              <button
                className="primary"
                disabled={busy}
                onClick={() => explore()}
              >
                {busy ? "Opening event…" : "Explore sample event"}{" "}
                <ArrowUpRight size={17} />
              </button>
              <button
                className="textbtn"
                onClick={user ? openDesk : () => openAuth("register")}
              >
                Create an event <ArrowRight size={16} />
              </button>
            </div>
            <ErrorBox error={error} />
          </div>
          <figure className="poster">
            <img
              src="/assembly.webp"
              alt="Rows of teal auditorium seats with one golden seat in the light"
              fetchPriority="high"
            />
            <figcaption>
              <div>
                <span>Featured sample event</span>
                <strong>Assembly Forum</strong>
              </div>
              <span className="ticketdate">
                MAR<b>18</b>
              </span>
            </figcaption>
          </figure>
        </section>
        <section id="programme" className="preview">
          <div className="sectHead">
            <div>
              <span className="sectionlabel">
                <CalendarDays size={15} /> Featured programme
              </span>
              <h2>Inside Assembly Forum</h2>
            </div>
            <div className="venue">
              <MapPin size={15} /> Meridian House, London
            </div>
          </div>
          <div className="filters" aria-label="Filter featured sessions">
            {["All sessions", "Design", "Technology", "Inclusion"].map((t) => (
              <button
                key={t}
                aria-pressed={t === track}
                onClick={() => setTrack(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="previewGrid">
            {preview.sessions
              .filter((x) => track === "All sessions" || x.track === track)
              .slice(0, 3)
              .map((s) => (
                <button
                  className={"ticket " + s.track.toLowerCase()}
                  key={s.id}
                  disabled={busy}
                  onClick={() => explore(s.id)}
                >
                  <span className="ticketTop">
                    <span className="tag">{s.track}</span>
                    <ArrowUpRight size={17} />
                  </span>
                  <span className="ticketTitle">{s.title}</span>
                  <span className="ticketBottom">
                    {tm(s.start)} – {tm(s.start + s.duration)}{" "}
                    <span>{s.format}</span>
                  </span>
                </button>
              ))}
          </div>
        </section>
        {directory.length > 0 && (
          <section>
            <h2>Open for participation</h2>
            <div className="stack">
              {directory.map((e) => (
                <button
                  className="lineItem"
                  key={e.id}
                  onClick={() => join(e.id)}
                >
                  <strong>{e.title}</strong>
                  <span>
                    {dateLabel(e.date)} · {e.venue}
                  </span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          </section>
        )}
        <section className="how" id="how">
          <div>
            <span className="sectionlabel">
              <Route size={16} /> How it works
            </span>
            <h2>
              One programme.
              <br />
              Room for difference.
            </h2>
            <a
              className="link filmLink"
              href="https://www.youtube.com/watch?v=61-5qOKczUE"
              target="_blank"
              rel="noopener noreferrer"
            >
              Watch the walkthrough (1:47) <ArrowUpRight size={16} />
            </a>
          </div>
          <div>
            {[
              [
                LockKeyhole,
                "Keep preferences private",
                "Set your interests, facilities and transition time on this device. Choose exactly which accommodation to request.",
              ],
              [
                Compass,
                "Build a workable day",
                "Review recommendations against confirmed facilities, session times and your personal constraints.",
              ],
              [
                AudioLines,
                "Respond to change",
                "Venue and service teams report changes. Organizers compare feasible moves and publish an updated programme.",
              ],
            ].map(([Icon, title, body]) => (
              <article key={title}>
                <Icon size={21} />
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="shell foot">
        <Brand onClick={() => window.scrollTo({ top: 0 })} />
        <span>Private planning for shared events</span>
      </footer>
    </>
  );
}
