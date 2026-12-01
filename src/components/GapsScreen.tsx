"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { formatYen } from "@/lib/counts";
import { getIssues } from "@/lib/discrepancies";
import { applyCheckNote, PHASE_LABELS } from "@/lib/registers";
import { MAX_NOTE_LENGTH } from "@/lib/types";
import type { CashCheck } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import "./operations.css";

type Issue = ReturnType<typeof getIssues>[number];

function IssueNote({ check }: { check: CashCheck }) {
  const { updateData } = useApp();
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const openedNote = useRef(check.note);

  return (
    <form
      className="issue-note stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (draft === null) {
          return;
        }
        const note = draft.trim();
        let conflict = false;
        const savedOk = updateData((current) => {
          const next = applyCheckNote(current, check.id, note, openedNote.current);
          if (!next) {
            conflict = true;
            return current;
          }
          return next;
        });
        if (conflict) {
          setError(
            "別のタブでこのメモが更新されています。画面を閉じて、最新の内容を確認してからやり直してください。",
          );
          setSaved(false);
          return;
        }
        if (savedOk) {
          setDraft(null);
          setError("");
          setSaved(true);
          openedNote.current = note;
        }
      }}
    >
      <div className="field">
        <label htmlFor={id}>対応メモ</label>
        <textarea
          id={id}
          rows={2}
          maxLength={MAX_NOTE_LENGTH}
          value={draft ?? check.note}
          placeholder="例 釣銭不足で補充"
          onChange={(event) => {
            if (draft === null) {
              openedNote.current = check.note;
            }
            setDraft(event.target.value);
            setSaved(false);
            setError("");
          }}
        />
      </div>
      {error && (
        <p className="notice danger" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button
          className="button secondary"
          type="submit"
          disabled={draft === null || draft.trim() === check.note}
        >
          メモを保存
        </button>
        {saved && (
          <span role="status" className="muted">
            保存しました
          </span>
        )}
      </div>
    </form>
  );
}

function IssueCard({ issue, showNote }: { issue: Issue; showNote: boolean }) {
  const { check, register, gap, isGap, changeShortfall } = issue;
  const noteFragment =
    "issue-" +
    check.id
      .split("")
      .map((character) => character.charCodeAt(0).toString(16))
      .join("-");
  return (
    <article className="panel issue-card" id={showNote ? noteFragment : undefined}>
      <div className="section-heading">
        <div>
          <h3>
            {register.name} <span className="muted">・ {PHASE_LABELS[check.phase]}</span>
          </h3>
          <p className="muted">
            <time dateTime={check.date + "T" + check.time + "+09:00"}>
              {check.date} {check.time}
            </time>
          </p>
        </div>
        <Link className="text-link" href={"/checks/" + check.date}>
          点検を開く <Icon name="arrow" size={17} />
        </Link>
      </div>
      <div className="issue-figures">
        {isGap && (
          <span className="badge danger">
            過不足 {gap > 0 ? "+" : ""}
            {formatYen(gap)}
          </span>
        )}
        {changeShortfall > 0 && (
          <span className="badge warning">補充の目安 {formatYen(changeShortfall)}</span>
        )}
      </div>
      {showNote ? (
        <IssueNote check={check} />
      ) : (
        <a className="text-link" href={"#" + noteFragment}>
          対応メモへ <Icon name="chevron" size={17} />
        </a>
      )}
    </article>
  );
}

export function GapsScreen() {
  const { data } = useApp();
  if (!data) {
    return null;
  }

  const issues = getIssues(data);
  const gaps = issues.filter(({ isGap }) => isGap);
  const shortages = issues.filter(({ changeShortfall }) => changeShortfall > 0);

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>過不足と釣銭補充</h1>
          <p className="page-description">
            差額が設定の閾値を超えた点検と、釣銭が下限を下回った点検を確認できます。
          </p>
        </div>
      </div>
      <div className="stack issue-sections">
        <section className="stack" id="cash-gaps" aria-labelledby="cash-gaps-title">
          <div className="section-heading">
            <h2 id="cash-gaps-title">過不足あり</h2>
            <span className="badge danger">{gaps.length} 件</span>
          </div>
          {gaps.length === 0 && <p className="empty-state">閾値を超えた点検はありません。</p>}
          {gaps.map((issue) => (
            <IssueCard key={issue.check.id} issue={issue} showNote />
          ))}
        </section>
        <section className="stack" id="change-shortages" aria-labelledby="shortages-title">
          <div className="section-heading">
            <div>
              <h2 id="shortages-title">釣銭の補充</h2>
              <p className="muted">1,000円札と硬貨を合計し、下限に達するための金額を表示します。</p>
            </div>
            <span className="badge warning">{shortages.length} 件</span>
          </div>
          {shortages.length === 0 && (
            <p className="empty-state">釣銭が下限を下回った点検はありません。</p>
          )}
          {shortages.map((issue) => (
            <IssueCard key={issue.check.id} issue={issue} showNote={!issue.isGap} />
          ))}
        </section>
      </div>
    </>
  );
}
