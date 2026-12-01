const { createEmptyCounts } = require("../src/lib/counts");

const date = "2026-12-01";
const now = new Date("2026-12-01T10:30:00+09:00");

function register(overrides = {}) {
  return {
    id: "register-1",
    name: "1番レジ",
    openingTarget: 20000,
    changeFloor: 1200,
    gapThreshold: 100,
    ...overrides,
  };
}

function check(overrides = {}) {
  return {
    id: "check-1",
    registerId: "register-1",
    date,
    phase: "opening",
    time: "08:45",
    expected: 12000,
    counts: { ...createEmptyCounts(), 10000: 1, 1000: 2 },
    otherAmount: 0,
    note: "",
    ...overrides,
  };
}

function data(overrides = {}) {
  return {
    version: 1,
    storeName: "（架空）西口ストア",
    registers: [register()],
    checks: [check()],
    ...overrides,
  };
}

module.exports = { check, data, date, now, register };
