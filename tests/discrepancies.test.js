const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createEmptyCounts, calculateChange } = require("../src/lib/counts");
const { getCheckStatus, getDailySummary, getIssues } = require("../src/lib/discrepancies");
const { check, data, date, register } = require("./fixtures");

const thresholdCases = [
  [-101, true],
  [-100, false],
  [-99, false],
  [0, false],
  [99, false],
  [100, false],
  [101, true],
];

for (const [gap, flagged] of thresholdCases) {
  test("過不足の絶対額を閾値100円と比べる " + gap + "円", () => {
    const status = getCheckStatus(check({ expected: 12000 - gap }), register());
    assert.equal(status.total, 12000);
    assert.equal(status.gap, gap);
    assert.equal(status.isGap, flagged);
  });
}

test("1,000円札以下の金種だけを釣銭に含める", () => {
  const counts = {
    ...createEmptyCounts(),
    10000: 1,
    5000: 2,
    2000: 3,
    1000: 2,
    500: 3,
    100: 4,
    50: 5,
    10: 6,
    5: 7,
    1: 8,
  };
  assert.equal(calculateChange(counts), 4253);
});

for (const [floor, shortfall] of [
  [1999, 0],
  [2000, 0],
  [2001, 1],
]) {
  test("釣銭下限が " + floor + " 円のとき下限まで不足分を提案する", () => {
    assert.equal(
      getCheckStatus(check(), register({ changeFloor: floor })).changeShortfall,
      shortfall,
    );
  });
}

test("その他の金額を補充額の計算に含めない", () => {
  const status = getCheckStatus(check({ otherAmount: 1200 }), register({ changeFloor: 2500 }));
  assert.equal(status.total, 13200);
  assert.equal(status.changeShortfall, 500);
});

test("正常な点検は過不足・釣銭補充一覧に含めない", () => {
  assert.deepEqual(getIssues(data()), []);
});

test("過不足と釣銭不足が重なった点検は一覧に1件だけ表示する", () => {
  const flagged = check({ expected: 12500, note: "釣銭を補充" });
  const issues = getIssues(
    data({ registers: [register({ changeFloor: 3000 })], checks: [flagged] }),
  );
  assert.equal(issues.length, 1);
  assert.equal(issues[0].check.note, "釣銭を補充");
  assert.equal(issues[0].gap, -500);
  assert.equal(issues[0].changeShortfall, 1000);
});

test("日次の件数で過不足と釣銭不足の両方を数える", () => {
  const flagged = check({ expected: 12500 });
  const current = data({ registers: [register({ changeFloor: 3000 })], checks: [flagged] });
  assert.deepEqual(getDailySummary(current, date), {
    date,
    pending: 1,
    gaps: 1,
    changeShortages: 1,
  });
});

test("日次の件数に他の日の過不足を含めない", () => {
  const current = data({ checks: [check({ date: "2026-11-30", expected: 12500 })] });
  assert.deepEqual(getDailySummary(current, date), {
    date,
    pending: 2,
    gaps: 0,
    changeShortages: 0,
  });
});
