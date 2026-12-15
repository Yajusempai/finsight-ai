"use client";
import { useState, type ReactNode } from "react";

export function Tabs({ tabs, label }: { tabs: { label: string; content: ReactNode }[]; label: string }) {
  const [i, setI] = useState(0);
  return (
    <div>
      <div role="tablist" aria-label={label} className="mb-3 flex gap-1">
        {tabs.map((t, k) => (
          <button key={t.label} role="tab" aria-selected={k === i} onClick={() => setI(k)}
            className={`rounded-md px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-blue-600 ${k === i ? "bg-blue-50 font-semibold text-blue-600" : "text-slate-500 hover:bg-slate-100"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{tabs[i].content}</div>
    </div>
  );
}
