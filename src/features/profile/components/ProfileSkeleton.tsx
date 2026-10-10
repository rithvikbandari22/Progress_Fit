export const ProfileSkeleton = () => {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Profile Header Skeleton */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 sm:p-8 backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-zinc-800" />
            <div className="space-y-2">
              <div className="h-6 w-48 rounded bg-zinc-800" />
              <div className="h-4 w-36 rounded bg-zinc-800/60" />
            </div>
          </div>
          <div className="h-10 w-32 rounded-lg bg-zinc-800" />
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-zinc-800/60">
          <div className="h-16 rounded-xl bg-zinc-950/40 border border-zinc-800/40" />
          <div className="h-16 rounded-xl bg-zinc-950/40 border border-zinc-800/40" />
        </div>
      </div>

      {/* Account Settings Skeleton */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 sm:p-8 backdrop-blur-sm space-y-6">
        <div className="h-5 w-40 rounded bg-zinc-800" />
        <div className="space-y-3">
          <div className="h-12 rounded-xl bg-zinc-950/40 border border-zinc-800/40" />
          <div className="h-12 rounded-xl bg-zinc-950/40 border border-zinc-800/40" />
        </div>
        <div className="pt-4 border-t border-zinc-800/60 flex justify-end">
          <div className="h-10 w-28 rounded-lg bg-zinc-800" />
        </div>
      </div>
    </div>
  )
}
