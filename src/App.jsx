import React, { useEffect, useState } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { Plus, Ticket, ArrowUpRight, LogOut, CalendarDays } from "lucide-react";
import * as api from "./backend";
import { Landing, Access } from "./Landing";
import { Workspace } from "./Workspace";
import { EventForm, JoinForm } from "./Editors";
import { Brand, Empty, ErrorBox, useTask, friendly } from "./ui";
function route() {
  return new URLSearchParams(location.hash.slice(1));
}
function EventLink({ entry, open }) {
  const [title, setTitle] = useState(entry.title),
    [removed, setRemoved] = useState(false);
  useEffect(
    () =>
      api.watchEvent(
        entry.id,
        (meta) => {
          if (meta) {
            setTitle(meta.title);
            setRemoved(false);
          }
        },
        (e) => {
          if (e.code === "permission-denied") setRemoved(true);
        },
      ),
    [entry.id],
  );
  return (
    <button className="lineItem" disabled={removed} onClick={open}>
      <CalendarDays size={21} />
      <strong>{title}</strong>
      {removed ? <span>Access removed</span> : <ArrowUpRight size={17} />}
    </button>
  );
}
export default function App() {
  const [user, setUser] = useState(undefined),
    [path, setPath] = useState(route),
    [modal, show] = useState(""),
    [directory, setDirectory] = useState([]),
    [events, setEvents] = useState([]),
    [orgs, setOrgs] = useState([]),
    [error, setErr] = useState(""),
    [joinId, setJoin] = useState(
      new URLSearchParams(location.search).get("join") || "",
    ),
    [initialSession, select] = useState(""),
    t = useTask();
  const go = (view, event = "") => {
    const r = new URLSearchParams({ view });
    if (event) r.set("event", event);
    location.hash = r.toString();
    setPath(r);
    show("");
    setErr("");
  };
  const open = (e) => go("event", e),
    desk = () => go("events");
  useEffect(() => {
    const f = () => {
      setPath(route());
      show("");
    };
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  useEffect(() => onIdTokenChanged(api.auth, (u) => setUser(u)), []);
  useEffect(() => {
    const pass = new URLSearchParams(location.search).get("pass");
    if (pass && api.passEvent === pass) {
      history.replaceState(null, "", location.pathname);
      t.run(async () => {
        await api.guest();
        open(await api.join(pass, "Sample participant"));
      });
    }
  }, []);
  useEffect(
    () => api.watchDirectory(setDirectory, (e) => setErr(friendly(e))),
    [],
  );
  useEffect(() => {
    if (!user) {
      setEvents([]);
      setOrgs([]);
      return;
    }
    const fail = (e) => setErr(friendly(e));
    const a = api.watchIndex(user.uid, setEvents, fail),
      b = api.watchOrgs(user.uid, setOrgs, fail);
    return () => {
      a();
      b();
    };
  }, [user?.uid]);
  const explore = (s) =>
    t.run(async () => {
      await api.guest();
      select(typeof s === "string" ? s : "");
      open(await api.createEvent({}, true));
    });
  const [pendingJoin, setPendingJoin] = useState(false);
  const startJoin = (id) => {
    setJoin(id);
    if (!user || user.isAnonymous) {
      setPendingJoin(true);
      show("register");
    } else show("join");
  };
  const done = () => {
    const requested = route();
    if (joinId || pendingJoin) go("join");
    else if (
      requested.get("view") === "event" &&
      /^[a-zA-Z0-9_-]{16,80}$/.test(requested.get("event") || "")
    )
      open(requested.get("event"));
    else desk();
    setPendingJoin(false);
  };
  useEffect(() => {
    if (
      user &&
      !user.isAnonymous &&
      joinId &&
      new URLSearchParams(location.search).has("join")
    ) {
      history.replaceState(null, "", location.pathname + location.hash);
      go("join");
    }
  }, [user?.uid]);
  const event = path.get("event"),
    view = path.get("view");
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          const el = document.querySelector("main");
          if (el) {
            e.preventDefault();
            el.tabIndex = -1;
            el.focus();
          }
        }}
      >
        Skip to content
      </a>
      {user === undefined ? (
        <main id="main" className="shell loading">
          <Brand onClick={() => {}} />
          <p role="status">Opening OpenSeat…</p>
        </main>
      ) : !user || !view || view === "home" ? (
        <Landing
          user={user}
          openAuth={show}
          openDesk={desk}
          openJoin={() => startJoin("")}
          explore={explore}
          busy={t.busy}
          error={t.error || error}
          directory={directory}
          join={startJoin}
        />
      ) : view === "event" && event ? (
        <Workspace
          key={user.uid + event}
          event={event}
          user={user}
          back={desk}
          listed={directory.some((x) => x.id === event)}
          initialSession={initialSession}
        />
      ) : (
        <>
          <header className="siteHead">
            <div className="shell navinner">
              <Brand onClick={() => go("home")} />
              <button
                className="textbtn"
                onClick={() =>
                  t.run(async () => {
                    await api.logout();
                    select("");
                    setJoin("");
                    go("home");
                  })
                }
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </header>
          <main id="main" className="shell hub">
            <span className="sectionlabel">
              <Ticket size={16} /> Workspace
            </span>
            <h1>My events</h1>
            <p>
              {user.isAnonymous
                ? "You’re exploring with a browser guest account."
                : "Open your programme, join an event or create an organizer workspace."}
            </p>
            <div className="inline">
              <button className="primary" onClick={() => show("create")}>
                <Plus size={16} /> Create an event
              </button>
              {user.isAnonymous && (
                <button className="secondary" onClick={() => show("register")}>
                  Create a permanent account
                </button>
              )}
              <button
                className="secondary"
                onClick={() => {
                  setJoin("");
                  show("join");
                }}
              >
                Join with a code
              </button>
              <button
                className="link"
                disabled={t.busy}
                onClick={() => explore()}
              >
                Explore sample event
              </button>
            </div>
            <ErrorBox error={error || t.error} />
            <section className="workSection">
              <h2>Your workspaces</h2>
              {events.length ? (
                events.map((e) => (
                  <EventLink
                    key={e.id}
                    entry={e}
                    open={() => {
                      select("");
                      open(e.id);
                    }}
                  />
                ))
              ) : (
                <Empty title="Your first event starts here">
                  Create a workspace or use an organizer’s invitation code to
                  join their programme.
                </Empty>
              )}
            </section>
            {directory.length > 0 && (
              <section>
                <h2>Discover events</h2>
                {directory.map((e) => (
                  <button
                    key={e.id}
                    className="lineItem"
                    onClick={() => startJoin(e.id)}
                  >
                    <strong>{e.title}</strong>
                    <span>{e.venue}</span>
                    <ArrowUpRight size={16} />
                  </button>
                ))}
              </section>
            )}
          </main>
        </>
      )}
      {["signin", "register"].includes(modal) && (
        <Access
          type={modal}
          onDone={done}
          close={() => {
            show("");
            setPendingJoin(false);
          }}
        />
      )}
      {modal === "create" && user && (
        <EventForm
          orgs={orgs}
          open={(e) => {
            select("");
            open(e);
          }}
          close={() => show("")}
        />
      )}
      {(modal === "join" || view === "join") && user && (
        <JoinForm
          code={joinId}
          open={(e) => {
            setJoin("");
            select("");
            open(e);
          }}
          close={() => {
            setJoin("");
            desk();
          }}
        />
      )}
      {!user && joinId && !modal && (
        <div className="inviteBar">
          You have an event invitation.{" "}
          <button className="link" onClick={() => show("register")}>
            Create an account to join
          </button>
        </div>
      )}
    </>
  );
}
