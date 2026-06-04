import type { ShiftStatus } from "@/types/database.types";

/**
 * シフト給与計算（純粋関数）。
 *
 * 端数処理の正本ルール（docs/DECISIONS.md / CLAUDE.md §9）:
 *   net_minutes  = max(0, worked_minutes - break_minutes)
 *   shift_income = floor( net_minutes / 60 * hourly_wage_yen )   # 1円未満切り捨て
 *   切り捨ては「シフト1件ごと」に適用してから合算する。
 *   浮動小数誤差を避けるため整数演算で floor する。
 */

export type ShiftForCalc = {
  start_at: string; // ISO timestamptz
  end_at: string; // ISO timestamptz
  break_minutes: number;
  hourly_wage_yen: number;
  status: ShiftStatus;
};

/** 拘束時間（分）。end_at > start_at を前提とし、負値は 0 に丸める。 */
export function workedMinutes(startAt: string, endAt: string): number {
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();
  const diffMs = end - start;
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 0;
  return Math.floor(diffMs / 60000);
}

/** 実働時間（分）= 拘束時間 - 休憩。0未満は0。 */
export function netMinutes(shift: ShiftForCalc): number {
  return Math.max(0, workedMinutes(shift.start_at, shift.end_at) - shift.break_minutes);
}

/** 1件のシフト給与（円・1円未満切り捨て）。 */
export function shiftIncomeYen(shift: ShiftForCalc): number {
  const minutes = netMinutes(shift);
  // 整数演算で floor（浮動小数誤差を避ける）
  return Math.floor((minutes * shift.hourly_wage_yen) / 60);
}

/** 集計対象のシフトか（cancelled は集計から除外する）。 */
export function isShiftCounted(shift: Pick<ShiftForCalc, "status">): boolean {
  return shift.status !== "cancelled";
}

/**
 * フォーム入力中の給与プレビュー（純粋関数）。
 * datetime-local の値（壁時計=UTC として扱う）と休憩・時給から給与を算出する。
 * 入力が不完全・不正（end <= start 等）の場合は null を返す。
 */
export function shiftIncomePreviewYen(input: {
  startAtIso: string;
  endAtIso: string;
  breakMinutes: number;
  hourlyWageYen: number;
}): number | null {
  const { startAtIso, endAtIso, breakMinutes, hourlyWageYen } = input;
  if (!startAtIso || !endAtIso) return null;
  if (!Number.isFinite(breakMinutes) || breakMinutes < 0) return null;
  if (!Number.isFinite(hourlyWageYen) || hourlyWageYen < 0) return null;
  const worked = workedMinutes(startAtIso, endAtIso);
  if (worked <= 0) return null;
  return shiftIncomeYen({
    start_at: startAtIso,
    end_at: endAtIso,
    break_minutes: breakMinutes,
    hourly_wage_yen: hourlyWageYen,
    status: "planned",
  });
}
