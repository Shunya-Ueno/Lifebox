/** 表示用フォーマッタ（通貨・時間）。 */

const yenFormatter = new Intl.NumberFormat("ja-JP", {
  style: "currency",
  currency: "JPY",
  maximumFractionDigits: 0,
});

/** 円表記（例: ¥9,600）。 */
export function formatYen(amount: number): string {
  return yenFormatter.format(amount);
}

/** 符号付き円表記（収入 +、支出/マイナス -）。 */
export function formatSignedYen(amount: number): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${sign}${yenFormatter.format(Math.abs(amount))}`;
}

/** 分を「H時間M分」表記に。 */
export function formatMinutes(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}分`;
  if (m === 0) return `${h}時間`;
  return `${h}時間${m}分`;
}
