/**
 * 月の範囲ヘルパー。
 * 集計対象月を「月初日（YYYY-MM-01）」で表し、各テーブルの絞り込みに使う境界値を返す。
 *
 * - events / shifts: timestamptz の start_at を [monthStartUtc, nextMonthStartUtc) で絞る。
 * - expenses (spent_on) / incomes (received_on): date を [firstDay, lastDay] で絞る。
 *
 * 注: タイムゾーン方針は MVP では UTC 基準で境界を作る簡易実装とする。
 *     厳密な JST 月境界が必要になった場合は docs/DECISIONS.md を更新のうえ調整する。
 */

export type MonthRange = {
  /** 'YYYY-MM-01' */
  monthStart: string;
  /** timestamptz 用 ISO（月初 00:00:00Z） */
  startIso: string;
  /** timestamptz 用 ISO（翌月初 00:00:00Z、未満で比較） */
  nextStartIso: string;
  /** date 用 'YYYY-MM-01' */
  firstDate: string;
  /** date 用 月末日 'YYYY-MM-DD' */
  lastDate: string;
};

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** year, month(1-12) から月範囲を作る。 */
export function monthRange(year: number, month: number): MonthRange {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
  const nextStart = new Date(Date.UTC(year, month, 1, 0, 0, 0));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const monthStart = `${year}-${pad(month)}-01`;
  return {
    monthStart,
    startIso: start.toISOString(),
    nextStartIso: nextStart.toISOString(),
    firstDate: monthStart,
    lastDate: `${year}-${pad(month)}-${pad(lastDay)}`,
  };
}

/** 'YYYY-MM-01' 文字列から月範囲を作る。 */
export function monthRangeFromMonthStart(monthStart: string): MonthRange {
  const [y, m] = monthStart.split("-").map(Number);
  return monthRange(y, m);
}
