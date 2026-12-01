"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { getCheckSlots, groupChecksByDate } from "@/lib/check-slots";
import { formatYen } from "@/lib/counts";
import { isValidDate } from "@/lib/dates";
import { getCheckStatus } from "@/lib/discrepancies";
import { PHASE_LABELS } from "@/lib/registers";
import type { CashCheck, Register } from "@/lib/types";
import { useApp } from "./AppProvider";
import { CheckBadges, formatSignedYen } from "./CheckBadges";

function CheckHistoryDay({
  date,
  checks,
  registers,
  today,
}: {
  date: string;
  checks: CashCheck[];
  registers: Register[];
  today: string;
}) {
  const rows = getCheckSlots(registers, checks, date);

  return (
    <section className="panel check-history-day">
      <div className="check-history-heading">
        <h2>
          <time dateTime={date}>{date}</time>
          {date === today && <span className="badge neutral">今日</span>}
        </h2>
        <Link href={`/checks/${date}`} className="button secondary">
          この日の点検を開く
        </Link>
      </div>
      <div
        className="scroll-table check-history-table"
        role="region"
        tabIndex={0}
        aria-label={`${date}の点検一覧`}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">レジ・点検</th>
              <th scope="col">時刻</th>
              <th scope="col">点検合計</th>
              <th scope="col">過不足</th>
              <th scope="col">状況</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ register, phase, check }) => {
              const status = check ? getCheckStatus(check, register) : undefined;

              return (
                <tr key={`${register.id}-${phase}`}>
                  <th scope="row">
                    <span className="check-history-register">{register.name}</span>
                    <small className="muted">{PHASE_LABELS[phase]}</small>
                  </th>
                  <td>{check ? <time dateTime={check.time}>{check.time}</time> : "—"}</td>
                  <td className="yen">{status ? formatYen(status.total) : "—"}</td>
                  <td className={status?.isGap ? "yen check-gap-amount" : "yen"}>
                    {status ? formatSignedYen(status.gap) : "—"}
                  </td>
                  <td>
                    <CheckBadges status={status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ChecksList() {
  const { data, today } = useApp();
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedRegister, setSelectedRegister] = useState("");
  const checksByDate = useMemo(() => groupChecksByDate(data?.checks ?? []), [data]);
  const allRegisters = data?.registers ?? [];
  const registerFilter = allRegisters.some((register) => register.id === selectedRegister)
    ? selectedRegister
    : "";
  const registers = registerFilter
    ? allRegisters.filter((register) => register.id === registerFilter)
    : allRegisters;
  const validFilter = !selectedDate || isValidDate(selectedDate);
  const dates = selectedDate
    ? [selectedDate]
    : [...new Set([today, ...checksByDate.keys()])]
        .filter(Boolean)
        .sort((left, right) => right.localeCompare(left));

  return (
    <div className="stack">
      <header className="page-heading check-heading">
        <div>
          <h1>点検一覧</h1>
          <p className="page-description">
            日付とレジで絞り込み、開店前・閉店後の現金点検を確認します。
          </p>
        </div>
        {today && (
          <Link className="button" href={`/checks/${today}`}>
            今日の点検を開く
          </Link>
        )}
      </header>

      {data && (
        <section className="panel check-filters" aria-label="点検一覧の絞り込み">
          <div className="field">
            <label htmlFor="checks-date">日付</label>
            <input
              id="checks-date"
              type="date"
              min="0001-01-01"
              max="9999-12-31"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="checks-register">レジ</label>
            <select
              id="checks-register"
              value={registerFilter}
              onChange={(event) => setSelectedRegister(event.target.value)}
            >
              <option value="">すべてのレジ</option>
              {allRegisters.map((register) => (
                <option key={register.id} value={register.id}>
                  {register.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="button secondary"
            disabled={!selectedDate && !registerFilter}
            onClick={() => {
              setSelectedDate("");
              setSelectedRegister("");
            }}
          >
            絞り込みを解除
          </button>
        </section>
      )}

      {!validFilter ? (
        <p className="notice" role="alert">
          日付を YYYY-MM-DD で選んでください。
        </p>
      ) : !data ? (
        <p className="empty-state" role="status">
          点検一覧を読み込んでいます。
        </p>
      ) : registers.length === 0 ? (
        <div className="panel empty-state">
          <p>点検するレジを登録してください。</p>
          <Link href="/registers" className="button secondary">
            レジ管理を開く
          </Link>
        </div>
      ) : (
        dates.map((date) => (
          <CheckHistoryDay
            key={date}
            date={date}
            checks={checksByDate.get(date) ?? []}
            registers={registers}
            today={today}
          />
        ))
      )}
    </div>
  );
}
