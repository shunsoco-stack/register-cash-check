import { useId, useRef, useState, type FormEvent } from "react";
import {
  calculateChange,
  calculateTotal,
  createEmptyCounts,
  DENOMINATIONS,
  formatDenomination,
  formatYen,
} from "@/lib/counts";
import { getJapanDateTime, isValidTime } from "@/lib/dates";
import { findCheck, sameCheckContent, upsertCheck } from "@/lib/registers";
import {
  MAX_COUNT,
  MAX_NOTE_LENGTH,
  MAX_YEN,
  type CashCheck,
  type Denomination,
  type Phase,
  type Register,
} from "@/lib/types";
import { useApp } from "./AppProvider";
import { formatSignedYen } from "./CheckBadges";

function parseInteger(value: string, max: number, allowEmpty: boolean): number | null {
  const normalized = value.normalize("NFKC").trim();
  if (!normalized && allowEmpty) {
    return 0;
  }
  if (!/^\d+$/.test(normalized)) {
    return null;
  }

  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) && parsed <= max ? parsed : null;
}

export function CheckForm({
  register,
  phase,
  date,
  check,
  onCancel,
  onSaved,
}: {
  register: Register;
  phase: Phase;
  date: string;
  check?: CashCheck;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { today, nowTime, updateData } = useApp();
  const openedCheck = useRef(check);
  const [time, setTime] = useState(check?.time ?? nowTime);
  const [expectedText, setExpectedText] = useState(
    check ? String(check.expected) : phase === "opening" ? String(register.openingTarget) : "",
  );
  const [countInputs, setCountInputs] = useState<Partial<Record<Denomination, string>>>({});
  const [otherText, setOtherText] = useState(check?.otherAmount ? String(check.otherAmount) : "");
  const [note, setNote] = useState(check?.note ?? "");
  const [error, setError] = useState("");
  const fieldId = useId();
  const clockBeforeRecordedDay = Boolean(check && date > today);

  function countText(denomination: Denomination): string {
    const previous = check?.counts[denomination];
    return countInputs[denomination] ?? (previous ? String(previous) : "");
  }

  const counts = createEmptyCounts();
  let invalidDenomination: Denomination | undefined;
  for (const denomination of DENOMINATIONS) {
    const count = parseInteger(countText(denomination), MAX_COUNT, true);
    if (count === null) {
      invalidDenomination ??= denomination;
    } else {
      counts[denomination] = count;
    }
  }

  const expected = parseInteger(expectedText, MAX_YEN, false);
  const otherAmount = parseInteger(otherText, MAX_YEN, true);
  const total =
    invalidDenomination === undefined && otherAmount !== null
      ? calculateTotal(counts, otherAmount)
      : null;
  const gap = total !== null && expected !== null ? total - expected : null;
  const isGap = gap !== null && Math.abs(gap) > register.gapThreshold;
  const change = invalidDenomination === undefined ? calculateChange(counts) : null;
  const shortfall = change === null ? 0 : Math.max(0, register.changeFloor - change);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = getJapanDateTime(new Date());
    const futureTime = date > now.date || (date === now.date && time > now.time);

    if (!isValidTime(time) || (futureTime && time !== check?.time)) {
      setError("点検時刻には現在までの時刻を入力してください。");
      return;
    }
    if (expected === null) {
      setError(`想定残高には0〜${MAX_YEN.toLocaleString("ja-JP")}の整数を入力してください。`);
      return;
    }
    if (invalidDenomination !== undefined) {
      setError(
        `${formatDenomination(invalidDenomination)}の枚数には0〜${MAX_COUNT.toLocaleString("ja-JP")}の整数を入力してください。`,
      );
      return;
    }
    if (otherAmount === null) {
      setError(`その他の現金には0〜${MAX_YEN.toLocaleString("ja-JP")}の整数を入力してください。`);
      return;
    }

    const recordedCheck: CashCheck = {
      id: check?.id ?? crypto.randomUUID(),
      registerId: register.id,
      date,
      phase,
      time,
      expected,
      counts,
      otherAmount,
      note: note.trim(),
    };
    let conflict = false;
    const saved = updateData((current) => {
      const latest = findCheck(current, register.id, date, phase);
      if (openedCheck.current) {
        if (!sameCheckContent(latest, openedCheck.current)) {
          conflict = true;
          return current;
        }
      } else if (latest) {
        conflict = true;
        return current;
      }
      return upsertCheck(current, recordedCheck);
    });
    if (conflict) {
      setError(
        "別のタブでこの点検が更新されています。画面を閉じて、最新の内容を確認してからやり直してください。",
      );
      return;
    }
    if (!saved) {
      setError("点検を保存できませんでした。画面上の保存状態を確認してください。");
      return;
    }
    onSaved();
  }

  return (
    <form className="check-form" onSubmit={save} noValidate>
      <div className="form-grid check-form-basics">
        <div className="field">
          <label htmlFor={`${fieldId}-time`}>点検時刻（日本時間）</label>
          <input
            id={`${fieldId}-time`}
            type="time"
            value={time}
            readOnly={clockBeforeRecordedDay}
            required
            onChange={(event) => setTime(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor={`${fieldId}-expected`}>想定残高（円）</label>
          <input
            id={`${fieldId}-expected`}
            type="text"
            inputMode="numeric"
            required
            value={expectedText}
            onChange={(event) => setExpectedText(event.target.value)}
          />
          <small className="muted">
            {phase === "opening"
              ? `準備金の目安は ${formatYen(register.openingTarget)} です。`
              : "レジ締めで見込む現金残高を入力します。"}
          </small>
        </div>
      </div>

      <fieldset className="check-denominations">
        <legend>金種別の枚数</legend>
        <div className="check-denomination-grid">
          {DENOMINATIONS.map((denomination) => (
            <div className="field" key={denomination}>
              <label htmlFor={`${fieldId}-count-${denomination}`}>
                {formatDenomination(denomination)}
              </label>
              <div className="check-count-input">
                <input
                  id={`${fieldId}-count-${denomination}`}
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={countText(denomination)}
                  onChange={(event) =>
                    setCountInputs((previous) => ({
                      ...previous,
                      [denomination]: event.target.value,
                    }))
                  }
                />
                <span aria-hidden="true">枚</span>
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor={`${fieldId}-other`}>その他の現金（円・任意）</label>
        <input
          id={`${fieldId}-other`}
          className="check-other-input"
          type="text"
          inputMode="numeric"
          placeholder="0"
          value={otherText}
          onChange={(event) => setOtherText(event.target.value)}
        />
      </div>

      <div className="check-form-summary">
        <dl className="check-metrics">
          <div>
            <dt>点検合計</dt>
            <dd className="yen">{total === null ? "—" : formatYen(total)}</dd>
          </div>
          <div>
            <dt>過不足</dt>
            <dd className={isGap ? "yen check-gap-amount" : "yen"}>
              {gap === null ? "—" : formatSignedYen(gap)}
            </dd>
          </div>
          <div>
            <dt>釣銭の合計</dt>
            <dd className="yen">{change === null ? "—" : formatYen(change)}</dd>
          </div>
        </dl>
        <p className="muted">釣銭の下限 {formatYen(register.changeFloor)}（1,000円札以下）</p>
        {shortfall > 0 && (
          <p className="check-replenishment">補充の目安は {formatYen(shortfall)} です。</p>
        )}
      </div>

      <div className="field">
        <label htmlFor={`${fieldId}-note`}>点検メモ（任意）</label>
        <textarea
          id={`${fieldId}-note`}
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          placeholder="釣銭不足で補充、入力誤りなど"
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      {error && (
        <p className="notice check-form-error" role="alert">
          {error}
        </p>
      )}
      <div className="check-form-actions">
        <button type="button" className="button secondary" onClick={onCancel}>
          キャンセル
        </button>
        <button type="submit" className="button">
          点検を保存
        </button>
      </div>
    </form>
  );
}
