/**
 * 日時ユーティリティ。
 *
 * MVP 方針（docs/DECISIONS.md）: 単一ユーザー前提のため、入力された壁時計時刻を
 * そのまま UTC として保存・表示する（タイムゾーン変換をしない）。
 * これにより「入力した時刻 = 表示される時刻 = カレンダー上の日」が常に一致し、
 * 早朝の予定が前日にずれる等の off-by-one を避ける。
 * 既存の月範囲ヘルパー（month-range.ts）も UTC 基準のため整合する。
 */

/** <input type="datetime-local"> の値（'YYYY-MM-DDTHH:mm'）を ISO(UTC, 'Z') に変換。 */
export function localInputToIso(value: string): string {
  if (!value) return value;
  // 秒が無ければ補う。末尾に Z を付け、壁時計を UTC として扱う。
  const withSeconds = value.length === 16 ? `${value}:00` : value;
  return `${withSeconds}Z`;
}

/** ISO(UTC) を <input type="datetime-local"> 用の 'YYYY-MM-DDTHH:mm' に戻す。 */
export function isoToLocalInput(iso: string): string {
  return iso.slice(0, 16);
}

/** ISO(UTC) からカレンダー日キー 'YYYY-MM-DD' を取り出す（UTC 基準）。 */
export function dateKeyFromIso(iso: string): string {
  return iso.slice(0, 10);
}

/** ISO(UTC) から 'HH:mm' を取り出す。 */
export function formatTimeUtc(iso: string): string {
  return iso.slice(11, 16);
}

/** 'YYYY-MM-DD' を「M月D日(曜)」表記に（UTC 基準で曜日を算出）。 */
export function formatDateJa(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const weekday = ["日", "月", "火", "水", "木", "金", "土"][
    new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  ];
  return `${m}月${d}日(${weekday})`;
}

/** 当日の 'YYYY-MM-DD'（UTC）。 */
export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}
