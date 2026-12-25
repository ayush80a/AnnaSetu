"use client";
import React, { useEffect, useState, useRef } from "react";
import {
  GraduationCap,
  ChefHat,
  HandHeart,
  ChartNoAxesCombined,
  Sunrise,
  Sun,
  Moon,
  AlarmClock,
  Check,
  Clock3,
  Leaf,
  MapPin,
  CheckCircle2,
  Info,
  Bell,
  RotateCcw,
  LogOut,
  ChevronDown,
  Utensils,
  Users,
  ClipboardCheck,
  Plus,
  Camera,
  ScanLine,
  X,
  Upload,
  ShieldCheck,
  QrCode,
  Timer,
  CalendarDays,
  Scale,
  Cloud,
  HelpCircle,
  BookOpen,
  Building2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  people,
  menu,
  MIN,
  IST,
  dayStart,
  checks,
} from "../functions/campus.mjs";
const roles = [
  ["student", "Student", GraduationCap],
  ["manager", "Mess manager", ChefHat],
  ["ngo", "NGO / Volunteer", HandHeart],
  ["impact", "Impact", ChartNoAxesCombined],
];
const date = (t, o) =>
  new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...o });
const tm = (t) =>
  date(t, { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
const cal = (t) =>
  date(t, { weekday: "short", day: "numeric", month: "short" });
const local = (t) => new Date(t + IST).toISOString().slice(0, 16);
const stamp = (t) => new Date(t + ":00+05:30").getTime();
const qty = (n) => Number(n.toFixed(2));
const cls = (x) => (x ? " active" : "");
function Logo() {
  return (
    <div className="logo">
      <img src="/favicon.svg" alt="" />
      Anna<span>Setu</span>
    </div>
  );
}
function Hero({ small, title, children, actions }) {
  return (
    <section className="hero">
      <div className="art" aria-hidden="true"></div>
      <div className="copy">
        <div className="over">
          <Building2 />
          {small}
        </div>
        <h1>{title}</h1>
        <p>{children}</p>
        {actions}
      </div>
    </section>
  );
}
function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog">
        <div className="flex">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Scanner({ read }) {
  const video = useRef(null),
    stream = useRef(),
    [warn, setWarn] = useState(""),
    [running, set] = useState(false);
  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    set(false);
  };
  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
    },
    [],
  );
  async function decode(src, w, h) {
    if (w <= 0 || h <= 0) return false;
    const k = Math.min(1, 1150 / Math.max(w, h)),
      c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    const ctx = c.getContext("2d");
    ctx.drawImage(src, 0, 0, c.width, c.height);
    const { default: jsQR } = await import("jsqr");
    const result = jsQR(
      ctx.getImageData(0, 0, c.width, c.height).data,
      c.width,
      c.height,
    );
    if (result && /^\d{8}$/.test(result.data)) {
      read(result.data);
      stop();
      setWarn("Code read. Check conditions before confirming.");
      return true;
    }
    return false;
  }
  async function start() {
    try {
      setWarn("");
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      if (!video.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      video.current.srcObject = s;
      set(true);
      await video.current.play();
      const scan = async () => {
        const v = video.current;
        if (!v || stream.current !== s) return;
        try {
          if (!(await decode(v, v.videoWidth, v.videoHeight)))
            setTimeout(scan, 300);
        } catch {
          stop();
          setWarn("Enter the eight digits instead.");
        }
      };
      scan();
    } catch {
      stop();
      setWarn("Camera unavailable. Upload a QR image or enter the code.");
    }
  }
  return (
    <>
      <div className="buttons">
        <button
          className="outline"
          type="button"
          onClick={running ? stop : start}
        >
          <Camera />
          {running ? "Stop camera" : "Scan QR"}
        </button>
        <label className="outline btn">
          <Upload />
          QR image
          <input
            type="file"
            accept="image/*"
            className="sr"
            onChange={async (e) => {
              const file = e.target.files[0];
              if (!file) return;
              try {
                const im = await createImageBitmap(file);
                if (!(await decode(im, im.width, im.height))) throw Error();
                im.close();
              } catch {
                setWarn("No pickup QR found. Try the code instead.");
              }
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <video ref={video} muted playsInline hidden={!running} />
      {warn && <p role="status">{warn}</p>}
    </>
  );
}
function Donation({ s, act, busy }) {
  const [check, set] = useState(checks.map(() => false));
  function submit(e) {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(e.currentTarget));
    act(
      {
        action: "post",
        ...x,
        qty: Number(x.qty),
        kg: x.kg ? Number(x.kg) : null,
        prep: stamp(x.prep),
        deadline: stamp(x.deadline),
        useBy: stamp(x.useBy),
        checklist: check,
      },
      "Surplus posted to nearby teams.",
    );
  }
  return (
    <form onSubmit={submit}>
      <p>List unserved food only. Never offer food returned from plates.</p>
      <div className="fields">
        <label className="full">
          Food name
          <input
            name="food"
            maxLength="80"
            required
            defaultValue={s.demo ? "Idli, sambar & coconut chutney" : ""}
          />
        </label>
        <label>
          Meals
          <input
            name="qty"
            type="number"
            min="1"
            max="500"
            required
            defaultValue={s.demo ? 35 : ""}
          />
        </label>
        <label>
          Food type
          <select name="type">
            <option>Veg</option>
            <option>Non-veg</option>
          </select>
        </label>
        <label>
          Weight in kg (optional)
          <input
            name="kg"
            type="number"
            min=".01"
            step=".01"
            max="1000"
            placeholder="Estimate if blank"
          />
        </label>
        <label>
          Pickup point
          <input
            required
            name="point"
            maxLength="80"
            defaultValue="North Hostel, Gate 2"
          />
        </label>
        <label>
          Prepared at (IST)
          <input
            name="prep"
            type="datetime-local"
            required
            defaultValue={s.demo ? local(s.now - 30 * MIN) : ""}
          />
        </label>
        <label>
          Pickup by (IST)
          <input
            name="deadline"
            type="datetime-local"
            required
            defaultValue={local(s.now + 60 * MIN)}
          />
        </label>
        <label className="full">
          Use by (IST), per kitchen assessment
          <input
            name="useBy"
            type="datetime-local"
            required
            defaultValue={s.demo ? local(s.now + 100 * MIN) : ""}
          />
        </label>
      </div>
      <p className="quiet">
        Pickup within 2 hours of preparation. Allow at least 30 minutes for
        distribution before the use-by time. A timer alone cannot establish
        safety.
      </p>
      <h3>Kitchen safety checks</h3>
      {checks.map((v, i) => (
        <label className="tick" key={i}>
          <input
            type="checkbox"
            checked={check[i]}
            required
            onChange={(e) =>
              set(check.map((b, j) => (i === j ? e.target.checked : b)))
            }
          />
          {v}
        </label>
      ))}
      <button className="primary wide" disabled={busy || !check.every(Boolean)}>
        Post surplus
      </button>
    </form>
  );
}
function Verify({ p, act, busy }) {
  const [code, set] = useState(""),
    [safe, confirm] = useState(false);
  if (p?.stage !== "Claimed")
    return <p>This claim has ended. Check the current listing.</p>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act(
          { action: "verify", id: p.id, code, safe },
          "Pickup verified. Impact updated.",
        );
      }}
    >
      <p>
        Collect the QR from {p.team} for {p.qty} meals. Their reservation ends
        at {tm(p.until)}.
      </p>
      <Scanner read={set} />
      <label className="code">
        8-digit pickup code
        <input
          inputMode="numeric"
          required
          value={code}
          maxLength={8}
          onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
          placeholder="00000000"
        />
      </label>
      <label className="tick">
        <input
          type="checkbox"
          required
          checked={safe}
          onChange={(e) => confirm(e.target.checked)}
        />
        Food is still suitable, labels are intact and the team has appropriate
        transport.
      </label>
      <button
        className="primary wide"
        disabled={busy || !safe || code.length !== 8 || p.attempts >= 5}
      >
        Confirm pickup
      </button>
    </form>
  );
}
function Meals({ s, isManager, tomorrow, change, act, busy }) {
  const d = s.day + tomorrow;
  return (
    <>
      <div className="flex heading">
        <div className="row">
          <h2>{isManager ? "Kitchen headcount" : "Your meals"}</h2>
          <span className="dim subdate">
            <CalendarDays />
            {cal(dayStart(d))}
          </span>
        </div>
        <div className="tabs">
          {["Today", "Tomorrow"].map((t, i) => (
            <button
              key={i}
              aria-pressed={tomorrow === i}
              className={cls(tomorrow === i)}
              onClick={() => change(i)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="cards">
        {menu.map((m, i) => {
          const { total = 0, skipped = false } = s.counts[d + "-" + i] || {},
            limit = dayStart(d) + m.cut * MIN,
            closed = s.now >= limit,
            I = [Sunrise, Sun, Moon][i];
          return (
            <article key={i} className={"card " + (skipped ? "skipped" : "")}>
              {!isManager && (
                <div className={"photo m" + i} role="img" aria-label={m.dish}>
                  <span className="foodtag">
                    <b />
                    Veg
                  </span>
                </div>
              )}
              <div className="pad">
                <div className="flex meal">
                  <h3>
                    <I className={"m" + i} />
                    {m.name}
                  </h3>
                  <span>{m.time}</span>
                </div>
                {isManager ? (
                  <>
                    <div className="n">
                      {s.capacity - total}
                      <span> / {s.capacity} expected</span>
                    </div>
                    <div className="bar">
                      <div
                        style={{
                          width:
                            ((s.capacity - total) * 100) / s.capacity + "%",
                        }}
                      />
                    </div>
                    <div className="flex mini">
                      <b>{total} skipped</b>
                      <span>
                        {closed ? "Count closed" : "Closes at " + tm(limit)}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="dish">{m.dish}</div>
                    <div className="cut">
                      {closed ? (
                        <>
                          <Clock3 />
                          Selection closed
                        </>
                      ) : skipped ? (
                        <>
                          <CheckCircle2 />
                          Skipped for {tomorrow ? "tomorrow" : "today"}
                        </>
                      ) : (
                        <>
                          <AlarmClock />
                          Skip by {tm(limit)}
                        </>
                      )}
                    </div>
                    <button
                      aria-label={
                        (skipped ? "Undo skip for " : "Skip meal for ") + m.name
                      }
                      disabled={busy || closed}
                      className={"wide " + (skipped ? "soft" : "outline")}
                      onClick={() =>
                        act(
                          { action: "skip", meal: i, day: d, skip: !skipped },
                          skipped
                            ? m.name + " restored to the count."
                            : m.name +
                                " skipped. The kitchen count is updated.",
                        )
                      }
                    >
                      {closed ? (
                        skipped ? (
                          "Skipped"
                        ) : (
                          "Closed"
                        )
                      ) : skipped ? (
                        <>
                          <RotateCcw />
                          Undo skip
                        </>
                      ) : (
                        "Skip Meal"
                      )}
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
function Listing({ p, s, isManager, act, open, busy }) {
  let active = p.stage === "Claimed",
    available = p.stage === "Available";
  return (
    <article className="listing">
      <div className="flex">
        <span className={"tag " + (p.type === "Veg" ? "" : "meat")}>
          {p.type}
        </span>
        <b className="green">
          {p.excluded && available ? "Offered to next team" : p.stage}
        </b>
      </div>
      <h3>{p.qty} meals</h3>
      <p className="dish">
        {p.food} {p.kg != null && "(" + p.kg + " kg)"}
      </p>
      <div className="line">
        <MapPin />
        {p.point}
        {s.user.km ? " · " + s.user.km + " km" : ""}
      </div>
      <div className="line">
        <Clock3 />
        {p.done
          ? "Collected " + cal(p.done) + ", " + tm(p.done)
          : "Pickup by " + cal(p.deadline) + ", " + tm(p.deadline)}
      </div>
      <details>
        <summary>Food label & safety checks</summary>
        <p>
          {p.source}. Prepared {cal(p.prep)}, {tm(p.prep)}. Use by{" "}
          {cal(p.useBy)}, {tm(p.useBy)} IST.
        </p>
        {checks.map((v) => (
          <div key={v} className="line">
            <Check />
            {v}
          </div>
        ))}
      </details>
      {p.team && (
        <p>
          <b>{p.team}</b>
          {active &&
            " · Reserved until " +
              tm(p.until) +
              " (" +
              Math.ceil((p.until - s.now) / MIN) +
              " min left)"}
        </p>
      )}
      {isManager ? (
        <div className="buttons">
          {active && (
            <button className="primary" onClick={() => open("verify", p.id)}>
              <ScanLine />
              Verify pickup
            </button>
          )}
          {(available || active) && (
            <button
              disabled={busy}
              className="outline"
              onClick={() => open("withdraw", p.id)}
            >
              Withdraw
            </button>
          )}
        </div>
      ) : available && !p.excluded ? (
        <button
          className="primary wide"
          disabled={busy}
          onClick={() =>
            act(
              { action: "claim", id: p.id },
              "Claim confirmed. Show the QR at pickup.",
            )
          }
        >
          <HandHeart />
          Claim meals
        </button>
      ) : p.mine ? (
        <div className="qr">
          <QRCodeSVG value={p.code} size={158} level="M" marginSize={4} />
          <strong>{p.code}</strong>
          <span>Show this code to the mess manager</span>
          <button
            disabled={busy}
            className="plain"
            onClick={() =>
              act(
                { action: "release", id: p.id },
                "The batch is available again.",
              )
            }
          >
            Release claim
          </button>
        </div>
      ) : null}
    </article>
  );
}
function Impact({ s }) {
  const { meals, kg, estimated, pickups } = s.impact;
  const skipped = menu.reduce(
    (n, m, i) => n + (s.counts[s.day + "-" + i]?.total || 0),
    0,
  );
  const [factor, adjust] = useState("2");
  return (
    <>
      <Hero title="Today’s impact" small="North Hostel mess">
        Only confirmed pickups count towards food shared.
      </Hero>
      <div className="flex heading">
        <h2>Verified pickups</h2>
        <span className="dim">{cal(s.now)}</span>
      </div>
      <div className="cards">
        {[
          [
            HandHeart,
            meals,
            "Meals collected",
            pickups +
              (pickups === 1 ? " verified pickup" : " verified pickups"),
          ],
          [
            Scale,
            qty(kg) + " kg",
            "Food collected",
            estimated ? "Includes estimated weight" : "Recorded weight",
          ],
          [
            Cloud,
            qty(kg * Number(factor || 0)) + " kg",
            "Potential CO₂e avoided",
            "Illustrative estimate",
          ],
        ].map(([I, n, t, h]) => (
          <article key={t} className="card metric">
            <I />
            <div className="n">{n}</div>
            <h3>{t}</h3>
            <p>{h}</p>
          </article>
        ))}
      </div>
      <div className="note">
        <Leaf />
        <div>
          <b>{skipped} meals skipped today</b>
          <p>
            These update the cooking plan. We count them separately from the{" "}
            {meals} meals collected by volunteers.
          </p>
        </div>
      </div>
      <details className="explainer">
        <summary>How we estimate weight and emissions</summary>
        <p>
          Where weight is missing, this example uses 0.4 kg per portion. The
          emissions scenario multiplies collected kilograms by a sample factor.
          Local disposal, transport and actual consumption affect any net
          savings. QR confirmation records pickup only.
        </p>
        <label>
          Example factor (kg CO₂e per kg of food)
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={factor}
            onChange={(e) =>
              adjust(Math.max(0, Math.min(100, Number(e.target.value))))
            }
          />
        </label>
      </details>
    </>
  );
}
export default function Campus({ request, fixedRole = "", leave = null }) {
  const [role, setRole] = useState(fixedRole || "student"),
    [impact, showImpact] = useState(false),
    [s, update] = useState(null),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [notice, tell] = useState(""),
    [offline, setOff] = useState(false),
    [tomorrow, change] = useState(0),
    [range, filter] = useState("5"),
    [dlg, setDlg] = useState(null),
    [id, pick] = useState(""),
    [msgs, news] = useState([]),
    [seen, read] = useState(true);
  const prev = useRef(null),
    seq = useRef(0),
    pending = useRef(false);
  const open = (name, key) => {
    setDlg(name);
    pick(key);
    fail("");
    if (name === "news") read(true);
  };
  function go(next) {
    setDlg(null);
    fail("");
    tell("");
    if (next === "impact") {
      showImpact(true);
      return;
    }
    showImpact(false);
    change(0);
    filter("5");
    if (next === role) return;
    seq.current++;
    update(null);
    prev.current = null;
    news([]);
    read(true);
    setRole(next);
  }
  function sync(next) {
    const before = prev.current;
    prev.current = next;
    update(next);
    setOff(false);
    if (before) {
      let msg = "";
      for (const p of next.posts) {
        const last = before.posts.find((x) => x.id === p.id);
        if (p.stage !== last?.stage) {
          msg =
            p.qty +
            " meals · " +
            p.food +
            " · " +
            (p.excluded ? "Offered to next team" : p.stage);
          break;
        }
      }
      if (!msg && next.user.role === "manager")
        for (const k of Object.keys(next.counts)) {
          if (before.counts[k]?.total !== next.counts[k].total) {
            msg = menu[Number(k.split("-")[1])].name + " count updated.";
            break;
          }
        }
      if (msg) {
        news((m) => [msg, ...m].slice(0, 8));
        read(false);
        tell(msg);
      }
    }
  }
  useEffect(() => {
    if (!role) return;
    let end = false;
    async function refresh() {
      if (pending.current || end) return;
      const n = ++seq.current;
      try {
        const result = await request({ role, action: "view" });
        if (!end && n === seq.current) sync(result);
      } catch {
        if (!end && n === seq.current) setOff(true);
      }
    }
    refresh();
    const id = setInterval(refresh, fixedRole ? 30000 : 3000);
    window.addEventListener("focus", refresh);
    window.addEventListener("annasync", refresh);
    return () => {
      end = true;
      clearInterval(id);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("annasync", refresh);
    };
  }, [role, request]);
  useEffect(() => {
    if (notice) {
      const n = setTimeout(() => tell(""), 3600);
      return () => clearTimeout(n);
    }
  }, [notice]);
  async function act(body, msg) {
    if (pending.current) return;
    setBusy(true);
    pending.current = true;
    fail("");
    const n = ++seq.current;
    try {
      const data = await request({ ...body, role });
      if (n !== seq.current) return;
      sync(data);
      if (
        body.action === "verify" &&
        !data.posts.find((p) => p.id === body.id)?.done
      )
        throw Error("Invalid code. After 5 attempts, release and reclaim.");
      if (body.action === "reset") {
        news([]);
        read(true);
        change(0);
        showImpact(false);
      }
      tell(msg);
      setDlg(null);
    } catch (e) {
      fail(e.message || "Could not save. Retry.");
    } finally {
      setBusy(false);
      pending.current = false;
    }
  }
  const isManager = s?.user.role === "manager",
    student = s?.user.role === "student",
    u = s?.user || people[role],
    active = impact ? "impact" : role === "backup" ? "ngo" : role;
  const p = s?.posts.find((a) => a.id === id),
    list =
      s?.posts.filter(
        (a) =>
          isManager ||
          a.mine ||
          a.wasMine ||
          (a.stage === "Available" && !a.excluded && u.km <= Number(range)),
      ) || [];
  const demo = s?.demo ?? !fixedRole;
  return (
    <>
      <header>
        <div className="shell top">
          <Logo />
          {role && (
            <>
              <nav>
                {roles
                  .filter(
                    ([r]) => !fixedRole || r === fixedRole || r === "impact",
                  )
                  .map(([r, label, I]) => (
                    <button
                      key={r}
                      className={cls(active === r)}
                      onClick={() => go(r)}
                      disabled={busy}
                      aria-pressed={active === r}
                    >
                      <I />
                      {label}
                    </button>
                  ))}
              </nav>
              <div className="right">
                <button
                  className="icon bell"
                  aria-label="Notifications"
                  onClick={() => open("news")}
                >
                  <Bell />
                  {!seen && <i />}
                </button>
                <button
                  className="user"
                  aria-label="Account and demo settings"
                  onClick={() => open("account")}
                >
                  <span>{u?.name?.[0] || "A"}</span>
                  <ChevronDown />
                </button>
              </div>
            </>
          )}
        </div>
      </header>
      <main className="shell">
        {!role ? (
          <div className="login">
            <Hero title="AnnaSetu" small="Bacha Khana, Kisi Ka Khana">
              Choose a demo account to continue.
            </Hero>
            <div className="cards">
              {roles.slice(0, 3).map(([r, label, I]) => (
                <button key={r} className="card entry" onClick={() => go(r)}>
                  <I />
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {offline && (
          <div role="alert" className="err">
            Connection lost. Retrying automatically…
          </div>
        )}
        {!s && role && <div className="loading">Loading campus meals…</div>}
        {s && (
          <>
            {impact ? (
              <Impact s={s} />
            ) : (
              <>
                {student && (
                  <Hero
                    small="North Hostel mess"
                    title={"Namaste, " + u.name + "!"}
                  >
                    Eating out? Skip a meal in advance so the kitchen can plan
                    how much to cook.
                  </Hero>
                )}
                {isManager && (
                  <Hero
                    small="North Hostel mess"
                    title="Mess dashboard"
                    actions={
                      <button className="primary" onClick={() => open("post")}>
                        <Plus />
                        Post surplus
                      </button>
                    }
                  >
                    Plan meals for {s.capacity} residents and coordinate
                    pickups.
                  </Hero>
                )}
                {!student && !isManager && (
                  <Hero small={u.name} title="Nearby surplus">
                    Claim a batch only if your team can collect and distribute
                    it in time.
                  </Hero>
                )}
                {(student || isManager) && (
                  <Meals {...{ s, isManager, tomorrow, change, act, busy }} />
                )}
                {student && (
                  <div className="note">
                    <Leaf />
                    <div>
                      <b>Every skip helps the kitchen plan</b>
                      <p>
                        You can undo a skip until the cutoff time for that meal.
                      </p>
                    </div>
                    <button className="plain" onClick={() => go("impact")}>
                      View impact
                    </button>
                  </div>
                )}
                {!student && (
                  <>
                    <div className="flex heading">
                      <h2>
                        {isManager ? "Surplus & pickups" : "Pickup board"}
                      </h2>
                      {isManager ? (
                        <button
                          className="outline"
                          onClick={() => open("post")}
                        >
                          <Plus />
                          Post surplus
                        </button>
                      ) : (
                        <select
                          aria-label="Distance"
                          value={range}
                          onChange={(e) => filter(e.target.value)}
                        >
                          {[1, 2, 5, 10].map((k) => (
                            <option key={k} value={k}>
                              Within {k} km
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    {!isManager && demo && (
                      <div className="partners">
                        <span>Demo team</span>
                        {["ngo", "backup"].map((r) => (
                          <button
                            key={r}
                            className={cls(role === r)}
                            onClick={() => go(r)}
                          >
                            {people[r].name}
                          </button>
                        ))}
                      </div>
                    )}
                    {list.length ? (
                      <div className="cards batches">
                        {list.map((p) => (
                          <Listing
                            key={p.id}
                            {...{ p, s, isManager, act, open, busy }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="empty">
                        <HandHeart />
                        <h3>
                          {isManager
                            ? "No surplus posted yet"
                            : "No matching pickups"}
                        </h3>
                        <p>
                          {isManager
                            ? "Post fresh, unserved food for a nearby team."
                            : "Check again later or change the distance filter."}
                        </p>
                      </div>
                    )}
                    {!isManager && (
                      <div className="note">
                        <Timer />
                        <p>
                          Claims last up to 30 minutes. A missed pickup goes
                          back to other teams only while the deadline is open.
                        </p>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            <footer>
              <span>Bacha Khana, Kisi Ka Khana</span>
              <button className="plain" onClick={() => open("account")}>
                <Clock3 />
                {demo ? "Demo • " : ""}
                {tm(s.now)} IST
              </button>
              <button className="plain" onClick={() => open("guide")}>
                <HelpCircle />
                {demo ? "Demo guide" : "Pickup guide"}
              </button>
            </footer>
          </>
        )}
      </main>
      {dlg && s && (
        <Modal
          title={
            {
              account: "Your account",
              news: "Notifications",
              post: "Post surplus",
              verify: "Verify pickup",
              withdraw: "Withdraw batch?",
              reset: "Reset demo?",
              guide: demo ? "Two-minute demo" : "Pickup guide",
            }[dlg]
          }
          onClose={() => open(null)}
        >
          {error && (
            <div role="alert" className="err">
              {error}
            </div>
          )}
          {dlg === "post" && <Donation {...{ s, act, busy }} />}
          {dlg === "verify" && <Verify {...{ p, act, busy }} />}
          {dlg === "withdraw" && (
            <>
              <p>
                This removes the batch from the pickup board and cancels any
                active QR.
              </p>
              <button
                disabled={busy}
                className="primary wide"
                onClick={() =>
                  act({ action: "withdraw", id }, "Batch withdrawn.")
                }
              >
                Withdraw batch
              </button>
            </>
          )}
          {dlg === "news" && (
            <>
              {msgs.map((m, i) => (
                <p key={i} className="event">
                  {m}
                </p>
              ))}
              {!msgs.length && <p>No new updates in this session.</p>}
              <p>While this view is open, the board refreshes automatically.</p>
            </>
          )}
          {dlg === "account" && (
            <>
              <h3>{u.name}</h3>
              <p>
                {u.place} · {roles.find(([r]) => r === u.role)?.[1]}
              </p>
              {demo && (
                <>
                  <p>
                    Sample accounts, times and distances. Data stays in this
                    browser. Use the top tabs to switch roles.
                  </p>
                  <button
                    className="outline wide"
                    onClick={() => open("guide")}
                  >
                    <BookOpen />
                    Demo guide
                  </button>
                  <button
                    className="outline wide"
                    onClick={() =>
                      act(
                        { action: "advance" },
                        "Demo clock advanced by 31 minutes.",
                      )
                    }
                  >
                    <Timer />
                    Advance 31 min
                  </button>
                  <button
                    className="outline wide"
                    onClick={() => open("reset")}
                  >
                    <RotateCcw />
                    Reset demo
                  </button>
                </>
              )}
              <button
                className="primary wide"
                onClick={() => (leave ? leave() : go(""))}
              >
                <LogOut />
                Sign out
              </button>
            </>
          )}
          {dlg === "reset" && (
            <>
              <p>
                Clear this browser’s demo and restore 39 dinner skips? This
                resets all demo roles.
              </p>
              <button
                className="primary wide"
                onClick={() => act({ action: "reset" }, "Demo reset.")}
              >
                Reset local demo
              </button>
            </>
          )}
          {dlg === "guide" && (
            <>
              {demo && (
                <ol>
                  <li>
                    In Student, skip dinner. Your response is the 40th skip.
                  </li>
                  <li>
                    Open Mess manager. Dinner now shows 460 of 500. Post the 35
                    breakfast portions after checking the four safety items.
                  </li>
                  <li>
                    Open NGO / Volunteer, claim the meals and note the 8-digit
                    code or capture the QR.
                  </li>
                  <li>
                    Return to Mess manager. Choose Verify pickup and scan or
                    enter the code. Confirm the handover, then open Impact.
                  </li>
                  <li>
                    Test a no-show on a second claim. Advance the clock 31
                    minutes from your account, then choose Udaan Pantry.
                  </li>
                </ol>
              )}
              <p>
                Only unserved surplus from suitable kitchens may be shared. Use
                registered partners, appropriate transport and the kitchen’s
                safety plan. Discard unsafe food. The pickup window is a
                scheduling limit.
              </p>
            </>
          )}
        </Modal>
      )}
      {(notice || error) && !dlg && (
        <div className="toast" role="status">
          {error ? <Info /> : <CheckCircle2 />}
          {error || notice}
        </div>
      )}
    </>
  );
}
