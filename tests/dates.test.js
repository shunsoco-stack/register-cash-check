const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  addDays,
  getJapanDateTime,
  isValidDate,
  isValidTime,
  recentDates,
} = require("../src/lib/dates");

const japanDateTimeCases = [
  ["2026-11-30T14:59:59.999Z", "2026-11-30", "23:59"],
  ["2026-11-30T15:00:00.000Z", "2026-12-01", "00:00"],
  ["2026-11-30T15:48:00.000Z", "2026-12-01", "00:48"],
  ["2026-12-31T15:03:00.000Z", "2027-01-01", "00:03"],
  ["2028-02-28T15:15:00.000Z", "2028-02-29", "00:15"],
  ["2026-11-30T05:09:00.000Z", "2026-11-30", "14:09"],
];

for (const [instant, date, time] of japanDateTimeCases) {
  test("日本時間に変換する " + instant, () => {
    assert.deepEqual(getJapanDateTime(new Date(instant)), { date, time });
  });
}

for (const date of ["2024-02-29", "2000-02-29", "2026-11-30", "2027-01-01"]) {
  test("実在する日付を認める " + date, () => {
    assert.equal(isValidDate(date), true);
  });
}

const invalidDates = [
  "2026-02-29",
  "2100-02-29",
  "2026-04-31",
  "2026-13-01",
  "2026-01-00",
  "2026-2-09",
  "2026/02/09",
  "2026-02-09T00:00:00Z",
  " 2026-02-09",
  "",
  null,
];

for (const date of invalidDates) {
  test("不正な日付を拒否する " + JSON.stringify(date), () => {
    assert.equal(isValidDate(date), false);
  });
}

for (const time of ["00:00", "08:09", "23:59"]) {
  test("範囲内の時刻を認める " + time, () => {
    assert.equal(isValidTime(time), true);
  });
}

for (const time of ["24:00", "08:60", "8:09", "08:09:00", "０８:０９", null]) {
  test("不正な時刻を拒否する " + JSON.stringify(time), () => {
    assert.equal(isValidTime(time), false);
  });
}

const additions = [
  ["2026-12-01", -1, "2026-11-30"],
  ["2026-12-31", 1, "2027-01-01"],
  ["2028-02-28", 1, "2028-02-29"],
  ["2026-02-28", 1, "2026-03-01"],
  ["2026-01-02", -3, "2025-12-30"],
  ["2026-12-01", 0, "2026-12-01"],
];

for (const [date, offset, expected] of additions) {
  test("月や年の境界をまたいで日付を計算する " + date + " " + offset, () => {
    assert.equal(addDays(date, offset), expected);
  });
}

test("直近の日付は今日を起点に新しい順で返す", () => {
  assert.deepEqual(recentDates("2026-12-02", 4), [
    "2026-12-02",
    "2026-12-01",
    "2026-11-30",
    "2026-11-29",
  ]);
});

test("直近の日付は指定がなければ5日を返す", () => {
  assert.equal(recentDates("2026-12-02").length, 5);
});
