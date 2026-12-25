import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { seed, run, view } from "./campus.mjs";
initializeApp();
const db = getFirestore(),
  state = db.doc("internal/north"),
  signal = db.doc("signals/north");
export const campus = onCall(
  { region: "asia-south1", maxInstances: 4 },
  async (req) => {
    if (!req.auth) throw new HttpsError("unauthenticated", "Sign in.");
    const uid = req.auth.uid,
      body = req.data || {};
    // The only source of a user's role and eligibility is an admin-owned membership record.
    return db.runTransaction(async (tx) => {
      const m = (await tx.get(db.collection("members").doc(uid))).data();
      if (
        !m ||
        m.active !== true ||
        !["student", "manager", "ngo"].includes(m.role) ||
        m.campus !== "north"
      )
        throw new HttpsError("permission-denied", "Membership required.");
      if (
        m.role === "ngo" &&
        (!m.organizationId || !Number.isFinite(m.km) || m.km < 0)
      )
        throw new HttpsError(
          "failed-precondition",
          "Partner profile is incomplete.",
        );
      const user = {
        id: m.role === "ngo" ? m.organizationId : uid,
        name: m.name || m.role,
        role: m.role,
        place: m.role === "ngo" ? m.km + " km away" : "North Hostel",
        km: m.role === "ngo" ? m.km : 0,
      };
      const doc = await tx.get(state),
        time = Date.now(),
        old = doc.exists ? JSON.parse(doc.data().json) : seed(time, false);
      old.demo = false;
      old.offset = 0;
      let next;
      try {
        next = run(old, user, body, time);
      } catch (e) {
        throw new HttpsError("failed-precondition", e.message);
      }
      if (body.action && body.action !== "view") {
        tx.set(state, { json: JSON.stringify(next) });
        tx.set(signal, { changedAt: FieldValue.serverTimestamp() });
      }
      return view(next, user, time);
    });
  },
);
