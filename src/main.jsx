import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import Campus from "./Campus";
import { people, seed, run, view } from "../functions/campus.mjs";
import "./globals.css";
const key = "annasetu-local-demo-v1";
const local = async (body) => {
  const work = () => {
    const now = Date.now(),
      raw = localStorage.getItem(key),
      state = raw ? JSON.parse(raw) : seed(now);
    const person = people[body.role];
    if (!person) throw Error("Select a demo account.");
    const next = run(state, person, body, now);
    if (!raw || body.action !== "view")
      localStorage.setItem(key, JSON.stringify(next));
    return view(next, person, now);
  };
  return navigator.locks ? navigator.locks.request(key, work) : work();
};
window.addEventListener("storage", (e) => {
  if (e.key === key) window.dispatchEvent(new Event("annasync"));
});
const FirebaseApp =
  import.meta.env.VITE_USE_FIREBASE === "true"
    ? lazy(() => import("./FirebaseApp"))
    : null;
createRoot(document.getElementById("root")).render(
  FirebaseApp ? (
    <Suspense fallback={<p>Opening AnnaSetu…</p>}>
      <FirebaseApp />
    </Suspense>
  ) : (
    <Campus request={local} />
  ),
);
