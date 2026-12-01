"use client";

import { useState } from "react";
import type { ChangeEvent } from "react";
import { parseBackup, serializeBackup } from "@/lib/backup";
import { createCsv, csvFilename } from "@/lib/csv";
import { createSeedData } from "@/lib/seed";
import type { AppData } from "@/lib/types";
import { useApp } from "./AppProvider";
import { ConfirmDialog } from "./ConfirmDialog";
import { Icon } from "./Icon";

type Confirmation = { action: "import"; data: AppData } | { action: "reset" };

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupScreen() {
  const { data, today, invalidCopy, storageState, replaceData } = useApp();
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [reading, setReading] = useState(false);
  if (!data || !today) {
    return null;
  }
  const currentData = data;

  async function selectBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }

    setReading(true);
    setMessage(null);
    try {
      const imported = parseBackup(await file.text(), new Date());
      setConfirmation({ action: "import", data: imported });
    } catch {
      setMessage({
        error: true,
        text: "読み込めませんでした。JSONの内容と点検の日時を確認してください。",
      });
    } finally {
      setReading(false);
    }
  }

  function confirm() {
    if (!confirmation) {
      return;
    }

    const isImport = confirmation.action === "import";
    const replacement = isImport ? confirmation.data : createSeedData(new Date());
    const saved = replaceData(replacement);
    setConfirmation(null);

    if (saved) {
      setMessage({
        error: false,
        text: isImport ? "バックアップを読み込みました。" : "既定データに戻しました。",
      });
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>バックアップ</h1>
          <p className="page-description">
            点検記録を書き出したり、JSONから点検ノートを復元したりできます。
          </p>
        </div>
      </div>
      <div className="stack">
        {message && (
          <p
            className={message.error ? "notice danger" : "notice good"}
            role={message.error ? "alert" : "status"}
          >
            {message.text}
          </p>
        )}
        <section className="panel stack">
          <h2>データを書き出す</h2>
          <p className="muted">CSVには点検記録、JSONには点検記録とレジの設定が入ります。</p>
          <div className="actions">
            <button
              type="button"
              className="button"
              disabled={storageState === "invalid"}
              onClick={() =>
                download(createCsv(currentData), csvFilename(today), "text/csv;charset=utf-8")
              }
            >
              <Icon name="backup" /> CSVを書き出す
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={storageState === "invalid"}
              onClick={() =>
                download(
                  serializeBackup(currentData),
                  "register-cash-check-" + today + ".json",
                  "application/json",
                )
              }
            >
              <Icon name="backup" /> JSONを書き出す
            </button>
            {invalidCopy !== null && (
              <button
                type="button"
                className="button secondary"
                onClick={() =>
                  download(
                    invalidCopy,
                    "register-cash-check-保存コピー-" + today + ".txt",
                    "text/plain;charset=utf-8",
                  )
                }
              >
                <Icon name="backup" /> 元の保存データをダウンロード
              </button>
            )}
          </div>
        </section>
        <section className="panel stack">
          <h2>データを復元する</h2>
          <p className="muted">
            書き出したJSONを選択し、内容を確認してから現在のデータを置き換えます。
          </p>
          <div className="actions">
            <input
              id="backup-file"
              className="visually-hidden"
              type="file"
              accept=".json,application/json"
              onChange={selectBackup}
              disabled={reading}
            />
            <label className="button secondary file-label" htmlFor="backup-file">
              <Icon name="upload" /> バックアップを読み込む（JSON）
            </label>
          </div>
          {reading && <p role="status">ファイルを確認しています…</p>}
        </section>
        <section className="panel stack">
          <h2>既定データに戻す</h2>
          <p className="muted">
            現在の点検記録とレジの設定を、今日を基準にしたデモ用の架空データに置き換えます。
          </p>
          <div className="actions">
            <button
              type="button"
              className="button destructive"
              disabled={reading}
              onClick={() => {
                setMessage(null);
                setConfirmation({ action: "reset" });
              }}
            >
              <Icon name="reset" /> 既定データに戻す
            </button>
          </div>
        </section>
      </div>
      {confirmation && (
        <ConfirmDialog
          title={
            confirmation.action === "import"
              ? "バックアップを読み込みますか？"
              : "既定データに戻しますか？"
          }
          action={confirmation.action === "import" ? "読み込む" : "既定データに戻す"}
          onConfirm={confirm}
          onCancel={() => setConfirmation(null)}
        >
          {confirmation.action === "import" && (
            <p>
              レジ {confirmation.data.registers.length} 台、点検 {confirmation.data.checks.length}{" "}
              件を読み込みます。
            </p>
          )}
          <p>現在の保存データが置き換わります。</p>
        </ConfirmDialog>
      )}
    </>
  );
}
