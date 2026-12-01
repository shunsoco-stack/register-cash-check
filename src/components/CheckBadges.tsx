import { formatYen } from "@/lib/counts";
import type { getCheckStatus } from "@/lib/discrepancies";

type Status = ReturnType<typeof getCheckStatus>;

export function CheckBadges({ status }: { status?: Status }) {
  return (
    <div className="check-badges">
      {!status ? (
        <span className="badge warning">未点検</span>
      ) : (
        <>
          {status.isGap && <span className="badge danger">過不足あり</span>}
          {status.changeShortfall > 0 && (
            <span className="badge warning">釣銭不足 {formatYen(status.changeShortfall)}</span>
          )}
          {!status.isGap && status.changeShortfall === 0 && (
            <span className="badge good">点検済み</span>
          )}
        </>
      )}
    </div>
  );
}

export function formatSignedYen(amount: number): string {
  return amount > 0 ? "+" + formatYen(amount) : formatYen(amount);
}
