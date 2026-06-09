"use client";
import { useEffect, useState } from "react";
import { fetchRealLedger, autoClassify, type RealLedger } from "@/lib/realFetch";
import { addHistory, type HistoryEntry } from "@/lib/history";
import { PARTIES, PARTY_LABEL, TYPE_BY_CODE, type Party } from "@/lib/policy";

const TOKEN_KEY = "ledger-simulator.token.v1";
const IS_STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
const fmt = (n: number) => n.toLocaleString("ko-KR");
const signedFmt = (n: number) => (n > 0 ? `+${fmt(n)}` : fmt(n));

export default function RealCodeMode({
  onSelectFromHistory,
}: {
  onSelectFromHistory: (entry: HistoryEntry) => void;
}) {
  if (IS_STATIC) {
    return (
      <div className="rounded border border-amber-700/40 bg-amber-900/10 p-4 space-y-2">
        <div className="text-sm font-medium text-amber-300">
          🔒 실 예약 검증은 로컬 전용입니다
        </div>
        <div className="text-xs text-slate-300 leading-relaxed">
          이 페이지는 GitHub Pages에 정적 배포된 시뮬레이션 전용 버전입니다.
          admin API 호출은 보안상 로컬 dev 서버에서만 동작합니다.
        </div>
        <div className="text-xs text-slate-400 bg-slate-800/40 rounded p-2">
          <div className="font-medium mb-1">로컬에서 실행하려면:</div>
          <pre className="text-[10px] text-slate-300 font-mono">{`git clone https://github.com/seohyeonkimextriber/ledger-simulator
cd ledger-simulator
npm install
npm run dev
# → http://localhost:3458`}</pre>
        </div>
      </div>
    );
  }
  const [token, setToken] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [real, setReal] = useState<RealLedger | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [notes, setNotes] = useState<string[]>([]);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
    if (saved) setToken(saved);
  }, []);

  const runFetch = async () => {
    setError("");
    setReal(null);
    if (!token.trim() || !code.trim()) {
      setError("토큰과 예약코드를 모두 입력하세요.");
      return;
    }
    setLoading(true);
    try {
      localStorage.setItem(TOKEN_KEY, token.trim());
      const data = await fetchRealLedger(code.trim(), token.trim());
      const cls = autoClassify(data);
      setReal(data);
      setTags(cls.tags);
      setNotes(cls.notes);
      // 자동 히스토리 저장
      const entry: HistoryEntry = {
        id: `${data.reservationCode}-${Date.now()}`,
        code: data.reservationCode,
        channel: data.channel,
        paymentType: data.paymentType,
        reservationStatus: data.reservationStatus,
        tags: cls.tags,
        notes: cls.notes,
        fetchedAt: new Date().toISOString(),
        itemCount: data.items.length,
        balances: data.balances,
        real: data,
      };
      addHistory(entry);
      window.dispatchEvent(new Event("history-updated"));
    } catch (e: any) {
      setError(e.message || "조회 실패");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded border border-amber-700/40 bg-amber-900/10 p-2">
        <div className="text-[10px] text-amber-300/90 leading-relaxed">
          💡 admin.tripstore.kr 로그인 → 개발자도구 Network에서 <code>v2/ledger</code> 요청의
          Authorization 헤더의 <code>Bearer</code> 뒤 토큰 복사. 토큰은 브라우저 로컬에만 저장됩니다.
        </div>
      </div>

      <div>
        <label className="text-[10px] uppercase text-slate-400 block mb-1">JWT 토큰</label>
        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="eyJraWQiOi..."
          className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 font-mono text-[10px]"
        />
      </div>

      <div>
        <label className="text-[10px] uppercase text-slate-400 block mb-1">예약코드</label>
        <div className="flex gap-1">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="26050615-4100101A"
            className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1.5 font-mono"
            onKeyDown={(e) => e.key === "Enter" && runFetch()}
          />
          <button
            onClick={runFetch}
            disabled={loading}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded font-medium"
          >
            {loading ? "조회중..." : "검증"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-700/40 bg-red-900/20 p-2 text-red-300 text-xs">
          🔴 {error}
        </div>
      )}

      {real && (
        <div className="space-y-3">
          <div className="rounded border border-slate-700 p-2 space-y-1">
            <div className="text-[10px] uppercase text-slate-400">예약 정보</div>
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              <div>
                <span className="text-slate-500">코드</span>{" "}
                <span className="font-mono">{real.reservationCode}</span>
              </div>
              <div>
                <span className="text-slate-500">채널</span> {real.channel || "-"}
              </div>
              <div>
                <span className="text-slate-500">결제유형</span> {real.paymentType || "-"}
              </div>
              <div>
                <span className="text-slate-500">상태</span> {real.reservationStatus || "-"}
              </div>
              <div>
                <span className="text-slate-500">항목수</span> {real.items.length}
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10px] uppercase text-slate-400 mb-1">자동 분류 태그</div>
            <div className="flex flex-wrap gap-1">
              {tags.map((t) => (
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
            {notes.length > 0 && (
              <ul className="mt-1.5 space-y-0.5 text-[10px] text-slate-400 list-disc pl-4">
                {notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="text-[10px] uppercase text-slate-400 mb-1">주체별 잔액 (실)</div>
            <div className="grid grid-cols-2 gap-1">
              {PARTIES.map((p) => {
                const b = real.balances[p];
                const isZero = b.sign === 0 && b.fund === 0;
                return (
                  <div
                    key={p}
                    className={`rounded border p-1.5 text-[10px] ${
                      isZero
                        ? "border-green-700/40 bg-green-900/10"
                        : "border-amber-700/40 bg-amber-900/10"
                    }`}
                  >
                    <div className={`font-medium party-${p}`}>{PARTY_LABEL[p]}</div>
                    <div className="font-mono">
                      손익 {signedFmt(b.sign)} / 자금 {signedFmt(b.fund)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <details className="border border-slate-800 rounded p-2">
            <summary className="text-[10px] text-slate-400 cursor-pointer">
              📋 원장 항목 raw ({real.items.length}건)
            </summary>
            <div className="mt-2 max-h-64 overflow-y-auto text-[10px] font-mono">
              {real.items.map((it, i) => {
                const def = TYPE_BY_CODE.get(it.typeCode);
                return (
                  <div key={i} className="flex gap-2 py-0.5 border-b border-slate-800/50">
                    <span className="text-slate-500 w-12">{it.typeCode}</span>
                    <span className="flex-1 text-slate-300">{def?.name || it.typeName}</span>
                    <span className="text-right">{fmt(it.amount)}</span>
                  </div>
                );
              })}
            </div>
          </details>

          <div className="text-[10px] text-green-400/80">
            ✅ 자동으로 히스토리에 저장됨. 왼쪽 ‘내 히스토리’ 섹션 확인.
          </div>
        </div>
      )}
    </div>
  );
}
