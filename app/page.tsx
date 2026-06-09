"use client";
import { useMemo, useState } from "react";
import { PRESETS } from "@/lib/presets";
import { simulate, type ScenarioInput } from "@/lib/simulator";
import type { HistoryEntry } from "@/lib/history";
import LedgerTable from "@/components/LedgerTable";
import ValidationPanel from "@/components/ValidationPanel";
import PresetList from "@/components/PresetList";
import HistoryList from "@/components/HistoryList";
import ScenarioEditor from "@/components/ScenarioEditor";
import ReferencePanel from "@/components/ReferencePanel";
import HelpDrawer from "@/components/HelpDrawer";
import BalanceSummary from "@/components/BalanceSummary";
import ScenarioBriefing from "@/components/ScenarioBriefing";
import RealCodeMode from "@/components/RealCodeMode";
import RealLedgerView from "@/components/RealLedgerView";

type Mode = "simulate" | "real";

export default function HomePage() {
  const [mode, setMode] = useState<Mode>("simulate");
  const [selectedPresetId, setSelectedPresetId] = useState(PRESETS[0].id);
  const [scenario, setScenario] = useState<ScenarioInput>(PRESETS[0].scenario);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [historyView, setHistoryView] = useState<HistoryEntry | null>(null);

  const result = useMemo(() => simulate(scenario), [scenario]);

  const onSelectPreset = (id: string, s: ScenarioInput) => {
    setSelectedPresetId(id);
    setScenario(s);
    setSelectedHistoryId(null);
    setHistoryView(null);
    setMode("simulate");
  };

  const onSelectHistory = (entry: HistoryEntry) => {
    setSelectedHistoryId(entry.id);
    setHistoryView(entry);
    setMode("real");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-bold">📒 원장 시뮬레이터</h1>
          <span className="text-xs text-slate-500">Ledger Simulator · v0.2</span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <div className="flex border border-slate-700 rounded overflow-hidden">
            <button
              onClick={() => setMode("simulate")}
              className={`px-3 py-1 ${
                mode === "simulate" ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800"
              }`}
            >
              🧪 시뮬레이션
            </button>
            <button
              onClick={() => setMode("real")}
              className={`px-3 py-1 ${
                mode === "real" ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800"
              }`}
            >
              🔍 실 예약 검증
            </button>
          </div>
          <a
            href="https://app.notion.com/p/37986ade8e7781d597d9cb42ed82b832"
            target="_blank"
            className="text-slate-400 hover:text-white"
          >
            📋 백시트
          </a>
          <a
            href="https://app.notion.com/p/37586ade8e7781f78288c2d1dd6e5bca"
            target="_blank"
            className="text-slate-400 hover:text-white"
          >
            🐛 QA 2
          </a>
          <a
            href="https://app.notion.com/p/37986ade8e7781828fdfd3ad6af379bc"
            target="_blank"
            className="text-slate-400 hover:text-white"
          >
            📚 카탈로그
          </a>
          <HelpDrawer />
        </div>
      </header>

      <div className="flex-1 grid grid-cols-12 gap-4 p-4 overflow-hidden">
        <aside className="col-span-3 overflow-y-auto space-y-4 pr-1">
          <section className="rounded-lg border border-slate-800 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">
              📚 시나리오 프리셋 ({PRESETS.length}개)
            </div>
            <PresetList selectedId={selectedPresetId} onSelect={onSelectPreset} />
          </section>
          <section className="rounded-lg border border-slate-800 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">
              🗂 내 검증 히스토리
            </div>
            <HistoryList selectedId={selectedHistoryId} onSelect={onSelectHistory} />
          </section>
        </aside>

        <main className="col-span-6 overflow-y-auto space-y-4">
          {mode === "simulate" && (
            <>
              <ScenarioBriefing scenario={scenario} />
              <section className="rounded-lg border border-slate-800 p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-medium">⚙️ 시나리오 입력값 (직접 수정 가능)</div>
                </div>
                <ScenarioEditor scenario={scenario} onChange={setScenario} />
              </section>
              <section>
                <div className="text-sm font-medium mb-2 flex items-baseline gap-2">
                  📊 원장 항목 ({result.items.length}건)
                  <span className="text-[10px] text-slate-500">
                    — 각 행에 호버하면 항목 설명이 나옵니다
                  </span>
                </div>
                <LedgerTable items={result.items} balances={result.balances} />
              </section>
              <BalanceSummary balances={result.balances} scenario={scenario} />
              <ValidationPanel violations={result.violations} passes={result.passes} />
            </>
          )}

          {mode === "real" && historyView && (
            <>
              <div className="rounded-lg border border-blue-700/40 bg-blue-900/10 p-3">
                <div className="text-sm font-medium">
                  🔍 실 예약 — {historyView.code}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {historyView.channel || "?"} · {historyView.paymentType || "?"} ·{" "}
                  {historyView.reservationStatus || "?"} · 검증일{" "}
                  {new Date(historyView.fetchedAt).toLocaleString("ko-KR")}
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {historyView.tags.map((t) => (
                    <span
                      key={t}
                      className={`text-[10px] px-2 py-0.5 rounded ${
                        t.startsWith("✅")
                          ? "bg-green-900/30 text-green-300 border border-green-700/40"
                          : "bg-red-900/30 text-red-300 border border-red-700/40"
                      }`}
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <section>
                <div className="text-sm font-medium mb-2">
                  📊 원장 항목 raw ({historyView.real.items.length}건)
                </div>
                <RealLedgerView real={historyView.real} />
              </section>
              {historyView.notes.length > 0 && (
                <div className="rounded-lg border border-slate-700 p-3 space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    🔬 자동 분석 메모
                  </div>
                  {historyView.notes.map((n, i) => (
                    <div key={i} className="text-xs text-slate-300">
                      • {n}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {mode === "real" && !historyView && (
            <section className="rounded-lg border border-slate-800 p-3">
              <div className="text-sm font-medium mb-2">🔍 실 예약 검증</div>
              <RealCodeMode onSelectFromHistory={onSelectHistory} />
            </section>
          )}
        </main>

        <aside className="col-span-3 overflow-y-auto pr-1 space-y-4">
          {mode === "real" && historyView && (
            <section className="rounded-lg border border-slate-800 p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">
                🔍 새 예약 검증
              </div>
              <RealCodeMode onSelectFromHistory={onSelectHistory} />
            </section>
          )}
          <section className="rounded-lg border border-slate-800 p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-2">
              📖 typeCode 참조 (호버: 주체별 영향)
            </div>
            <ReferencePanel />
          </section>
        </aside>
      </div>

      <footer className="border-t border-slate-800 px-6 py-2 text-[10px] text-slate-500 flex justify-between">
        <span>localhost:3458 · ~/ledger-simulator</span>
        <span>백시트 정책 기반 · 실 데이터는 admin API proxy 경유</span>
      </footer>
    </div>
  );
}
