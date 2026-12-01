const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createCsv, csvFilename } = require("../src/lib/csv");
const { check, data, date, register } = require("./fixtures");

test("CSVにUTF-8 BOMとCRLFを付ける", () => {
  const csv = createCsv(data());
  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv.split("\r\n").filter(Boolean).length, 2);
});

test("点検がなくても金種を含むCSVヘッダーを出す", () => {
  const csv = createCsv(data({ checks: [] }));
  assert.equal(
    csv.slice(1).trimEnd(),
    "日付,時刻,レジ,区分,想定残高,実残高,過不足,釣銭,釣銭不足,10000円,5000円,2000円,1000円,500円,100円,50円,10円,5円,1円,その他,メモ",
  );
});

test("日付・時刻・レジ・区分と金額の列を出す", () => {
  const csv = createCsv(data({ checks: [check({ expected: 12200 })] }));
  assert.match(csv, /2026-12-01,08:45,1番レジ,開店前,12200,12000,-200,2000,0,/);
});

test("点検を日付と時刻の新しい順で出す", () => {
  const checks = [
    check({ id: "older", date: "2026-11-30", time: "20:00" }),
    check({ id: "early", time: "09:00" }),
    check({ id: "late", time: "20:15", phase: "closing" }),
  ];
  const rows = createCsv(data({ checks })).split("\r\n");
  assert.match(rows[1], /^2026-12-01,20:15,/);
  assert.match(rows[2], /^2026-12-01,09:00,/);
  assert.match(rows[3], /^2026-11-30,20:00,/);
});

test("CSV内のコンマとダブルクォートをエスケープする", () => {
  const original = data({
    registers: [register({ name: '予備,"A"' })],
    checks: [check({ note: '補充,"確認済み"' })],
  });
  const csv = createCsv(original);
  assert.ok(csv.includes(',"予備,""A""",'));
  assert.ok(csv.includes(',"補充,""確認済み"""'));
});

test("複数行のメモを引用符で囲む", () => {
  const csv = createCsv(data({ checks: [check({ note: "釣銭を補充\n記録済み" })] }));
  assert.ok(csv.includes(',"釣銭を補充\n記録済み"'));
});

for (const trigger of ["=1+1", "+1+1", "-1+1", "@SUM(A1)"]) {
  test("数式として扱われる文字列に接頭辞を付ける " + trigger, () => {
    const csv = createCsv(data({ checks: [check({ note: trigger })] }));
    assert.ok(csv.includes(",'" + trigger) || csv.includes(",\"'" + trigger + '"'));
  });
}

test("CSVファイル名に年月日を含める", () => {
  assert.equal(csvFilename(date), "レジ現金点検-2026-12-01.csv");
});
