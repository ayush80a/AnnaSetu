import { test } from "node:test";
import assert from "node:assert/strict";
import { view, seed, run, people, MIN, dayOf } from "../functions/campus.mjs";
const { student, manager, ngo, backup } = people;
const t = Date.parse("2026-12-25T09:30:00+05:30"),
  orig = seed(t);
const post = {
  action: "post",
  qty: 35,
  type: "Veg",
  food: "Idli",
  point: "Gate 2",
  prep: t - 30 * MIN,
  deadline: t + 60 * MIN,
  useBy: t + 110 * MIN,
  checklist: [true, true, true, true],
};
const listed = run(orig, manager, post, t),
  id = listed.posts[0].id;
const request = { id, action: "claim" },
  reserved = run(listed, ngo, request, t);
const token = view(reserved, ngo, t).posts[0].code;
const ok = { id, action: "verify", code: token, safe: true };
test("39 skips plus one unique student leaves 460 dinners, reversible before cutoff", () => {
  const key = dayOf(t) + "-2",
    x = { action: "skip", day: dayOf(t), meal: 2, skip: true };
  const a = run(run(orig, student, x, t), student, x, t);
  assert.equal(a.capacity - view(a, manager, t).counts[key].total, 460);
  assert.equal(
    view(run(a, student, { ...x, skip: false }, t), manager, t).counts[key]
      .total,
    39,
  );
  assert.throws(() => run(orig, student, x, t + 8 * 60 * MIN));
  assert.throws(() => run(orig, ngo, x, t));
});
test("block bad times, failed quality checks, wrong roles and portions", () => {
  for (const patch of [
    { prep: t + 1 },
    { deadline: t },
    { deadline: t + 91 * MIN },
    { useBy: t + 65 * MIN },
    { qty: 0 },
    { qty: 1.2 },
    { checklist: [false, true, true, true] },
  ])
    assert.throws(() => run(orig, manager, { ...post, ...patch }, t));
  assert.throws(() => run(orig, student, post, t));
  assert.throws(() => run(listed, student, request, t));
  assert.equal(view(listed, student, t).posts.length, 0);
});
test("one claim and only the claiming team sees the QR", () => {
  assert.match(token, /^\d{8}$/);
  assert.equal(view(reserved, manager, t).posts[0].code, null);
  assert.equal(view(reserved, backup, t).posts[0].code, null);
  assert.throws(() => run(reserved, backup, request, t));
  assert.throws(() => run(reserved, manager, { ...ok, safe: false }, t));
  assert.throws(() => run(reserved, ngo, ok, t));
});
test("30-minute no-show releases to a different team, deadline cancels pickup", () => {
  const late = t + 30 * MIN;
  assert.throws(() => run(reserved, manager, ok, late));
  assert.throws(() => run(reserved, ngo, request, late));
  const alt = run(reserved, backup, request, late);
  assert.equal(view(alt, backup, late).posts[0].mine, true);
  assert.equal(view(alt, manager, t + 60 * MIN).posts[0].stage, "Expired");
  assert.throws(() =>
    run(alt, manager, { ...ok, code: alt.posts[0].claim.code }, t + 60 * MIN),
  );
  assert.throws(() => run(listed, ngo, request, t + 60 * MIN));
});
test("no impact until a valid code and no double credit", () => {
  const wrong = run(reserved, manager, { ...ok, code: "123" }, t);
  assert.equal(view(wrong, manager, t).impact.meals, 0);
  const done = run(wrong, manager, ok, t);
  assert.deepEqual(view(done, student, t).impact, {
    meals: 35,
    kg: 14,
    estimated: true,
    pickups: 1,
  });
  assert.throws(() => run(done, manager, ok, t));
  assert.throws(() => run(done, ngo, request, t));
});
test("weight entry takes priority, release and withdraw invalidate claims", () => {
  const a = run(orig, manager, { ...post, kg: 12.3 }, t),
    id = a.posts[0].id,
    b = run(a, ngo, { ...request, id }, t);
  const c = run(b, manager, { ...ok, id, code: b.posts[0].claim.code }, t);
  assert.equal(view(c, manager, t).impact.kg, 12.3);
  for (const [role, action] of [
    [ngo, "release"],
    [manager, "withdraw"],
  ]) {
    const next = run(reserved, role, { action, id: request.id }, t);
    assert.throws(() => run(next, manager, ok, t));
  }
});
test("production mode cannot reset, advance time, or seed demo responses", () => {
  const s = seed(t, false);
  assert.deepEqual(s.skips, {});
  for (const action of ["advance", "reset"])
    assert.throws(() => run(s, manager, { action }, t));
});
test("a manager cannot read the NGO code even with a matching identifier", () => {
  assert.equal(
    view(reserved, { ...manager, id: ngo.id }, t).posts[0].code,
    null,
  );
});
test("the fifth incorrect entry locks the claim until released", () => {
  let current = reserved;
  for (let n = 0; n < 5; n++)
    current = run(current, manager, { ...ok, code: "bad" }, t);
  assert.throws(() => run(current, manager, ok, t), /locked/);
  const freed = run(current, ngo, { action: "release", id }, t);
  const fresh = run(freed, backup, request, t);
  const code = view(fresh, backup, t).posts[0].code;
  assert.equal(
    view(run(fresh, manager, { ...ok, code }, t), manager, t).impact.meals,
    35,
  );
});
