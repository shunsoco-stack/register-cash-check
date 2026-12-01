const assert = require("node:assert/strict");
const { test } = require("node:test");
const { serializeBackup } = require("../src/lib/backup");
const { createSeedData } = require("../src/lib/seed");
const { loadStoredData, STORAGE_KEY } = require("../src/lib/storage");
const { check, data, now } = require("./fixtures");

test("保存先のキーを維持する", () => {
  assert.equal(STORAGE_KEY, "rcc:v1");
});

test("保存キーがない初回だけ既定データを使う", () => {
  assert.deepEqual(loadStoredData(null, now), { state: "empty", data: createSeedData(now) });
});

test("有効な保存済みデータを読み込む", () => {
  const saved = data();
  assert.deepEqual(loadStoredData(serializeBackup(saved), now), { state: "saved", data: saved });
});

test("正しく保存された空のレジ一覧を初回と区別する", () => {
  const saved = data({ registers: [], checks: [] });
  assert.deepEqual(loadStoredData(serializeBackup(saved), now), { state: "saved", data: saved });
});

for (const raw of ["", " ", "null", "{}", "[]", "{壊れた保存値", '{"version":2}']) {
  test("保存値を初回データで置き換えず破損として報告する " + JSON.stringify(raw), () => {
    const result = loadStoredData(raw, now);
    assert.equal(result.state, "invalid");
    assert.equal(result.data.checks.length, 0);
    assert.equal(result.data.registers.length, 0);
  });
}

test("時計が前日に巻き戻っても翌日の点検記録を保持する", () => {
  const saved = data({ checks: [check({ date: "2026-12-02", time: "23:15", note: "対応済み" })] });
  assert.deepEqual(loadStoredData(serializeBackup(saved), now), { state: "saved", data: saved });
});

test("同日の時刻だけ巻き戻っても最新の点検を保持する", () => {
  const saved = data({ checks: [check({ phase: "closing", time: "21:30" })] });
  assert.deepEqual(loadStoredData(serializeBackup(saved), now), { state: "saved", data: saved });
});

test("時計の巻き戻りと構造破損を区別する", () => {
  const raw = JSON.stringify(data({ checks: [check({ date: "2026-12-02", expected: -1 })] }));
  assert.equal(loadStoredData(raw, now).state, "invalid");
});
