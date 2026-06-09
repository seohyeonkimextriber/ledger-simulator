"use client";
import { LEDGER_TYPES, PARTIES, PARTY_LABEL } from "@/lib/policy";

const groupTitles: Record<string, string> = {
  CHARGE: "100~ CHARGE 채무",
  DISCOUNT: "200~ DISCOUNT 할인",
  COUPON: "300~ COUPON 쿠폰",
  PAYMENT: "400~ PAYMENT 결제",
  TRANSFER: "500~ TRANSFER 자금이전",
  FEE: "600~ FEE 수수료",
  REFUND: "700~ REFUND 환불·취소",
  ADJUSTMENT: "800~ ADJUSTMENT 정산조정",
  CLOSING: "900~ CLOSING 결산",
};

export default function ReferencePanel() {
  const groups = Array.from(new Set(LEDGER_TYPES.map((t) => t.kind)));
  return (
    <div className="space-y-4 text-xs">
      {groups.map((g) => (
        <div key={g}>
          <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
            {groupTitles[g]}
          </div>
          <div className="space-y-1">
            {LEDGER_TYPES.filter((t) => t.kind === g).map((t) => (
              <div
                key={t.code}
                className="rounded border border-slate-800 hover:border-slate-700 px-2 py-1.5 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex gap-2 items-baseline">
                    <span className="font-mono text-[10px] text-slate-500">{t.code}</span>
                    <span className="font-medium">{t.name}</span>
                  </div>
                  <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition">
                    {PARTIES.map((p) => {
                      const ef = t.effect[p];
                      const non = ef.sign === 0 && ef.fund === 0;
                      if (non) return null;
                      return (
                        <span
                          key={p}
                          className={`text-[9px] px-1 rounded party-${p} bg-slate-800`}
                          title={`${PARTY_LABEL[p]}: 손익=${ef.sign} 자금=${ef.fund}`}
                        >
                          {PARTY_LABEL[p][0]}
                          {ef.sign > 0 ? "+" : ef.sign < 0 ? "-" : ""}
                          {ef.fund > 0 ? "↑" : ef.fund < 0 ? "↓" : ""}
                        </span>
                      );
                    })}
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{t.basis}</div>
                {t.note && (
                  <div className="text-[10px] text-amber-300/70 mt-0.5">{t.note}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
