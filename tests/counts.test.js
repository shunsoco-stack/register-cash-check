const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
  DENOMINATIONS,
  createEmptyCounts,
  calculateTotal,
  calculateGap,
  formatYen,
  formatDenomination,
} = require("../src/lib/counts");
const { check } = require("./fixtures");

const values = [10000, 5000, 2000, 1000, 500, 100, 50, 10, 5, 1];

test("1円から1万円までのすべての金種を降順で定義する", () => {
  assert.deepEqual(DENOMINATIONS, values);
});

for (const denomination of values) {
  test(denomination + "円の枚数に金種を掛ける", () => {
    const counts = { ...createEmptyCounts(), [denomination]: 3 };
    assert.equal(calculateTotal(counts), denomination * 3);
  });
}

test("すべての金種とその他を合計する", () => {
  const counts = Object.fromEntries(DENOMINATIONS.map((denomination) => [denomination, 1]));
  assert.equal(calculateTotal(counts, 234), 18900);
});

test("枚数がすべて0の場合は0円を返す", () => {
  assert.equal(calculateTotal(createEmptyCounts()), 0);
});

test("金種が空でもその他を合計する", () => {
  assert.equal(calculateTotal(createEmptyCounts(), 17), 17);
});

test("追加の金種キーは合計に含めない", () => {
  assert.equal(calculateTotal({ ...createEmptyCounts(), 100000: 8 }), 0);
});

test("金種の入力欄はそれぞれ独立したオブジェクトで初期化される", () => {
  const first = createEmptyCounts();
  const second = createEmptyCounts();
  first[100] = 2;
  assert.equal(second[100], 0);
});

const gaps = [
  [12000, 0, 0],
  [12000, 75, 75],
  [13000, 0, -1000],
  [11900, 0, 100],
];

for (const [expected, otherAmount, gap] of gaps) {
  test("実測額から想定残高を引く " + expected + " " + otherAmount, () => {
    assert.equal(calculateGap(check({ expected, otherAmount })), gap);
  });
}

test("円の表示は桁区切りを含む", () => {
  assert.match(formatYen(12345), /12,345/);
});

test("負の差額は負号を維持して表示する", () => {
  assert.match(formatYen(-12345), /[-−].*12,345/);
});

test("2千円札の金種ラベルに単位を付ける", () => {
  assert.match(formatDenomination(2000), /2,?000円/);
});
