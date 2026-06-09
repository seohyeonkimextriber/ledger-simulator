"use client";
import { useEffect, useState } from "react";
import { loadHistory, removeHistory, clearHistory, type HistoryEntry } from "@/lib/history";

export default function HistoryList({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (entry: HistoryEntry) => void;
}) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    const refresh = () => setEntries(loadHistory());
    refresh();
    window.addEventListener("history-updated", refresh);
    return () => window.removeEventListener("history-updated", refresh);
  }, []);

  if (entries.length === 0) {
    return (
      <div className="text-[10px] text-slate-500 px-2 py-3">
        아직 검증한 예약이 없습니다. 우측 ‘실 예약 검증’에서 코드를 입력하면 여기에 자동 저장됩니다.
      </div>
    );
  }

  const removeAndRefresh = (id: string) => {
    removeHistory(id);
    setEntries(loadHistory());
    window.dispatchEvent(new Event("history-updated"));
  };

  return (
    <div className="space-y-1">
      <div className="flex justify-end">
        <button
          onClick={() => {
            if (confirm("히스토리 전체 삭제?")) {
              clearHistory();
              setEntries([]);
              window.dispatchEvent(new Event("history-updated"));
            }
          }}
          className="text-[9px] text-slate-500 hover:text-red-400"
        >
          전체 삭제
        </button>
      </div>
      {entries.map((e) => {
        const isIssue = e.tags.some((t) => !t.startsWith("✅"));
        return (
          <div
            key={e.id}
            className={`w-full text-left px-2 py-1.5 text-xs rounded border transition group ${
              selectedId === e.id
                ? "border-blue-400 bg-blue-500/10"
                : isIssue
                ? "border-red-700/40 hover:border-red-500"
                : "border-slate-700 hover:border-slate-500"
            }`}
          >
            <div className="flex items-center justify-between">
              <button
                onClick={() => onSelect(e)}
                className="flex-1 text-left font-mono text-[10px] text-slate-200"
              >
                {e.code}
              </button>
              <button
                onClick={() => removeAndRefresh(e.id)}
                className="text-[10px] text-slate-500 opacity-0 group-hover:opacity-100 hover:text-red-400 ml-1"
              >
                ×
              </button>
            </div>
            <div className="text-[9px] text-slate-500 mt-0.5">
              {e.channel || "?"} · {e.paymentType || "?"} · {e.reservationStatus || "?"} ·{" "}
              {e.itemCount}건
            </div>
            <div className="flex flex-wrap gap-0.5 mt-1">
              {e.tags.slice(0, 2).map((t) => (
                <span
                  key={t}
                  className={`text-[9px] px-1 rounded ${
                    t.startsWith("✅")
                      ? "bg-green-900/30 text-green-300"
                      : "bg-red-900/30 text-red-300"
                  }`}
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="text-[9px] text-slate-600 mt-0.5">
              {new Date(e.fetchedAt).toLocaleString("ko-KR")}
            </div>
          </div>
        );
      })}
    </div>
  );
}
