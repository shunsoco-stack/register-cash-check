"use client";

import Link from "next/link";
import { useState } from "react";
import { formatYen } from "@/lib/counts";
import { removeRegister, sameRegisterContent, upsertRegister } from "@/lib/registers";
import type { Register } from "@/lib/types";
import { useApp } from "./AppProvider";
import { ConfirmDialog } from "./ConfirmDialog";
import { Icon } from "./Icon";
import { RegisterForm } from "./RegisterForm";
import "./operations.css";

export function RegistersScreen() {
  const { data, updateData } = useApp();
  const [editing, setEditing] = useState<{ register?: Register } | null>(null);
  const [removing, setRemoving] = useState<Register | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  if (!data) {
    return null;
  }

  function save(register: Register) {
    const opened = editing?.register;
    let conflict = false;
    let duplicateName = false;
    const saved = updateData((current) => {
      if (
        current.registers.some((other) => other.id !== register.id && other.name === register.name)
      ) {
        duplicateName = true;
        return current;
      }
      const latest = current.registers.find((item) => item.id === register.id);
      if (opened) {
        if (!sameRegisterContent(latest, opened)) {
          conflict = true;
          return current;
        }
      } else if (latest) {
        conflict = true;
        return current;
      }
      return upsertRegister(current, register);
    });
    if (duplicateName) {
      setMessage({ error: true, text: "同じ名前のレジが登録されています。" });
      return;
    }
    if (conflict) {
      setMessage({
        error: true,
        text: "別のタブでこのレジの設定が更新されています。画面を閉じて、最新の内容を確認してからやり直してください。",
      });
      return;
    }
    if (saved) {
      setEditing(null);
      setMessage({ error: false, text: register.name + "を保存しました。" });
    }
  }

  function remove() {
    if (!removing) {
      return;
    }

    try {
      if (updateData((current) => removeRegister(current, removing.id))) {
        setMessage({ error: false, text: removing.name + "を削除しました。" });
      }
    } catch {
      setMessage({ error: true, text: "点検記録が残っているレジは削除できません。" });
    }
    setRemoving(null);
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>レジ管理</h1>
          <p className="page-description">
            点検するレジと、準備金・釣銭・過不足の基準を設定します。
          </p>
        </div>
        {!editing && (
          <button
            className="button"
            type="button"
            onClick={() => {
              setMessage(null);
              setEditing({});
            }}
          >
            <Icon name="plus" /> レジを追加
          </button>
        )}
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
        {editing && (
          <RegisterForm
            key={editing.register?.id ?? ""}
            register={editing.register}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        )}
        {data.registers.length === 0 && (
          <p className="empty-state">レジを追加すると、開店前と閉店後の点検を入力できます。</p>
        )}
        <div className="register-grid">
          {data.registers.map((register) => {
            const checkCount = data.checks.filter(
              (check) => check.registerId === register.id,
            ).length;
            return (
              <article className="panel stack" key={register.id}>
                <header className="register-card-heading">
                  <span className="operation-icon">
                    <Icon name="register" size={22} />
                  </span>
                  <div>
                    <h2>{register.name}</h2>
                    <p className="muted">点検記録 {checkCount} 件</p>
                  </div>
                </header>
                <dl className="money-details">
                  <div>
                    <dt>開店時の準備金</dt>
                    <dd>{formatYen(register.openingTarget)}</dd>
                  </div>
                  <div>
                    <dt>釣銭の下限</dt>
                    <dd>{formatYen(register.changeFloor)}</dd>
                  </div>
                  <div>
                    <dt>過不足の閾値</dt>
                    <dd>{formatYen(register.gapThreshold)}</dd>
                  </div>
                </dl>
                <div className="actions">
                  <button
                    className="button secondary"
                    type="button"
                    onClick={() => {
                      setMessage(null);
                      setEditing({ register });
                    }}
                  >
                    設定を変更
                  </button>
                  <button
                    className="button ghost"
                    type="button"
                    disabled={checkCount > 0}
                    onClick={() => {
                      setMessage(null);
                      setRemoving(register);
                    }}
                  >
                    削除
                  </button>
                </div>
                {checkCount > 0 && (
                  <p className="muted operation-small">点検記録が残っているため削除できません。</p>
                )}
              </article>
            );
          })}
        </div>
        {data.registers.length > 0 && (
          <Link className="text-link" href="/checks">
            点検一覧へ <Icon name="arrow" size={17} />
          </Link>
        )}
      </div>
      {removing && (
        <ConfirmDialog
          title="レジを削除しますか？"
          action="削除"
          onConfirm={remove}
          onCancel={() => setRemoving(null)}
        >
          <p>「{removing.name}」をレジ一覧から削除します。</p>
        </ConfirmDialog>
      )}
    </>
  );
}
