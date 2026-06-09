"use client";
import { useState } from "react";
import { GLOSSARY, READ_GUIDE, PARTY_EXPLAIN, DIM_EXPLAIN } from "@/lib/explain";

export default function HelpDrawer() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-xs px-3 py-1 rounded border border-slate-700 hover:border-blue-400 hover:text-blue-300 transition"
      >
        ❓ 도움말 / 용어 설명
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="flex-1 bg-black/60 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="w-[480px] bg-slate-900 border-l border-slate-700 p-6 overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold">📖 도움말</h2>
              <button
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-white text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <section className="mb-6">
              <h3 className="text-sm font-semibold text-blue-300 mb-3">처음 방문하셨나요?</h3>
              <div className="space-y-3">
                {READ_GUIDE.map((g) => (
                  <div key={g.title} className="border border-slate-700 rounded p-3">
                    <div className="text-sm font-medium mb-1">
                      {g.icon} {g.title}
                    </div>
                    <div className="text-xs text-slate-400 leading-relaxed">{g.desc}</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="mb-6">
              <h3 className="text-sm font-semibold text-blue-300 mb-3">주체 4종</h3>
              <div className="space-y-2 text-xs">
                {Object.entries(PARTY_EXPLAIN).map(([k, v]) => (
                  <div key={k} className="flex gap-3">
                    <span className={`party-${k} font-medium w-20 shrink-0`}>{k}</span>
                    <span className="text-slate-400">{v}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="mb-6">
              <h3 className="text-sm font-semibold text-blue-300 mb-3">2가지 차원</h3>
              <div className="space-y-2 text-xs">
                {Object.entries(DIM_EXPLAIN).map(([k, v]) => (
                  <div key={k} className="flex gap-3">
                    <span className="font-mono text-amber-300 w-20 shrink-0">{k}</span>
                    <span className="text-slate-400">{v}</span>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-blue-300 mb-3">용어 사전</h3>
              <div className="space-y-3 text-xs">
                {GLOSSARY.map((g) => (
                  <div key={g.term}>
                    <div className="font-medium text-slate-200 mb-0.5">{g.term}</div>
                    <div className="text-slate-400 leading-relaxed">{g.desc}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
