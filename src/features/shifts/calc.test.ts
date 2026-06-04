import { describe, it, expect } from "vitest";

import {
  workedMinutes,
  netMinutes,
  shiftIncomeYen,
  isShiftCounted,
  type ShiftForCalc,
} from "./calc";

function shift(overrides: Partial<ShiftForCalc> = {}): ShiftForCalc {
  return {
    start_at: "2026-06-04T09:00:00.000Z",
    end_at: "2026-06-04T17:00:00.000Z",
    break_minutes: 0,
    hourly_wage_yen: 1000,
    status: "planned",
    ...overrides,
  };
}

describe("workedMinutes", () => {
  it("8時間勤務は480分", () => {
    expect(workedMinutes("2026-06-04T09:00:00Z", "2026-06-04T17:00:00Z")).toBe(
      480,
    );
  });

  it("end <= start は0分（負値にしない）", () => {
    expect(workedMinutes("2026-06-04T17:00:00Z", "2026-06-04T09:00:00Z")).toBe(
      0,
    );
  });

  it("日付をまたぐ夜勤も timestamptz の差で計算できる", () => {
    // 22:00 -> 翌06:00 = 8時間
    expect(workedMinutes("2026-06-04T22:00:00Z", "2026-06-05T06:00:00Z")).toBe(
      480,
    );
  });
});

describe("netMinutes（break_minutes の反映）", () => {
  it("休憩60分を差し引く（480 - 60 = 420）", () => {
    expect(netMinutes(shift({ break_minutes: 60 }))).toBe(420);
  });

  it("休憩が勤務時間を超えても0でクランプ", () => {
    expect(netMinutes(shift({ break_minutes: 600 }))).toBe(0);
  });
});

describe("shiftIncomeYen（端数処理: 1円未満切り捨て）", () => {
  it("480分 × 1000円/h = 8000円", () => {
    expect(shiftIncomeYen(shift())).toBe(8000);
  });

  it("休憩60分を差し引いた420分 × 1000円/h = 7000円", () => {
    expect(shiftIncomeYen(shift({ break_minutes: 60 }))).toBe(7000);
  });

  it("端数は floor される（87分 × 1000円/h = 1450円）", () => {
    // 87/60*1000 = 1450.0 ちょうど
    const s = shift({
      start_at: "2026-06-04T09:00:00Z",
      end_at: "2026-06-04T10:27:00Z",
      hourly_wage_yen: 1000,
    });
    expect(shiftIncomeYen(s)).toBe(1450);
  });

  it("端数が出るケースを切り捨て（10分 × 1000円/h = 166円, 166.66… を切り捨て）", () => {
    const s = shift({
      start_at: "2026-06-04T09:00:00Z",
      end_at: "2026-06-04T09:10:00Z",
      hourly_wage_yen: 1000,
    });
    // 10 * 1000 / 60 = 166.66... -> 166
    expect(shiftIncomeYen(s)).toBe(166);
  });

  it("時給0なら給与0", () => {
    expect(shiftIncomeYen(shift({ hourly_wage_yen: 0 }))).toBe(0);
  });
});

describe("isShiftCounted（cancelled の除外）", () => {
  it("planned / completed は集計対象", () => {
    expect(isShiftCounted({ status: "planned" })).toBe(true);
    expect(isShiftCounted({ status: "completed" })).toBe(true);
  });

  it("cancelled は集計対象外", () => {
    expect(isShiftCounted({ status: "cancelled" })).toBe(false);
  });
});
