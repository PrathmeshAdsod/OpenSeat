import React, { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  LockKeyhole,
  AudioLines,
  Route,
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
import { SessionPass } from "./SessionPass";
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
  openJoin,
  explore,
  busy,
  error,
  directory,
  join,
}) {
  const [track, setTrack] = useState("All sessions");
  const account = user && !user.isAnonymous;
  const featured = preview.sessions.find((session) => session.id === "robots");
  return (
    <>
      <header className="siteHead">
        <div className="shell navinner">
          <Brand onClick={() => window.scrollTo({ top: 0 })} />
          <nav aria-label="Main navigation">
            <a href="#programme">Programme</a>
            <a href="#how">How it works</a>
          </nav>
          <div className="headerActions">
            {account ? (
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
      <main id="main" className="landing">
        <section className="landingHero">
          <img
            className="heroPhoto"
            src="/backstage-seats.webp"
            alt=""
            fetchPriority="high"
          />
          <div className="shell heroInner">
            <div className="heroCopy">
              <h1>
                An event that
                <br /> moves with you.
              </h1>
              <p>
                Plan your day around the sessions and access you need. If a room
                changes, see where to go and which services are available.
              </p>
              <div className="heroActions">
                <button
                  className="primary"
                  onClick={account ? openDesk : () => openAuth("register")}
                >
                  {account ? "Open my events" : "Create an account"}{" "}
                  <ArrowRight size={18} />
                </button>
                <button className="textbtn" onClick={openJoin}>
                  Join with a code
                </button>
              </div>
            </div>
            <div className="heroPass">
              <div className="exampleCaption">
                <strong>{sampleMeta.title}</strong>
                <span>Sample programme</span>
              </div>
              <SessionPass
                programme={preview}
                session={featured}
                onOpen={() => explore(featured.id)}
                disabled={busy}
              />
              <button
                className="sampleLink"
                disabled={busy}
                onClick={() => explore()}
              >
                {busy ? "Opening event…" : "Explore sample event"}{" "}
                <ArrowUpRight size={16} />
              </button>
            </div>
            <ErrorBox error={error} />
          </div>
        </section>
        <div className="shell">
          {directory.length > 0 && (
            <section className="preview">
              <div className="sectHead">
                <h2>Open for participation</h2>
              </div>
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
                  <ArrowRight size={17} />
                </button>
              ))}
            </section>
          )}
          <section id="programme" className="preview">
            <div className="sectHead">
              <div>
                <span className="sectionlabel">
                  <CalendarDays size={16} /> Sample programme
                </span>
                <h2>Inside Assembly Forum</h2>
              </div>
              <span className="venue">
                <MapPin size={16} />
                {sampleMeta.venue}
              </span>
            </div>
            <div className="filters" aria-label="Filter sample sessions">
              {["All sessions", "Design", "Technology", "Inclusion"].map(
                (t) => (
                  <button
                    key={t}
                    aria-pressed={t === track}
                    onClick={() => setTrack(t)}
                  >
                    {t}
                  </button>
                ),
              )}
            </div>
            <div className="previewGrid">
              {preview.sessions
                .filter((s) => track === "All sessions" || s.track === track)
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
                      {tm(s.start)} – {tm(s.start + s.duration)}
                      <span>{s.format}</span>
                    </span>
                  </button>
                ))}
            </div>
          </section>
          <section className="how" id="how">
            <div>
              <h2>How OpenSeat works</h2>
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
                  Compass,
                  "Run your own event",
                  "Create an event, publish your sessions and invite your attendees and service providers.",
                ],
                [
                  LockKeyhole,
                  "Plan privately",
                  "Keep your interests and access preferences on this device. Choose the session and accommodation you want to share with organizers.",
                ],
                [
                  AudioLines,
                  "Keep up with room changes",
                  "Organizers check speaker, room and service availability before publishing a move. Your saved itinerary shows what changed.",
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
        </div>
      </main>
      <footer className="shell foot">
        <Brand onClick={() => window.scrollTo({ top: 0 })} />
        <span>Private planning for shared events</span>
      </footer>
    </>
  );
}
