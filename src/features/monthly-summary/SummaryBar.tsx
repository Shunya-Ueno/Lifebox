import { cn } from "@/lib/utils";
import { summaryViewModel } from "@/features/calendar/calc";
import type { MonthlySummary } from "./calc";

/**
 * コンパクトな月間サマリー。
 * 「月末予測残高」を主役に、補助指標を小さく並べる。カレンダーを主役に保つため高さを抑える。
 */
export function SummaryBar({ summary }: { summary: MonthlySummary }) {
  const vm = summaryViewModel(summary);

  return (
    <section
      aria-label="月間サマリー"
      className="rounded-lg border bg-card p-3"
    >
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-muted-foreground">{vm.headline.label}</span>
        <span className="text-2xl font-bold tabular-nums">
          {vm.headline.value}
        </span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-4">
        {vm.items.map((item) => (
          <div key={item.key} className="flex justify-between gap-1 text-xs">
            <dt className="text-muted-foreground">{item.label}</dt>
            <dd
              className={cn(
                "font-medium tabular-nums",
                item.tone === "income" && "text-income",
                item.tone === "expense" && "text-expense",
              )}
            >
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
