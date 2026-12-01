const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  PHASES,
  findCheck,
  getPendingChecks,
  removeRegister,
  applyCheckNote,
  sameCheckContent,
  sameRegisterContent,
  upsertCheck,
  upsertRegister,
} = require("../src/lib/registers");
const { check, data, date, register } = require("./fixtures");

test("開店前と閉店後の2枠を用意する", () => {
  assert.deepEqual(PHASES, ["opening", "closing"]);
});

test("新しいレジを追加する", () => {
  const original = data();
  const added = register({ id: "register-2", name: "2番レジ" });
  const updated = upsertRegister(original, added);
  assert.deepEqual(updated.registers, [register(), added]);
  assert.equal(original.registers.length, 1);
});

test("同じIDの設定を上書きする", () => {
  const changed = register({ name: "予備レジ", openingTarget: 15000, gapThreshold: 200 });
  assert.deepEqual(upsertRegister(data(), changed).registers, [changed]);
});

test("点検記録のあるレジは削除を拒否する", () => {
  const original = data();
  assert.throws(() => removeRegister(original, "register-1"));
  assert.deepEqual(original, data());
});

test("点検記録のないレジを削除できる", () => {
  const original = data({ registers: [register(), register({ id: "reserve" })] });
  const updated = removeRegister(original, "reserve");
  assert.deepEqual(updated.registers, [register()]);
  assert.equal(updated.checks.length, 1);
});

test("レジと日付と区分が一致する点検を取得する", () => {
  assert.deepEqual(findCheck(data(), "register-1", date, "opening"), check());
});

test("同日の異なる区分は未点検として残る", () => {
  assert.deepEqual(getPendingChecks(data(), date), [{ register: register(), phase: "closing" }]);
});

test("他の日の点検を当日の点検扱いにしない", () => {
  assert.deepEqual(
    getPendingChecks(data(), "2026-12-02").map((entry) => entry.phase),
    ["opening", "closing"],
  );
});

test("レジごとに別々の未点検枠を返す", () => {
  const second = register({ id: "register-2" });
  const pending = getPendingChecks(data({ registers: [register(), second] }), date);
  assert.equal(pending.length, 3);
  assert.deepEqual(
    pending.filter((entry) => entry.register.id === second.id).map((entry) => entry.phase),
    ["opening", "closing"],
  );
});

test("レジがない日の未点検は0件", () => {
  assert.deepEqual(getPendingChecks(data({ registers: [], checks: [] }), date), []);
});

test("同じ枠の再保存で点検記録を増やさない", () => {
  const original = data();
  const edited = check({ expected: 11900, note: "入力誤りを修正" });
  assert.deepEqual(upsertCheck(original, edited).checks, [edited]);
  assert.deepEqual(original.checks, [check()]);
});

test("閉店後の点検を開店前とは別の記録として保持する", () => {
  const closing = check({ id: "closing-1", phase: "closing", time: "20:05" });
  const updated = upsertCheck(data(), closing);
  assert.equal(updated.checks.length, 2);
  assert.equal(getPendingChecks(updated, date).length, 0);
});

test("同じ点検内容なら同一と判定する", () => {
  assert.equal(sameCheckContent(check(), check()), true);
});

test("想定残高やメモが違えば同一ではない", () => {
  assert.equal(sameCheckContent(check(), check({ expected: 11900 })), false);
  assert.equal(sameCheckContent(check(), check({ note: "入力誤りを修正" })), false);
});

test("金種の枚数が違えば同一ではない", () => {
  assert.equal(sameCheckContent(check(), check({ counts: { ...check().counts, 1000: 3 } })), false);
});

test("片方が無い場合は同一ではない", () => {
  assert.equal(sameCheckContent(check(), undefined), false);
  assert.equal(sameCheckContent(undefined, check()), false);
  assert.equal(sameCheckContent(undefined, undefined), true);
});

test("同じレジ設定なら同一と判定する", () => {
  assert.equal(sameRegisterContent(register(), register()), true);
});

test("釣銭下限や過不足の閾値が違えば同一ではない", () => {
  assert.equal(sameRegisterContent(register(), register({ changeFloor: 6000 })), false);
  assert.equal(sameRegisterContent(register(), register({ gapThreshold: 200 })), false);
});

test("名前や準備金が違えば同一ではない", () => {
  assert.equal(sameRegisterContent(register(), register({ name: "予備レジ" })), false);
  assert.equal(sameRegisterContent(register(), register({ openingTarget: 15000 })), false);
});

test("レジ設定の片方が無い場合は同一ではない", () => {
  assert.equal(sameRegisterContent(register(), undefined), false);
  assert.equal(sameRegisterContent(undefined, register()), false);
  assert.equal(sameRegisterContent(undefined, undefined), true);
});

test("想定どおりのメモなら点検メモを更新する", () => {
  const updated = applyCheckNote(data(), "check-1", "釣銭不足で補充", "");
  assert.equal(updated.checks[0].note, "釣銭不足で補充");
  assert.equal(updated.checks[0].expected, check().expected);
});

test("別のメモに変わっていれば点検メモの更新を拒否する", () => {
  const current = applyCheckNote(data(), "check-1", "先に保存したメモ", "");
  assert.equal(applyCheckNote(current, "check-1", "後から書いたメモ", ""), null);
});

test("存在しない点検のメモ更新を拒否する", () => {
  assert.equal(applyCheckNote(data(), "missing", "メモ", ""), null);
});
