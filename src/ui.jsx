import React, { useEffect, useRef, useState, useId } from "react";
import { ArrowUpRight, X, Check, LoaderCircle, Armchair } from "lucide-react";
export function Brand({ onClick }) {
  return (
    <button className="brand" onClick={onClick} aria-label="OpenSeat home">
      <span className="brandicon">
        <Armchair size={23} strokeWidth={2.4} />
      </span>
      OpenSeat
    </button>
  );
}
export function ErrorBox({ error }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null;
}
export function friendly(e) {
  const code = e?.code || "";
  if (
    code.includes("invalid-credential") ||
    code.includes("user-not-found") ||
    code.includes("wrong-password")
  )
    return "The email or password is incorrect.";
  if (code.includes("email-already-in-use"))
    return "This email already has an account. Sign in to continue.";
  if (code.includes("network") || code === "unavailable")
    return "Connection interrupted. Reconnect and try again.";
  if (code.includes("permission-denied"))
    return "Access denied. Check your invitation or ask the owner for access.";
  if (code.includes("too-many-requests"))
    return "Too many attempts. Wait a moment before retrying.";
  if (code.includes("weak-password"))
    return "Choose a stronger password of at least 10 characters.";
  if (e?.issues) return e.issues[0].message;
  if (code.includes("AI") || code.startsWith("ai/"))
    return "Firebase AI could not complete this request. Retry or enter the change manually.";
  return (
    e?.message?.replace(/^Firebase: /, "").slice(0, 320) ||
    "This action could not be completed."
  );
}
export function useTask() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    lock = useRef(false);
  const run = async (f) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      return await f();
    } catch (e) {
      setError(friendly(e));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  };
  return { run, busy, error, setError };
}
export function Modal({ title, children, close, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current,
      previous = document.activeElement;
    d.showModal();
    d.querySelector("input:not([readonly]),textarea,select")?.focus();
    return () => {
      d.close();
      previous?.focus?.();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header className="dialogHead">
        <h2 id="dialog-title">{title}</h2>
        <button className="iconbtn" aria-label="Close dialog" onClick={close}>
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Field({ label, children, hint }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {React.cloneElement(children, {
        id,
        "aria-describedby": hint ? id + "-hint" : undefined,
      })}
      {hint && <small id={id + "-hint"}>{hint}</small>}
    </div>
  );
}
export function Submit({ busy, children }) {
  return (
    <button className="primary" disabled={busy} type="submit">
      {busy ? <LoaderCircle className="spin" size={17} /> : null}
      {children}
    </button>
  );
}
export function Chips({ choices, value, set, label }) {
  return (
    <fieldset className="chips">
      <legend>{label}</legend>
      <div>
        {choices.map((c) => (
          <label key={c} className={value.includes(c) ? "chosen" : ""}>
            <input
              type="checkbox"
              checked={value.includes(c)}
              onChange={() =>
                set(
                  value.includes(c)
                    ? value.filter((v) => v !== c)
                    : [...value, c],
                )
              }
            />
            {value.includes(c) && <Check size={13} />} {c}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Empty({ title, children }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function dateLabel(d) {
  return new Date(d + "T12:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
export function LinkButton({ children, onClick }) {
  return (
    <button className="link" onClick={onClick}>
      {children}
      <ArrowUpRight size={16} />
    </button>
  );
}
