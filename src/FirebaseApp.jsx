import React, { useEffect, useState } from "react";
import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { getFirestore, doc, onSnapshot } from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import Campus from "./Campus";
const e = import.meta.env;
const config = {
  projectId: e.VITE_FIREBASE_PROJECT_ID,
  apiKey: e.VITE_FIREBASE_API_KEY,
  appId: e.VITE_FIREBASE_APP_ID,
  authDomain: e.VITE_FIREBASE_AUTH_DOMAIN,
};
const app = Object.values(config).every(Boolean) ? initializeApp(config) : null;
const auth = app && getAuth(app),
  db = app && getFirestore(app),
  call = app && httpsCallable(getFunctions(app, "asia-south1"), "campus");
const request = async (x) => (await call(x)).data;
export default function FirebaseApp() {
  const [user, set] = useState(null),
    [msg, note] = useState(""),
    [busy, wait] = useState(false),
    [signed, logged] = useState(false);
  useEffect(() => {
    if (!app) return;
    let unsubscribe = () => {},
      generation = 0;
    const off = onAuthStateChanged(auth, async (account) => {
      const ticket = ++generation;
      unsubscribe();
      set(null);
      logged(!!account);
      if (!account) {
        note("");
        return;
      }
      try {
        const result = await request({ action: "view" });
        if (ticket !== generation) return;
        set(result.user);
        note("");
        unsubscribe = onSnapshot(
          doc(db, "signals", "north"),
          () => window.dispatchEvent(new Event("annasync")),
          () => note("Live updates unavailable. Refresh the page to retry."),
        );
      } catch {
        note(
          "Account access unavailable. Check your membership record and Firebase deployment.",
        );
      }
    });
    return () => {
      generation++;
      unsubscribe();
      off();
    };
  }, []);
  async function login(event) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    wait(true);
    note("");
    try {
      await signInWithEmailAndPassword(
        auth,
        String(fd.get("email")).trim(),
        String(fd.get("password")),
      );
    } catch {
      note("Could not sign in. Check your college login and connection.");
    } finally {
      wait(false);
    }
  }
  if (!app)
    return (
      <main className="shell">
        Set all four Firebase web values in .env.local and rebuild.
      </main>
    );
  if (user)
    return (
      <>
        {msg && <p role="alert">{msg}</p>}
        <Campus
          key={user.id}
          fixedRole={user.role}
          request={request}
          leave={() => signOut(auth)}
        />
      </>
    );
  return (
    <main className="shell">
      <div className="hero">
        <div className="art" />
        <div className="copy">
          <h1>AnnaSetu</h1>
          <p>Bacha Khana, Kisi Ka Khana</p>
        </div>
      </div>
      <form
        onSubmit={login}
        className="card pad"
        style={{ maxWidth: 490, margin: "30px auto" }}
      >
        <h2>Campus sign in</h2>
        <p style={{ margin: "18px 0" }}>
          Your college assigns student, mess manager or NGO access.
        </p>
        {msg && (
          <p role="alert" className="err">
            {msg}
          </p>
        )}
        {signed ? (
          <button
            type="button"
            className="outline wide"
            onClick={() => signOut(auth)}
          >
            Sign out
          </button>
        ) : (
          <>
            <label>
              Email
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <br />
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
              />
            </label>
            <button disabled={busy} className="primary wide">
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </>
        )}
      </form>
    </main>
  );
}
