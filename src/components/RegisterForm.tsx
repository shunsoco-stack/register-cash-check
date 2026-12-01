"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { MAX_NAME_LENGTH, MAX_YEN } from "@/lib/types";
import type { Register } from "@/lib/types";

type Props = {
  register?: Register;
  onSave: (register: Register) => void;
  onCancel: () => void;
};

const amountFields = [
  { key: "openingTarget", label: "開店時の準備金（円）", initial: 20_000 },
  { key: "changeFloor", label: "釣銭の下限（円）", initial: 5_000 },
  { key: "gapThreshold", label: "過不足の閾値（円）", initial: 100 },
] as const;

export function RegisterForm({ register, onSave, onCancel }: Props) {
  const id = useId();
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();

    if (!name || /[\p{Cc}]/u.test(name)) {
      setError("レジ名を入力してください。");
      return;
    }

    const openingTarget = Number(fields.get("openingTarget"));
    const changeFloor = Number(fields.get("changeFloor"));
    const gapThreshold = Number(fields.get("gapThreshold"));
    if (
      [openingTarget, changeFloor, gapThreshold].some(
        (amount) => !Number.isSafeInteger(amount) || amount < 0 || amount > MAX_YEN,
      )
    ) {
      setError("金額を0円以上の整数で入力してください。");
      return;
    }

    setError("");
    onSave({
      id: register?.id ?? "register-" + crypto.randomUUID(),
      name,
      openingTarget,
      changeFloor,
      gapThreshold,
    });
  }

  return (
    <form className="panel stack" onSubmit={submit} aria-labelledby={id + "-heading"}>
      <h2 id={id + "-heading"}>{register ? "レジの設定を変更" : "レジを追加"}</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor={id + "-name"}>レジ名</label>
          <input
            id={id + "-name"}
            name="name"
            defaultValue={register?.name}
            maxLength={MAX_NAME_LENGTH}
            placeholder="例 3番レジ"
            required
          />
        </div>
        {amountFields.map(({ key, label, initial }) => (
          <div className="field" key={key}>
            <label htmlFor={id + "-" + key}>{label}</label>
            <input
              id={id + "-" + key}
              name={key}
              type="number"
              inputMode="numeric"
              defaultValue={register?.[key] ?? initial}
              min={0}
              max={MAX_YEN}
              step={1}
              required
            />
          </div>
        ))}
      </div>
      {error && (
        <p className="notice danger" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="button" type="submit">
          保存する
        </button>
        <button className="button secondary" type="button" onClick={onCancel}>
          キャンセル
        </button>
      </div>
    </form>
  );
}
