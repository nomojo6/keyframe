/** Tiny client-side error reporter: sends a few diagnostic events to /api/report, which logs them on the server. */
let sent = 0;
const seen = new Set<string>();

export function report(kind: string, detail: Record<string, unknown> = {}) {
  try {
    const key = kind + JSON.stringify(detail);
    if (sent >= 10 || seen.has(key)) return;
    seen.add(key);
    sent += 1;
    const body = JSON.stringify({ kind, detail, page: location.pathname, w: innerWidth });
    if (!navigator.sendBeacon?.("/api/report", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch { /* reporting must never break the page */ }
}

export function watchErrors() {
  window.addEventListener("error", (event) => report("error", { message: event.message, source: event.filename?.split("/").pop(), line: event.lineno }));
  window.addEventListener("unhandledrejection", (event) => report("rejection", { message: String((event.reason as Error)?.message ?? event.reason) }));
}
