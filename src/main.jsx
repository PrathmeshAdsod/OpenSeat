import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/latin-400.css";
import "./style.css";
const root = createRoot(document.getElementById("root"));
import("./App")
  .then(({ default: App }) => root.render(<App />))
  .catch(() =>
    root.render(
      <main className="shell loading">
        <h1>Reconnect to OpenSeat</h1>
        <p>
          The event companion could not load. Check your connection and retry.
        </p>
        <button className="primary" onClick={() => location.reload()}>
          Retry
        </button>
      </main>,
    ),
  );
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("/sw.js").catch(() => {}),
  );
