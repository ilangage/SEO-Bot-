'use client';

export function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 p-4 bg-card rounded-lg border border-border animate-pulse"
        >
          <div className="h-6 bg-muted rounded w-32" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-muted rounded w-20" />
            <div className="h-3 bg-muted rounded w-16" />
          </div>
          <div className="h-6 bg-muted rounded w-16" />
          <div className="h-6 bg-muted rounded w-20" />
          <div className="h-6 bg-muted rounded w-16" />
          <div className="h-6 bg-muted rounded w-10" />
        </div>
      ))}
    </div>
  );
}
