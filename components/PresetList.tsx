"use client";
import { PRESETS } from "@/lib/presets";
import type { ScenarioInput } from "@/lib/simulator";

export default function PresetList({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string, scenario: ScenarioInput) => void;
}) {
  const groups = Array.from(new Set(PRESETS.map((p) => p.group)));
  return (
    <div className="space-y-3">
      {groups.map((g) => (
        <div key={g}>
          <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1 px-2">
            {g}
          </div>
          <div className="space-y-1">
            {PRESETS.filter((p) => p.group === g).map((p) => (
              <button
                key={p.id}
                onClick={() => onSelect(p.id, p.scenario)}
                className={`w-full text-left px-2 py-1.5 text-xs rounded border transition ${
                  selectedId === p.id
                    ? "border-blue-400 bg-blue-500/10 text-blue-200"
                    : "border-slate-700 hover:border-slate-500 text-slate-300"
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
