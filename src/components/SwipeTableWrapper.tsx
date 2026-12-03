"use client";

import { MoveHorizontal } from "lucide-react";

export function SwipeTableWrapper({
  children,
  hint = "Geser tabel ke kiri/kanan untuk melihat semua kolom",
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 lg:hidden">
        <MoveHorizontal className="h-3.5 w-3.5 shrink-0" />
        <span>{hint}</span>
      </div>
      <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white [-webkit-overflow-scrolling:touch]">
        {children}
      </div>
    </div>
  );
}
