"use client";
import { PARTIES, PARTY_LABEL, TYPE_BY_CODE, type Party } from "@/lib/policy";
import { TYPE_EXPLAIN } from "@/lib/explain";
import type { RealLedger } from "@/lib/realFetch";

const fmt = (n: number) => n.toLocaleString("ko-KR");
const signedFmt = (n: number) => (n > 0 ? `+${fmt(n)}` : fmt(n));
const cellClass = (n: number) =>
  n > 0 ? "cell-pos" : n < 0 ? "cell-neg" : "cell-zero";

export default function RealLedgerView({ real }: { real: RealLedger }) {
  return (
    <div className="rounded-lg border border-slate-700 overflow-hidden">
      <table className="w-full text-xs">
        <thead className="bg-slate-800/80">
          <tr className="text-slate-300">
            <th className="px-2 py-2 text-left">code</th>
            <th className="px-2 py-2 text-left">항목명</th>
            <th className="px-2 py-2 text-right">amount</th>
            {PARTIES.map((p) => (
              <th key={p} colSpan={2} className={`px-2 py-2 text-center party-${p}`}>
                {PARTY_LABEL[p]}
              </th>
            ))}
          </tr>
          <tr className="text-slate-500 bg-slate-800/40 text-[10px]">
            <th colSpan={3}></th>
            {PARTIES.map((p) => (
              <th key={`${p}-sf`} colSpan={2} className="p-0">
                <div className="grid grid-cols-2">
                  <span className="px-1 py-1">손익</span>
                  <span className="px-1 py-1">자금</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {real.items.map((it, idx) => {
            const def = TYPE_BY_CODE.get(it.typeCode);
            return (
              <tr
                key={idx}
                className="border-t border-slate-800 hover:bg-slate-800/40"
                title={TYPE_EXPLAIN[it.typeCode] || ""}
              >
                <td className="px-2 py-1 font-mono text-slate-400">{it.typeCode}</td>
                <td className="px-2 py-1">{def?.name || it.typeName}</td>
                <td className="px-2 py-1 text-right font-mono">{fmt(it.amount)}</td>
                {PARTIES.flatMap((p) => {
                  const ef = it[p] || { sign: 0, fund: 0 };
                  const s = ef.sign * it.amount;
                  const f = ef.fund * it.amount;
                  return [
                    <td
                      key={`${idx}-${p}-s`}
                      className={`px-1 py-1 text-right text-[10px] ${cellClass(s)}`}
                    >
                      {s !== 0 ? fmt(s) : "·"}
                    </td>,
                    <td
                      key={`${idx}-${p}-f`}
                      className={`px-1 py-1 text-right text-[10px] ${cellClass(f)}`}
                    >
                      {f !== 0 ? fmt(f) : "·"}
                    </td>,
                  ];
                })}
              </tr>
            );
          })}
          <tr className="border-t-2 border-slate-600 bg-slate-800/60 font-bold">
            <td colSpan={3} className="px-2 py-2 text-right text-slate-300">
              합계 (잔액)
            </td>
            {PARTIES.flatMap((p) => {
              const b = real.balances[p];
              return [
                <td
                  key={`tot-${p}-s`}
                  className={`px-1 py-2 text-right ${cellClass(b.sign)}`}
                >
                  {signedFmt(b.sign)}
                </td>,
                <td
                  key={`tot-${p}-f`}
                  className={`px-1 py-2 text-right ${cellClass(b.fund)}`}
                >
                  {signedFmt(b.fund)}
                </td>,
              ];
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
