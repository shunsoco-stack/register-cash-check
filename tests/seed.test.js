const assert = require("node:assert/strict");
const { test } = require("node:test");
const { addDays, getJapanDateTime } = require("../src/lib/dates");
const { getIssues } = require("../src/lib/discrepancies");
const { getPendingChecks } = require("../src/lib/registers");
const { createSeedData } = require("../src/lib/seed");
const { validateData } = require("../src/lib/backup");

const seedTimes = [
  "2026-12-01T00:00:00+09:00",
  "2026-12-01T00:38:00+09:00",
  "2027-01-01T00:05:00+09:00",
  "2028-02-29T23:45:00+09:00",
  "2026-04-30T11:25:00+09:00",
  "2026-10-14T21:50:00+09:00",
];

for (const instant of seedTimes) {
  test("シードは端末が開いた日本時間で有効 " + instant, () => {
    const now = new Date(instant);
    const cutoff = getJapanDateTime(now);
    const seed = createSeedData(now);
    assert.deepEqual(validateData(seed, cutoff), seed);
  });

  test("今日に開店前の記録と未点検枠がある " + instant, () => {
    const now = new Date(instant);
    const { date } = getJapanDateTime(now);
    const seed = createSeedData(now);
    assert.ok(seed.checks.some((check) => check.date === date && check.phase === "opening"));
    assert.ok(getPendingChecks(seed, date).length >= 1);
  });

  test("未来の閉店点検を作らない " + instant, () => {
    const now = new Date(instant);
    const { date, time } = getJapanDateTime(now);
    const seed = createSeedData(now);
    assert.ok(
      seed.checks.every(
        (check) => check.date < date || (check.date === date && check.time <= time),
      ),
    );
    if (time.startsWith("00:")) {
      assert.ok(seed.checks.every((check) => check.date < date || check.phase === "opening"));
    }
  });
}

const seed = createSeedData(new Date(seedTimes[4]));
const today = getJapanDateTime(new Date(seedTimes[4])).date;
const issues = getIssues(seed);

test("架空の西口ストアに2〜3台のレジがある", () => {
  assert.equal(seed.storeName, "（架空）西口ストア");
  assert.ok([2, 3].includes(seed.registers.length));
  assert.equal(
    new Set(seed.registers.map((register) => register.name)).size,
    seed.registers.length,
  );
});

test("シードに2件以上の過不足がある", () => {
  assert.ok(issues.filter((issue) => issue.isGap).length >= 2);
});

test("シードに補充が必要な点検がある", () => {
  assert.ok(issues.some((issue) => issue.changeShortfall > 0));
});

test("数日前の過不足に対応内容のメモがある", () => {
  assert.ok(
    issues.some(
      (issue) => issue.isGap && issue.check.date <= addDays(today, -2) && issue.check.note,
    ),
  );
});

test("直近の営業日の点検が概ね揃う", () => {
  const pastDays = new Set(
    seed.checks.filter((check) => check.date < today).map((check) => check.date),
  );
  assert.ok(pastDays.size >= 3);
  assert.ok([...pastDays].every((day) => day >= addDays(today, -14)));
  const total = pastDays.size * seed.registers.length * 2;
  const recorded = seed.checks.filter((check) => pastDays.has(check.date)).length;
  assert.ok(recorded / total >= 0.75);
});

test("金種の構成や閉店時刻が点検ごとに異なる", () => {
  const closingChecks = seed.checks.filter((check) => check.phase === "closing");
  const counts = new Set(closingChecks.map((check) => JSON.stringify(check.counts)));
  const times = new Set(closingChecks.map((check) => check.time));
  assert.ok(counts.size >= 4);
  assert.ok(times.size >= 3);
});

test("同じレジでも開店と閉店の現金の構成に差がある", () => {
  const pairs = seed.checks.filter((opening) => {
    if (opening.phase !== "opening") return false;
    return seed.checks.some(
      (closing) =>
        closing.phase === "closing" &&
        closing.date === opening.date &&
        closing.registerId === opening.registerId &&
        JSON.stringify(closing.counts) !== JSON.stringify(opening.counts),
    );
  });
  assert.ok(pairs.length >= 2);
});
