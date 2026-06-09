"use client";
import { PARTIES, PARTY_LABEL, TYPE_BY_CODE, type Party } from "@/lib/policy";
import { TYPE_EXPLAIN } from "@/lib/explain";
import type { LedgerItem } from "@/lib/simulator";

const fmt = (n: number) => n.toLocaleString("ko-KR");

const cellClass = (n: number) =>
  n > 0 ? "cell-pos" : n < 0 ? "cell-neg" : "cell-zero";

export default function LedgerTable({
  items,
  balances,
}: {
  items: LedgerItem[];
  balances: Record<Party, { sign: number; fund: number }>;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-6 text-center">
        <div className="text-red-400 font-bold text-lg">🔴 원장 항목 없음</div>
        <div className="text-sm text-red-300/80 mt-2">
          여행자가 0명이거나 시나리오 입력이 비어있습니다. 빈 ledger는 마이그레이션 실패 의심
          케이스 (이슈 #6).
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-700 overflow-hidden">
      <table className="w-full text-xs">
        <thead className="bg-slate-800/80">
          <tr className="text-slate-300">
            <th className="px-2 py-2 text-left">code</th>
            <th className="px-2 py-2 text-left">항목명</th>
            <th className="px-2 py-2 text-right">amount</th>
            <th className="px-2 py-2 text-left">메모</th>
            {PARTIES.map((p) => (
              <th key={p} colSpan={2} className={`px-2 py-2 text-center party-${p}`}>
                {PARTY_LABEL[p]}
              </th>
            ))}
          </tr>
          <tr className="text-slate-500 bg-slate-800/40 text-[10px]">
            <th colSpan={4}></th>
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
          {items.map((it, idx) => {
            const def = TYPE_BY_CODE.get(it.typeCode);
            return (
              <tr
                key={idx}
                className="border-t border-slate-800 hover:bg-slate-800/40"
                title={TYPE_EXPLAIN[it.typeCode] || ""}
              >
                <td className="px-2 py-1 font-mono text-slate-400">{it.typeCode}</td>
                <td className="px-2 py-1">{it.typeName}</td>
                <td className="px-2 py-1 text-right font-mono">{fmt(it.amount)}</td>
                <td className="px-2 py-1 text-slate-500 text-[10px]">
                  {it.travelerId && <span className="text-blue-300">{it.desc || it.travelerId}</span>}
                  {it.paymentCode && <span className="text-amber-300">{it.paymentCode}</span>}
                </td>
                {PARTIES.flatMap((p) => {
                  const ef = def?.effect[p] || { sign: 0, fund: 0 };
                  const s = ef.sign * it.amount;
                  const f = ef.fund * it.amount;
                  return [
                    <td key={`${idx}-${p}-s`} className={`px-1 py-1 text-right text-[10px] ${cellClass(s)}`}>
                      {s !== 0 ? fmt(s) : "·"}
                    </td>,
                    <td key={`${idx}-${p}-f`} className={`px-1 py-1 text-right text-[10px] ${cellClass(f)}`}>
                      {f !== 0 ? fmt(f) : "·"}
                    </td>,
                  ];
                })}
              </tr>
            );
          })}
          {/* 합계 */}
          <tr className="border-t-2 border-slate-600 bg-slate-800/60 font-bold">
            <td colSpan={4} className="px-2 py-2 text-right text-slate-300">합계 (잔액)</td>
            {PARTIES.flatMap((p) => {
              const b = balances[p];
              return [
                <td key={`tot-${p}-s`} className={`px-1 py-2 text-right ${cellClass(b.sign)}`}>
                  {fmt(b.sign)}
                </td>,
                <td key={`tot-${p}-f`} className={`px-1 py-2 text-right ${cellClass(b.fund)}`}>
                  {fmt(b.fund)}
                </td>,
              ];
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
