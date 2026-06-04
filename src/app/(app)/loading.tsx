import { Skeleton } from "@/components/ui/skeleton";

/** ホームのローディング状態（データ取得中の Skeleton）。 */
export default function HomeLoading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-8 w-48" />
      </div>
      <Skeleton className="h-20 w-full" />
      <div className="grid grid-cols-7 gap-px">
        {Array.from({ length: 42 }).map((_, i) => (
          <Skeleton key={i} className="h-[68px] w-full" />
        ))}
      </div>
    </main>
  );
}
