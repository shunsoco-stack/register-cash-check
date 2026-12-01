"use client";

import Link from "next/link";
import { recentDates } from "@/lib/dates";
import { getDailySummary } from "@/lib/discrepancies";
import { getPendingChecks, PHASE_LABELS } from "@/lib/registers";
import { useApp } from "./AppProvider";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";
import "./home.css";

type MetricProps = {
  icon: IconName;
  tone: string;
  label: string;
  value: number;
  detail: string;
  href: string;
};

function Metric({ icon, tone, label, value, detail, href }: MetricProps) {
  return (
    <Link className={"metric-card " + tone} href={href}>
      <span className="metric-icon">
        <Icon name={icon} size={21} />
      </span>
      <span className="metric-body">
        <span className="metric-label">{label}</span>
        <span className="metric-value">
          {value}
          <small>件</small>
        </span>
        <span className="metric-detail">{detail}</span>
      </span>
      <span className="metric-arrow">
        <Icon name="chevron" size={18} />
      </span>
    </Link>
  );
}

export function HomeScreen() {
  const { data, today } = useApp();
  if (!data || !today) {
    return null;
  }

  const week = recentDates(today).map((date) => getDailySummary(data, date));
  const pending = getPendingChecks(data, today);
  const daily = getDailySummary(data, today);
  const gapCount = week.reduce((total, day) => total + day.gaps, 0);
  const shortageCount = week.reduce((total, day) => total + day.changeShortages, 0);

  return (
    <div className="home-screen">
      <section className="home-hero" aria-labelledby="home-heading">
        <div className="hero-content">
          <p className="hero-date">
            <Icon name="calendar" size={16} />
            <time dateTime={today}>{today}</time>
            <span>日本時間</span>
          </p>
          <h1 id="home-heading">今日の点検</h1>
          <p>レジごとの点検状況と、確認が必要な過不足・釣銭不足をまとめました。</p>
        </div>
        <div className="hero-illustration" aria-hidden="true">
          <div className="hero-note hero-note-back" />
          <div className="hero-note hero-note-front">
            <Icon name="checks" size={70} />
          </div>
          <div className="hero-coin hero-coin-back">¥</div>
          <div className="hero-coin hero-coin-front">¥</div>
        </div>
      </section>

      <section className="metrics" aria-label="優先して確認する項目">
        <Metric
          icon="clock"
          tone="pending"
          label="今日の未点検"
          value={pending.length}
          detail={"全" + data.registers.length * 2 + "件の点検予定"}
          href={"/checks/" + today}
        />
        <Metric
          icon="gaps"
          tone="gaps"
          label="過不足あり"
          value={gapCount}
          detail={"直近5日間・今日 " + daily.gaps + "件"}
          href="/gaps#cash-gaps"
        />
        <Metric
          icon="coins"
          tone="change"
          label="釣銭不足"
          value={shortageCount}
          detail={"直近5日間・今日 " + daily.changeShortages + "件"}
          href="/gaps#change-shortages"
        />
      </section>

      <div className="home-columns">
        <section className="panel home-panel" aria-labelledby="pending-heading">
          <div className="section-heading">
            <div>
              <h2 id="pending-heading">今日の未点検</h2>
              <p className="muted">開店前・閉店後の点検が必要なレジ</p>
            </div>
            <Link className="text-link" href={"/checks/" + today}>
              今日の点検へ <Icon name="arrow" size={17} />
            </Link>
          </div>
          {pending.length === 0 ? (
            <p className="empty-state">
              {data.registers.length
                ? "今日の点検は完了しました。"
                : "点検するレジを登録してください。"}
            </p>
          ) : (
            <ul className="pending-list">
              {pending.map(({ register, phase }) => (
                <li key={register.id + phase}>
                  <Link href={"/checks/" + today}>
                    <span className="pending-register">
                      <Icon name="register" size={19} />
                      {register.name}
                    </span>
                    <span className="badge warning">{PHASE_LABELS[phase]}</span>
                    <Icon name="chevron" size={17} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel home-panel" aria-labelledby="daily-heading">
          <div className="section-heading">
            <div>
              <h2 id="daily-heading">日次の見通し</h2>
              <p className="muted">今日からさかのぼる5日間</p>
            </div>
          </div>
          <div className="scroll-table daily-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">点検日</th>
                  <th scope="col">未点検</th>
                  <th scope="col">過不足</th>
                  <th scope="col">釣銭不足</th>
                </tr>
              </thead>
              <tbody>
                {week.map((day) => (
                  <tr key={day.date}>
                    <th scope="row">
                      <Link href={"/checks/" + day.date}>
                        <time dateTime={day.date}>{day.date}</time>
                        {day.date === today && <span className="today-mark">今日</span>}
                      </Link>
                    </th>
                    <td>{day.pending}</td>
                    <td className={day.gaps ? "amount-danger" : undefined}>{day.gaps}</td>
                    <td className={day.changeShortages ? "amount-warning" : undefined}>
                      {day.changeShortages}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
