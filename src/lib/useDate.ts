import { useSyncExternalStore } from "react";

// The date in Berlin now, wherever the visitor is.
const berlin = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" });
const readDate = () => berlin.format(new Date());

function watchDate(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

// Null while the page is built on the server, because that can be days earlier.
export const useDate = () =>
  useSyncExternalStore(watchDate, readDate, () => null);
