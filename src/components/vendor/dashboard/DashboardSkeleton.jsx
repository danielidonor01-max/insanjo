export default function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-36 animate-pulse rounded-2xl bg-surface" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-2xl bg-surface"
          />
        ))}
      </div>

      <div className="h-72 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}