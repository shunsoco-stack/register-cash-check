"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState } from "react";
import { getCheckSlots, type CheckSlot } from "@/lib/check-slots";
import { formatYen } from "@/lib/counts";
import { getCheckStatus } from "@/lib/discrepancies";
import { PHASE_LABELS } from "@/lib/registers";
import { useApp } from "./AppProvider";
import { CheckBadges, formatSignedYen } from "./CheckBadges";
import { CheckForm } from "./CheckForm";

function CheckEntry({
  entry,
  date,
  editable,
  active,
  onOpen,
  onClose,
  onSaved,
}: {
  entry: CheckSlot;
  date: string;
  editable: boolean;
  active: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { register, phase, check } = entry;
  const status = check ? getCheckStatus(check, register) : undefined;
  const formId = useId();
  const formToggle = useRef<HTMLButtonElement>(null);
  const phaseLabel = PHASE_LABELS[phase];
  const action = active ? "入力を閉じる" : check ? "点検を編集" : "点検を入力";

  function closeForm() {
    onClose();
    formToggle.current?.focus();
  }

  return (
    <li className={check ? "panel check-entry" : "panel check-entry check-entry-pending"}>
      <div className="check-entry-heading">
        <div>
          <CheckBadges status={status} />
          <h2>
            {register.name}
            <span>{phaseLabel}</span>
          </h2>
          {check ? (
            <p className="muted">
              点検時刻 <time dateTime={check.time}>{check.time}</time>
            </p>
          ) : (
            <p className="muted">
              {phase === "opening" ? `準備金の目安 ${formatYen(register.openingTarget)} ／ ` : ""}
              釣銭の下限 {formatYen(register.changeFloor)}
            </p>
          )}
        </div>
        {editable && (
          <button
            ref={formToggle}
            type="button"
            className={check || active ? "button secondary" : "button"}
            aria-label={`${register.name}の${phaseLabel}の${action}`}
            aria-expanded={active}
            aria-controls={formId}
            onClick={active ? closeForm : onOpen}
          >
            {action}
          </button>
        )}
      </div>
      {check && status && (
        <>
          <dl className="check-metrics">
            <div>
              <dt>点検合計</dt>
              <dd className="yen">{formatYen(status.total)}</dd>
            </div>
            <div>
              <dt>想定残高</dt>
              <dd className="yen">{formatYen(check.expected)}</dd>
            </div>
            <div>
              <dt>過不足</dt>
              <dd className={status.isGap ? "yen check-gap-amount" : "yen"}>
                {formatSignedYen(status.gap)}
              </dd>
            </div>
          </dl>
          {status.changeShortfall > 0 && (
            <p className="check-replenishment">
              補充の目安は {formatYen(status.changeShortfall)} です。
            </p>
          )}
          {check.note && <p className="check-entry-note">{check.note}</p>}
        </>
      )}
      <div id={formId}>
        {active && (
          <CheckForm
            register={register}
            phase={phase}
            date={date}
            check={check}
            onCancel={closeForm}
            onSaved={() => {
              closeForm();
              onSaved(`${register.name}の${phaseLabel}の点検を保存しました。`);
            }}
          />
        )}
      </div>
    </li>
  );
}

export function CheckDay({ date }: { date: string }) {
  const { data, today } = useApp();
  const [activeKey, setActiveKey] = useState("");
  const [message, setMessage] = useState("");
  const entries = useMemo(
    () => (data ? getCheckSlots(data.registers, data.checks, date) : []),
    [data, date],
  );
  const pending = entries.filter((entry) => !entry.check).length;
  const isFuture = Boolean(today && date > today);
  const isToday = date === today;

  return (
    <div className="stack">
      <header className="page-heading check-heading">
        <div>
          <p className="eyebrow">日別点検</p>
          <h1>
            <time dateTime={date}>{date}</time>
          </h1>
          <p className="page-description">各レジの開店前・閉店後の現金点検（日本時間）</p>
        </div>
        <Link href="/checks" className="button secondary">
          点検一覧へ戻る
        </Link>
      </header>

      <p className="check-save-message" role="status">
        {message}
      </p>
      {isFuture && <p className="notice">新しい点検は、日本時間でこの日になると入力できます。</p>}

      {!data ? (
        <p className="empty-state" role="status">
          点検状況を読み込んでいます。
        </p>
      ) : entries.length === 0 ? (
        <div className="panel empty-state">
          <p>点検するレジを登録してください。</p>
          <Link href="/registers" className="button secondary">
            レジ管理を開く
          </Link>
        </div>
      ) : (
        <>
          <div className="check-day-summary">
            {isToday && <span className="badge neutral">今日</span>}
            <span className={pending ? "badge warning" : "badge good"}>未点検 {pending} 件</span>
            <span className="badge neutral">点検済み {entries.length - pending} 件</span>
          </div>
          <ul className="check-entry-list">
            {entries.map((entry) => {
              const key = `${entry.register.id}-${entry.phase}`;

              return (
                <CheckEntry
                  key={key}
                  entry={entry}
                  date={date}
                  editable={Boolean(today) && (!isFuture || Boolean(entry.check))}
                  active={activeKey === key}
                  onOpen={() => {
                    setMessage("");
                    setActiveKey(key);
                  }}
                  onClose={() => setActiveKey("")}
                  onSaved={setMessage}
                />
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
