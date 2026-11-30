import React from "react";
import {
  ArrowRight,
  Captions,
  Check,
  MapPin,
  TriangleAlert,
} from "lucide-react";
import { byId, tm } from "./domain";

export function SessionPass({
  programme,
  session,
  previousRoom,
  confirmed = [],
  warnings = [],
  onOpen,
  disabled = false,
}) {
  const room = byId(programme.rooms, session.room);
  return (
    <article className="sessionPass" aria-label="Featured session">
      <div className="passTime">
        <time>{tm(session.start)}</time>
        <span className="sr">until</span>
        <time>{tm(session.start + session.duration)}</time>
      </div>
      <div className="passBody">
        <h3>{session.title}</h3>
        <p className="passRoom">
          <MapPin size={20} />
          <strong>{room?.name || "Room to be confirmed"}</strong>
        </p>
        {previousRoom && (
          <p className="previousRoom">Previously {previousRoom}</p>
        )}
        {confirmed.length > 0 && (
          <ul className="passServices">
            {confirmed.map((facility) => (
              <li key={facility}>
                {facility === "Live captions" ? (
                  <Captions size={21} />
                ) : (
                  <Check size={18} />
                )}
                {facility} confirmed
              </li>
            ))}
          </ul>
        )}
        {warnings.length > 0 && (
          <p className="passWarning">
            <TriangleAlert size={17} />
            {warnings[0]}
          </p>
        )}
      </div>
      <button
        className="primary passAction"
        onClick={onOpen}
        disabled={disabled}
      >
        View session <ArrowRight size={18} />
      </button>
    </article>
  );
}
