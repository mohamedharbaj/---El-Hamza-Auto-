import React from 'react';

export function SkeletonCard() {
  return (
    <div className="bg-card rounded-2xl border border-hairline overflow-hidden animate-pulse">
      <div className="aspect-[4/3] w-full bg-muted" />
      <div className="p-4 space-y-3">
        <div className="h-5 bg-muted rounded w-3/4" />
        <div className="h-6 bg-muted rounded w-1/2" />
        <div className="h-3.5 bg-muted rounded w-full" />
        <div className="pt-3 border-t border-hairline flex justify-between">
          <div className="h-3.5 bg-muted rounded w-1/4" />
          <div className="h-3.5 bg-muted rounded w-1/4" />
        </div>
      </div>
    </div>
  );
}
