export const MIN = 60000,
  DAY = 1440 * MIN,
  IST = 330 * MIN;
export const dayOf = (t) => Math.floor((t + IST) / DAY);
export const dayStart = (d) => d * DAY - IST;
export const menu = [
  {
    name: "Breakfast",
    time: "8:00 – 9:30 am",
    cut: 390,
    dish: "Idli, sambar & coconut chutney",
  },
  {
    name: "Lunch",
    time: "12:30 – 2:00 pm",
    cut: 630,
    dish: "Rajma, rice & cucumber salad",
  },
  {
    name: "Dinner",
    time: "7:30 – 9:00 pm",
    cut: 1050,
    dish: "Roti, dal tadka & aloo gobi",
  },
];
export const checks = [
  "Only unserved food, no plate leftovers",
  "Fresh, covered and hygienically packed",
  "Held at a safe temperature under the kitchen’s food safety plan",
  "Labelled with source, contents, food type, preparation and use-by times",
];
export const people = {
  student: {
    role: "student",
    id: "student-40",
    name: "Ayush",
    place: "North Hostel",
  },
  manager: {
    role: "manager",
    id: "north",
    name: "Neha",
    place: "North Hostel",
  },
  ngo: {
    role: "ngo",
    id: "team-1",
    name: "Sahaara Kitchen",
    place: "1.2 km away",
    km: 1.2,
  },
  backup: {
    role: "ngo",
    id: "team-2",
    name: "Udaan Pantry",
    place: "2.4 km away",
    km: 2.4,
  },
};
export function seed(time, demo = true) {
  const d = dayOf(time),
    skips = {};
  if (demo)
    skips[d + "-2"] = Array.from(
      { length: 39 },
      (_, i) => "student-" + (i + 1),
    );
  return {
    demo,
    origin: time,
    offset: demo ? dayStart(d) + 570 * MIN - time : 0,
    skips,
    posts: [],
    capacity: 500,
  };
}
function ensure(ok, msg) {
  if (!ok) throw new Error(msg);
}
function pin() {
  return String(
    crypto.getRandomValues(new Uint32Array(1))[0] % 100000000,
  ).padStart(8, "0");
}
function status(p, now) {
  if (p.done) return "Collected";
  if (p.withdrawn) return "Withdrawn";
  if (now >= p.deadline) return "Expired";
  if (p.claim && p.claim.until > now) return "Claimed";
  return "Available";
}
function expiredOwner(p, now) {
  return p.claim && p.claim.until <= now ? p.claim.id : null;
}
export function run(state, user, x, time) {
  const s = structuredClone(state),
    a = x.action,
    now = time + s.offset,
    day = dayOf(now);
  const manager = user.role === "manager",
    ngo = user.role === "ngo";
  if (!a || a === "view") return s;
  if (s.demo && a === "reset") return seed(time);
  if (s.demo && a === "advance") {
    s.offset += 31 * MIN;
    return s;
  }
  if (a === "skip") {
    const i = x.meal,
      d = x.day;
    ensure(
      user.role === "student" &&
        Number.isInteger(i) &&
        menu[i] &&
        [day, day + 1].includes(d),
      "Choose an upcoming meal.",
    );
    ensure(
      now < dayStart(d) + menu[i].cut * MIN,
      "The kitchen has closed this meal.",
    );
    const key = d + "-" + i,
      ids = new Set(s.skips[key] || []);
    if (x.skip === true) ids.add(user.id);
    else ids.delete(user.id);
    ensure(ids.size <= s.capacity, "The roster is full.");
    s.skips[key] = [...ids];
    for (const k of Object.keys(s.skips))
      if (parseInt(k) < day - 7) delete s.skips[k];
    return s;
  }
  if (a === "post") {
    ensure(manager, "Only the kitchen can list food.");
    const { qty, food, type, prep, deadline, useBy, kg, point, checklist } = x;
    ensure(
      [food, point].every(
        (t) => typeof t === "string" && t.trim().length > 1 && t.length <= 80,
      ),
      "Enter food and pickup details.",
    );
    ensure(
      Number.isInteger(qty) &&
        qty > 0 &&
        qty <= 500 &&
        ["Veg", "Non-veg"].includes(type),
      "Enter 1 to 500 meals and the food type.",
    );
    ensure(
      kg == null || (Number.isFinite(kg) && kg > 0 && kg <= 1000),
      "Check the food weight.",
    );
    ensure(
      [prep, deadline, useBy].every(Number.isSafeInteger) &&
        prep <= now &&
        deadline > now &&
        deadline <= prep + 120 * MIN,
      "Pickup must be in the future and within 2 hours of preparation.",
    );
    ensure(
      useBy >= deadline + 30 * MIN && useBy <= prep + 240 * MIN,
      "Leave at least 30 minutes for distribution. Demo limit is 4 hours from preparation.",
    );
    ensure(
      Array.isArray(checklist) && checks.every((_, i) => checklist[i] === true),
      "Complete all safety checks.",
    );
    s.posts.unshift({
      id: crypto.randomUUID(),
      food: food.trim(),
      qty,
      type,
      prep,
      deadline,
      useBy,
      point: point.trim(),
      kg,
      checklist: checks.map(() => true),
      created: now,
      source: "North Hostel mess",
      missed: [],
    });
    return s;
  }
  const p = s.posts.find((t) => t.id === x.id);
  ensure(p, "Refresh to see the latest listings.");
  const stage = status(p, now);
  if (a === "withdraw") {
    ensure(
      manager && ["Available", "Claimed"].includes(stage),
      "This listing is closed.",
    );
    p.withdrawn = now;
    delete p.claim;
    return s;
  }
  if (a === "claim") {
    ensure(ngo && stage === "Available", "This batch is no longer available.");
    ensure(
      expiredOwner(p, now) !== user.id && !p.missed.includes(user.id),
      "This batch has gone to another team.",
    );
    if (p.claim) p.missed.push(p.claim.id);
    p.claim = {
      id: user.id,
      name: user.name,
      code: pin(),
      until: Math.min(now + 30 * MIN, p.deadline),
      attempts: 0,
    };
    return s;
  }
  if (a === "release") {
    ensure(
      ngo && stage === "Claimed" && p.claim.id === user.id,
      "Only the assigned team can release this claim.",
    );
    delete p.claim;
    return s;
  }
  if (a === "verify") {
    ensure(
      manager && stage === "Claimed",
      "Claim is no longer active. Refresh and check the deadline.",
    );
    ensure(x.safe === true, "Check food and transport conditions at handover.");
    ensure(
      p.claim.attempts < 5,
      "Code locked. Ask the volunteer to release and reclaim.",
    );
    if (p.claim.code !== x.code) {
      p.claim.attempts++;
      return s;
    }
    p.done = now;
    p.collectedBy = p.claim.name;
    p.owner = p.claim.id;
    delete p.claim;
    return s;
  }
  throw new Error("Action unavailable for this role.");
}
export function view(s, user, time) {
  const now = time + s.offset,
    day = dayOf(now);
  const counts = {};
  for (const [key, ids] of Object.entries(s.skips))
    counts[key] = { total: ids.length, skipped: ids.includes(user.id) };
  const posts = s.posts.map((p) => {
    const stage = status(p, now),
      active = stage === "Claimed",
      mine = active && user.role === "ngo" && p.claim.id === user.id;
    const excluded =
      p.missed.includes(user.id) || expiredOwner(p, now) === user.id;
    const { claim, missed, owner, ...rest } = p;
    return {
      ...rest,
      stage,
      excluded,
      mine,
      until: active ? claim.until : null,
      team: active ? claim.name : p.collectedBy,
      code: mine ? claim.code : null,
      attempts: active && user.role === "manager" ? claim.attempts : 0,
      wasMine: owner === user.id,
    };
  });
  const complete = posts.filter((p) => p.done && dayOf(p.done) === day);
  const meals = complete.reduce((n, p) => n + p.qty, 0),
    kg = complete.reduce((n, p) => n + (p.kg ?? p.qty * 0.4), 0);
  const impact = {
    meals,
    kg,
    estimated: complete.some((p) => p.kg == null),
    pickups: complete.length,
  };
  return {
    user,
    now,
    day,
    counts,
    capacity: s.capacity,
    demo: s.demo,
    impact,
    posts: user.role === "student" ? [] : posts,
  };
}
