import { describe, it, expect } from "vitest";

import { shiftIncomePreviewYen } from "./calc";
import { localInputToIso } from "@/lib/datetime";

describe("shiftIncomePreviewYen（フォーム入力中の給与プレビュー）", () => {
  it("datetime-local 値から給与を算出する（8時間×1000円=8000円）", () => {
    const yen = shiftIncomePreviewYen({
      startAtIso: localInputToIso("2026-06-04T09:00"),
      endAtIso: localInputToIso("2026-06-04T17:00"),
      breakMinutes: 0,
      hourlyWageYen: 1000,
    });
    expect(yen).toBe(8000);
  });

  it("休憩を差し引く（8h - 60min = 420min × 1000 = 7000円）", () => {
    const yen = shiftIncomePreviewYen({
      startAtIso: localInputToIso("2026-06-04T09:00"),
      endAtIso: localInputToIso("2026-06-04T17:00"),
      breakMinutes: 60,
      hourlyWageYen: 1000,
    });
    expect(yen).toBe(7000);
  });

  it("端数は floor される（10分×1000円=166円）", () => {
    const yen = shiftIncomePreviewYen({
      startAtIso: localInputToIso("2026-06-04T09:00"),
      endAtIso: localInputToIso("2026-06-04T09:10"),
      breakMinutes: 0,
      hourlyWageYen: 1000,
    });
    expect(yen).toBe(166);
  });

  it("開始・終了が未入力なら null", () => {
    expect(
      shiftIncomePreviewYen({
        startAtIso: "",
        endAtIso: "",
        breakMinutes: 0,
        hourlyWageYen: 1000,
      }),
    ).toBeNull();
  });

  it("終了が開始以前なら null（プレビュー非表示）", () => {
    expect(
      shiftIncomePreviewYen({
        startAtIso: localInputToIso("2026-06-04T17:00"),
        endAtIso: localInputToIso("2026-06-04T09:00"),
        breakMinutes: 0,
        hourlyWageYen: 1000,
      }),
    ).toBeNull();
  });
});
