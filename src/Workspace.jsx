import React, { useEffect, useState } from "react";
import {
  CalendarDays,
  MapPin,
  SlidersHorizontal,
  Bookmark,
  Clock3,
  ArrowRight,
  ArrowLeft,
  CalendarCheck2,
  MessageSquare,
  ChevronRight,
  LockKeyhole,
  Radio,
  Armchair,
  LayoutList,
  Route,
  Search,
  Plus,
} from "lucide-react";
import * as api from "./backend";
import { defaultPrefs, byId, tm, itinerary, fit, supplied } from "./domain";
import { Preferences } from "./Preferences";
import { SessionPass } from "./SessionPass";
import { Operations } from "./Operations";
import { RequestForm } from "./Editors";
import {
  Brand,
  Modal,
  Empty,
  ErrorBox,
  friendly,
  useTask,
  dateLabel,
} from "./ui";
export function Workspace({ event, user, back, listed, initialSession }) {
  const cached = api.readLocal(event, "snapshot", null),
    offline = !navigator.onLine;
  const [meta, setMeta] = useState(offline ? cached?.meta : null),
    [p, setP] = useState(offline ? cached?.p : null),
    [member, setMember] = useState(
      offline && cached ? { role: "offline" } : null,
    ),
    [err, setErr] = useState(""),
    [online, net] = useState(navigator.onLine);
  const [tab, setTab] = useState("Programme"),
    [prefDialog, showPrefs] = useState(false),
    [prefs, setPrefs] = useState(() =>
      api.readLocal(event, "prefs", defaultPrefs()),
    ),
    [plan, setPlan] = useState(() =>
      api.readLocal(event, "plan", { saved: [], signatures: {} }),
    ),
    [selected, select] = useState(initialSession || ""),
    [request, ask] = useState(null),
    [requests, setRequests] = useState([]),
    [messages, setMessages] = useState([]),
    [team, setTeam] = useState([]),
    [filter, setFilter] = useState("All tracks"),
    [search, setSearch] = useState(""),
    [ack, setAck] = useState(""),
    t = useTask();
  const manage = ["owner", "organizer"].includes(member?.role),
    provider = member?.role === "provider",
    connected =
      !!member && member.role !== "removed" && member.role !== "offline",
    fail = (e) => setErr(friendly(e));
  useEffect(() => {
    const f = () => net(navigator.onLine);
    window.addEventListener("online", f);
    window.addEventListener("offline", f);
    return () => {
      window.removeEventListener("online", f);
      window.removeEventListener("offline", f);
    };
  }, []);
  useEffect(
    () =>
      api.watchMember(
        event,
        user.uid,
        (m) => {
          if (!m && !navigator.onLine) return;
          if (!m || m.role === "removed") {
            setMeta(null);
            setP(null);
            api.saveLocal(event, "snapshot", null);
            setErr("Your account does not have access to this event.");
          } else setErr("");
          setMember(m);
        },
        fail,
      ),
    [event, user.uid, online],
  );
  useEffect(() => {
    if (!connected) return;
    const stops = [
      api.watchEvent(event, setMeta, fail),
      api.watchProgramme(event, setP, fail),
      api.watchScoped(event, "requests", manage, setRequests, fail),
    ];
    if (manage || provider)
      stops.push(api.watchScoped(event, "messages", manage, setMessages, fail));
    if (manage) stops.push(api.watchTeam(event, setTeam, fail));
    return () => {
      stops.forEach((f) => f());
      setMessages([]);
      setRequests([]);
      setTeam([]);
    };
  }, [event, connected, manage, provider]);
  useEffect(() => {
    if (meta && p && connected) api.saveLocal(event, "snapshot", { meta, p });
  }, [meta, p, connected, event]);
  const setLocalPlan = (next) => {
    api.saveLocal(event, "plan", next);
    setPlan(next);
  };
  const signature = (s) =>
    [s.start, s.duration, s.room, supplied(p, s).sort().join("|")].join(":");
  const saveList = (ids) => {
    setLocalPlan({
      saved: ids,
      rooms: Object.fromEntries(
        ids.map((id) => {
          const s = byId(p.sessions, id);
          return [id, { id: s.room, name: byId(p.rooms, s.room)?.name || "" }];
        }),
      ),
      signatures: Object.fromEntries(
        ids.map((id) => [id, signature(byId(p.sessions, id))]),
      ),
    });
    setAck("Your itinerary is saved on this device.");
  };
  const toggle = (s) => {
    const saved = plan.saved.includes(s.id)
      ? plan.saved.filter((id) => id !== s.id)
      : [...plan.saved, s.id];
    const signatures = { ...plan.signatures };
    const rooms = { ...plan.rooms };
    if (saved.includes(s.id)) {
      signatures[s.id] = signature(s);
      rooms[s.id] = { id: s.room, name: byId(p.rooms, s.room)?.name || "" };
    } else {
      delete signatures[s.id];
      delete rooms[s.id];
    }
    setLocalPlan({ saved, signatures, rooms });
    setAck(
      saved.includes(s.id)
        ? "Session added to your itinerary."
        : "Session removed from your itinerary.",
    );
  };
  if (!meta || !p || !member || member.role === "removed")
    return (
      <div className="shell loading">
        <button className="link" onClick={back}>
          <ArrowLeft size={16} /> My events
        </button>
        <h1>{err ? "Event access" : "Opening the event…"}</h1>
        <ErrorBox error={err} />
      </div>
    );
  const recommended = itinerary(p, prefs),
    savedSessions = p.sessions
      .filter((s) => plan.saved.includes(s.id))
      .sort((a, b) => a.start - b.start);
  const changed = savedSessions.filter(
    (s) => plan.signatures[s.id] !== signature(s),
  );
  const problem = (s) => {
    const why = fit(p, s, prefs).reasons;
    for (const other of savedSessions) {
      if (s.id === other.id) continue;
      if (
        s.start < other.start + other.duration + prefs.gap &&
        other.start < s.start + s.duration + prefs.gap
      )
        why.push(
          "Allow more time between this session and " + other.title + ".",
        );
    }
    return why;
  };
  const featured = changed[0] || savedSessions[0];
  const passFacilities = featured
    ? supplied(p, featured)
        .filter(
          (f) =>
            prefs.required.includes(f) ||
            prefs.preferred.includes(f) ||
            (f !== "Projection" && featured.requires.includes(f)) ||
            requests.some(
              (r) =>
                r.uid === user.uid &&
                r.session === featured.id &&
                r.facility === f &&
                r.status === "Confirmed",
            ),
        )
        .sort(
          (a, b) =>
            Number(b === "Live captions") - Number(a === "Live captions"),
        )
    : [];
  const beforeRoomId = featured && plan.signatures[featured.id]?.split(":")[2];
  const previousRoom =
    featured && beforeRoomId !== featured.room
      ? plan.rooms?.[featured.id]?.name || byId(p.rooms, beforeRoomId)?.name
      : "";
  const detail = byId(p.sessions, selected),
    tracks = ["All tracks", ...new Set(p.sessions.map((s) => s.track))],
    mine = requests.filter((r) => r.uid === user.uid);
  const sessionRow = (s, personal = false) => (
    <article className="session" key={s.id}>
      <div className="time">
        <strong>{tm(s.start)}</strong>
        <small>{tm(s.start + s.duration)}</small>
      </div>
      <div
        className={
          "sessionInfo " + s.track.toLowerCase().replace(/[^a-z]/g, "")
        }
      >
        <div className="inline">
          <span className="tag">{s.track}</span>
          <small>{s.format}</small>
        </div>
        <button className="titleButton" onClick={() => select(s.id)}>
          {s.title}
        </button>
        <small>
          {byId(p.speakers, s.speaker)?.name} · {byId(p.rooms, s.room)?.name}
        </small>
        {personal &&
          problem(s).map((reason, i) => (
            <small className="warning" key={i}>
              {reason}
            </small>
          ))}
      </div>
      <button
        className={"iconbtn " + (plan.saved.includes(s.id) ? "bookmarked" : "")}
        onClick={() => toggle(s)}
        aria-pressed={plan.saved.includes(s.id)}
        aria-label={(plan.saved.includes(s.id) ? "Remove " : "Save ") + s.title}
      >
        <Bookmark size={18} />
      </button>
    </article>
  );
  return (
    <>
      <header className="siteHead">
        <div className="shell navinner">
          <Brand onClick={back} />
          <span className="navEvent">{meta.title}</span>
          <nav className="tabs" aria-label="Event sections">
            {[
              "Programme",
              "My itinerary",
              "Requests",
              "Updates",
              ...(manage || provider ? ["Operations"] : []),
              ...(manage ? ["Venue & team"] : []),
            ].map((name) => (
              <button
                key={name}
                onClick={() => {
                  setTab(name);
                  setAck("");
                }}
                aria-current={tab === name ? "page" : undefined}
              >
                {name}
              </button>
            ))}
          </nav>
          <button className="textbtn" onClick={back}>
            <ArrowLeft size={16} /> My events
          </button>
        </div>
      </header>
      <main id="main" className="workspace">
        <div className="workspacePaper">
          <header className="eventHead">
            <div>
              <span className="sectionlabel">
                <span className="pulse" />
                {meta.sample ? "Fictional sample event" : meta.organization}
              </span>
              <h1>{meta.title}</h1>
              <div className="eventMeta">
                <span>
                  <CalendarDays size={16} />
                  {dateLabel(meta.date)}
                </span>
                <span>
                  <MapPin size={16} />
                  {meta.venue}
                </span>
              </div>
            </div>
          </header>
          {!online && (
            <p className="notice" role="status">
              Offline · Your saved programme and personal itinerary are
              available. Reconnect to share or publish.
            </p>
          )}
          <ErrorBox error={err || t.error} />
          {ack && (
            <p role="status" className="success">
              {ack}
            </p>
          )}
          {tab === "Programme" && (
            <div className="workspaceGrid">
              <section>
                <div className="sectHead">
                  <div>
                    <span className="sectionlabel">
                      <LayoutList size={15} /> Event programme
                    </span>
                    <h2>Sessions</h2>
                  </div>
                  <span className="muted">{p.sessions.length} sessions</span>
                </div>
                <label className="search">
                  <Search size={16} />
                  <input
                    aria-label="Search sessions"
                    placeholder="Search sessions or speakers"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <div className="filters">
                  {tracks.map((tr) => (
                    <button
                      key={tr}
                      aria-pressed={tr === filter}
                      onClick={() => setFilter(tr)}
                    >
                      {tr}
                    </button>
                  ))}
                </div>
                {p.sessions.length === 0 ? (
                  <Empty title="The programme is open">
                    {manage
                      ? "Add rooms and speakers under Venue & team, then create your first session."
                      : "Sessions will appear here when the organizer publishes them."}
                  </Empty>
                ) : null}
                {p.sessions
                  .filter(
                    (s) =>
                      (filter === "All tracks" || s.track === filter) &&
                      [
                        s.title,
                        s.description,
                        byId(p.speakers, s.speaker)?.name,
                      ]
                        .join(" ")
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  )
                  .sort((a, b) => a.start - b.start)
                  .map((s) => sessionRow(s))}
                {p.sessions.length > 0 &&
                  !p.sessions.some(
                    (s) =>
                      (filter === "All tracks" || s.track === filter) &&
                      [
                        s.title,
                        s.description,
                        byId(p.speakers, s.speaker)?.name,
                      ]
                        .join(" ")
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  ) && (
                    <Empty title="No matching sessions">
                      Try another track or search term.
                    </Empty>
                  )}
              </section>
              <aside>
                <div className="planner">
                  <span className="sectionlabel">
                    <LockKeyhole size={16} /> Private companion
                  </span>
                  <h2>Plan your day.</h2>
                  <p>
                    Choose what matters to you. We’ll check the programme for
                    sessions that fit.
                  </p>
                  <button className="primary" onClick={() => showPrefs(true)}>
                    <SlidersHorizontal size={16} /> Private preferences
                  </button>
                  <div className="asideLine">
                    <Bookmark size={16} />
                    <span>{savedSessions.length} saved sessions</span>
                  </div>
                  <button
                    className="link"
                    onClick={() => setTab("My itinerary")}
                  >
                    Open my itinerary <ArrowRight size={15} />
                  </button>
                </div>
                {p.updates[0] && (
                  <article className="latest">
                    <Radio size={18} />
                    <strong>Latest update</strong>
                    <p>{p.updates[0].text}</p>
                  </article>
                )}
              </aside>
            </div>
          )}
          {tab === "My itinerary" && (
            <section className="itinerarySection">
              <div className="sectHead">
                <div>
                  <h2>My itinerary</h2>
                </div>
                <button className="secondary" onClick={() => showPrefs(true)}>
                  <SlidersHorizontal size={16} /> Private preferences
                </button>
              </div>
              {featured && (
                <SessionPass
                  programme={p}
                  session={featured}
                  previousRoom={previousRoom}
                  confirmed={passFacilities}
                  warnings={problem(featured)}
                  onOpen={() => select(featured.id)}
                />
              )}
              {changed.length > 0 && (
                <div className="changeReview">
                  <Radio size={20} />
                  <div>
                    <strong>Your programme changed</strong>
                    {changed.length > 1 && (
                      <p>{changed.map((s) => s.title).join(", ")}</p>
                    )}
                    <button
                      className="link"
                      onClick={() => saveList(savedSessions.map((s) => s.id))}
                    >
                      Mark changes reviewed
                    </button>
                  </div>
                </div>
              )}
              <div className="itineraryLists">
                <div>
                  {savedSessions.length !== 1 && <h3>Saved sessions</h3>}
                  {savedSessions.length ? (
                    savedSessions
                      .filter((s) => s.id !== featured?.id)
                      .map((s) => sessionRow(s, true))
                  ) : (
                    <Empty title="Make room for your interests">
                      Save sessions from the programme or use the recommended
                      itinerary.
                    </Empty>
                  )}
                </div>
                <div className="planner planRecommendation">
                  <span className="sectionlabel">
                    <CalendarCheck2 size={16} /> Recommended itinerary
                  </span>
                  <h3>{recommended.length} compatible sessions</h3>
                  <p>
                    Based on your hours, required facilities, interests and{" "}
                    {prefs.gap} minutes of transition time.
                  </p>
                  {recommended.map((id) => (
                    <div className="mini" key={id}>
                      <b>{tm(byId(p.sessions, id).start)}</b>
                      <span>{byId(p.sessions, id).title}</span>
                    </div>
                  ))}
                  {recommended.length > 0 && (
                    <button
                      className="primary"
                      onClick={() => saveList(recommended)}
                    >
                      {savedSessions.length
                        ? "Replace with recommended plan"
                        : "Save recommended plan"}
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}
          {tab === "Requests" && (
            <section>
              <div className="sectHead">
                <div>
                  <span className="sectionlabel">
                    <MessageSquare size={15} /> Shared with organizers
                  </span>
                  <h2>My requests</h2>
                </div>
                <button
                  className="primary"
                  disabled={!p.sessions.length || !online || !connected}
                  onClick={() => ask({})}
                >
                  <Plus size={16} /> Request accommodation
                </button>
              </div>
              {mine.length ? (
                mine.map((r) => (
                  <div className="record" key={r.id}>
                    <span>
                      <strong>{r.facility}</strong>
                      <small>
                        {byId(p.sessions, r.session)?.title} · {r.status}
                      </small>
                    </span>
                    <div className="inline">
                      <button
                        className="secondary"
                        disabled={!online}
                        onClick={() => ask({ existing: r })}
                      >
                        Edit
                      </button>
                      <button
                        className="plain"
                        disabled={!online || t.busy}
                        onClick={() =>
                          t.run(async () => {
                            await api.withdraw(event, r.id);
                            setAck("Request withdrawn.");
                          })
                        }
                      >
                        Withdraw
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <Empty title="You haven’t shared any requests">
                  Choose a specific session and facility when you need the
                  organizer to intervene.
                </Empty>
              )}
            </section>
          )}
          {tab === "Updates" && (
            <section>
              <div className="sectHead">
                <h2>Programme updates</h2>
                <span className="muted">Revision {p.version}</span>
              </div>
              {p.updates.length ? (
                p.updates.map((x, i) => (
                  <article className="message" key={i}>
                    <small>{new Date(x.at).toLocaleString()}</small>
                    <p>{x.text}</p>
                  </article>
                ))
              ) : (
                <Empty title="The programme is up to date">
                  Published room, service and schedule changes will appear here.
                </Empty>
              )}
            </section>
          )}
          {((tab === "Operations" && (manage || provider)) ||
            (tab === "Venue & team" && manage)) &&
            online && (
              <Operations
                event={event}
                meta={meta}
                p={p}
                requests={requests}
                messages={messages}
                canManage={manage}
                team={team}
                role={member.role}
                listed={listed}
                tab={tab}
              />
            )}
        </div>
      </main>
      {prefDialog && (
        <Preferences
          initial={prefs}
          save={(v) => {
            api.saveLocal(event, "prefs", v);
            setPrefs(v);
            setAck("Preferences saved on this device.");
          }}
          close={() => showPrefs(false)}
        />
      )}
      {detail && (
        <Modal title={detail.title} close={() => select("")}>
          <span className="tag">
            {detail.track} · {detail.format}
          </span>
          <p className="intro">{detail.description}</p>
          <dl className="details">
            <dt>Time</dt>
            <dd>
              {tm(detail.start)} – {tm(detail.start + detail.duration)}
            </dd>
            <dt>Room</dt>
            <dd>{byId(p.rooms, detail.room)?.name}</dd>
            <dt>Speaker</dt>
            <dd>{byId(p.speakers, detail.speaker)?.name}</dd>
            <dt>Confirmed facilities</dt>
            <dd>{supplied(p, detail).join(", ") || "None confirmed"}</dd>
          </dl>
          {fit(p, detail, prefs).reasons.map((r) => (
            <p className="warning" key={r}>
              {r}
            </p>
          ))}
          <div className="inline">
            <button className="primary" onClick={() => toggle(detail)}>
              <Bookmark size={16} />
              {plan.saved.includes(detail.id)
                ? "Remove from itinerary"
                : "Save to itinerary"}
            </button>
            <button
              className="secondary"
              disabled={!online || !connected}
              onClick={() => {
                ask({ session: detail.id });
                select("");
              }}
            >
              Request accommodation
            </button>
          </div>
        </Modal>
      )}
      {request && (
        <RequestForm {...request} event={event} p={p} close={() => ask(null)} />
      )}
    </>
  );
}
