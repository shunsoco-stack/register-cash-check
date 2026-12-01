const assert = require("node:assert/strict");
const { test } = require("node:test");
const { parseBackup, serializeBackup, validateData } = require("../src/lib/backup");
const { check, data, now, register } = require("./fixtures");

test("バックアップを書き出して同じ内容を読み込める", () => {
  const original = data({ checks: [check({ note: "釣銭不足で補充\n確認済み" })] });
  assert.deepEqual(parseBackup(serializeBackup(original), now), original);
});

test("点検・レジがともに空のバックアップも読み込める", () => {
  const original = data({ registers: [], checks: [] });
  assert.deepEqual(parseBackup(serializeBackup(original), now), original);
});

test("現在の日本時間と一致する点検のインポートを許す", () => {
  const original = data({ checks: [check({ time: "10:30" })] });
  assert.deepEqual(parseBackup(serializeBackup(original), now), original);
});

test("1分でも未来の点検をインポートしない", () => {
  const future = data({ checks: [check({ time: "10:31" })] });
  assert.throws(() => parseBackup(serializeBackup(future), now));
});

test("翌日の閉店点検をインポートしない", () => {
  const future = data({ checks: [check({ date: "2026-12-02", time: "00:00", phase: "closing" })] });
  assert.throws(() => parseBackup(serializeBackup(future), now));
});

test("未来の点検でも時刻の検証を省いた保存構造の検証は通る", () => {
  const original = data({ checks: [check({ date: "2026-12-02", time: "23:59" })] });
  assert.deepEqual(validateData(original), original);
});

const countsWithMissingCoin = { ...check().counts };
delete countsWithMissingCoin[1];

const invalidBackups = [
  ["null", null],
  ["配列", []],
  ["知らないバージョン", data({ version: 2 })],
  ["型が違うバージョン", data({ version: "1" })],
  ["空の店舗名", data({ storeName: "  " })],
  ["制御文字を含む店舗名", data({ storeName: "店\u0000舗" })],
  ["レジの配列がない", data({ registers: {} })],
  ["点検の配列がない", data({ checks: null })],
  ["重複するレジID", data({ registers: [register(), register()] })],
  ["重複する点検ID", data({ checks: [check(), check({ date: "2026-11-30" })] })],
  ["同じレジ、日付、区分の点検", data({ checks: [check(), check({ id: "second" })] })],
  ["存在しないレジを参照", data({ checks: [check({ registerId: "unknown" })] })],
  ["空のレジ名", data({ registers: [register({ name: "\t" })] })],
  ["長すぎるレジ名", data({ registers: [register({ name: "あ".repeat(61) })] })],
  ["負の準備金", data({ registers: [register({ openingTarget: -1 })] })],
  ["小数の釣銭下限", data({ registers: [register({ changeFloor: 10.5 })] })],
  ["範囲を超えた過不足閾値", data({ registers: [register({ gapThreshold: 1_000_000_000 })] })],
  ["存在しない日付", data({ checks: [check({ date: "2026-11-31" })] })],
  ["日付の書式違い", data({ checks: [check({ date: "2026-11-1" })] })],
  ["存在しない時刻", data({ checks: [check({ time: "24:00" })] })],
  ["区分が未知", data({ checks: [check({ phase: "break" })] })],
  ["負の想定残高", data({ checks: [check({ expected: -1 })] })],
  ["文字列の想定残高", data({ checks: [check({ expected: "12000" })] })],
  ["負のその他金額", data({ checks: [check({ otherAmount: -1 })] })],
  ["金種が不足", data({ checks: [check({ counts: countsWithMissingCoin })] })],
  ["負の枚数", data({ checks: [check({ counts: { ...check().counts, 1: -1 } })] })],
  ["小数の枚数", data({ checks: [check({ counts: { ...check().counts, 5: 1.5 } })] })],
  ["範囲を超えた枚数", data({ checks: [check({ counts: { ...check().counts, 10: 1_000_000 } })] })],
  ["メモの型が違う", data({ checks: [check({ note: 123 })] })],
  ["長すぎるメモ", data({ checks: [check({ note: "あ".repeat(121) })] })],
];

for (const [label, value] of invalidBackups) {
  test("不正なバックアップの取り込みを拒否する " + label, () => {
    assert.equal(validateData(value), null);
    assert.throws(() => parseBackup(JSON.stringify(value), now));
  });
}

for (const raw of ["", " \n", "{", "有効なJSONではありません"]) {
  test("JSONと解釈できないバックアップを拒否する " + JSON.stringify(raw), () => {
    assert.throws(() => parseBackup(raw, now));
  });
}
