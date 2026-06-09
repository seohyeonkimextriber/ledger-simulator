"use client";
import { PARTIES, PARTY_LABEL, type Party } from "@/lib/policy";
import { expectedBalances, expectedSummary } from "@/lib/expected";
import type { ScenarioInput } from "@/lib/simulator";

const fmt = (n: number) => n.toLocaleString("ko-KR");
const signedFmt = (n: number) => (n > 0 ? `+${fmt(n)}` : fmt(n));

function interpret(
  party: Party,
  sign: number,
  fund: number,
  ctx: { status: string; settled: boolean },
): { ok: boolean; msg: string } {
  if (sign === 0 && fund === 0) return { ok: true, msg: "정상 — 더 받거나 덜 받은 것 없음" };
  const partyName = PARTY_LABEL[party];

  // CONFIRMED + 정산 완료: 자금은 0이어야, 손익은 잔존이 자연
  const isConfirmedSettled = ctx.status === "CONFIRMED" && ctx.settled;

  if (party === "customer") {
    if (isConfirmedSettled && sign < 0 && fund > 0 && Math.abs(sign) === fund) {
      return { ok: true, msg: `결제 ${fmt(fund)}원 보관 / 채무 동액 잔존 (정상 — 여행 수행 전)` };
    }
    if (sign > 0) return { ok: false, msg: `${partyName}에게 ${fmt(sign)}원 더 돌려줘야 함 (채무 미면제)` };
    if (sign < 0) return { ok: false, msg: `${partyName}이 ${fmt(-sign)}원 더 청구받음 (채무 잔존)` };
    if (fund > 0) return { ok: false, msg: `${partyName}에게 ${fmt(fund)}원 환불 더 필요` };
    if (fund < 0) return { ok: false, msg: `${partyName}에게 ${fmt(-fund)}원 과다 환불됨` };
  }
  if (party === "channel" || party === "platform" || party === "supplier") {
    if (isConfirmedSettled) {
      // 정산 완료 시점은 잔액 잔존이 자연 (매출인식·결산 전)
      if (party === "supplier" && fund > 0) {
        return { ok: true, msg: `매출 자금 ${fmt(fund)}원 입금 / 손익 ${fmt(sign)} (정상 — 결산 전)` };
      }
      if (party === "platform" && fund === 0 && sign !== 0) {
        const dir = sign > 0 ? "수익" : "손실";
        return { ok: true, msg: `${dir} ${fmt(Math.abs(sign))}원 잔존 (정상 — 정산 후)` };
      }
      if (party === "channel" && fund === 0 && sign === 0) {
        return { ok: true, msg: "정상 — 채널 자금 모두 플랫폼으로 이전 완료" };
      }
    }
    if (fund > 0) return { ok: false, msg: `${partyName} 통장에 ${fmt(fund)}원 잔존 (정산 대기)` };
    if (fund < 0) return { ok: false, msg: `${partyName} 통장에서 ${fmt(-fund)}원 더 빠짐 (과지급)` };
    if (sign > 0) return { ok: false, msg: `${partyName} 손익 +${fmt(sign)}원 (수익 잔존)` };
    if (sign < 0) return { ok: false, msg: `${partyName} 손익 -${fmt(-sign)}원 (손실 미정산)` };
  }
  return { ok: true, msg: "정상" };
}

export default function BalanceSummary({
  balances,
  scenario,
}: {
  balances: Record<Party, { sign: number; fund: number }>;
  scenario: ScenarioInput;
}) {
  const expected = expectedBalances(scenario);
  const summary = expectedSummary(scenario);
  return (
    <div className="rounded-lg border border-slate-700 p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] uppercase tracking-wider text-slate-400">
          🧮 주체별 잔액 — 현재 / 기대 / 차이
        </div>
        <span className="text-[10px] text-blue-300">{summary}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {PARTIES.map((p) => {
          const b = balances[p];
          const ex = expected[p];
          const diffSign = b.sign - ex.sign;
          const diffFund = b.fund - ex.fund;
          const matches = diffSign === 0 && diffFund === 0;
          const r = interpret(p, b.sign, b.fund, {
            status: scenario.status,
            settled: !!scenario.settled,
          });
          const isOk = matches && r.ok;
          return (
            <div
              key={p}
              className={`rounded border p-2 ${
                isOk ? "border-green-700/40 bg-green-900/10" : "border-red-700/40 bg-red-900/10"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-medium party-${p}`}>{PARTY_LABEL[p]}</span>
                <span className={`text-[10px] ${isOk ? "text-green-400" : "text-red-400"}`}>
                  {isOk ? "✅ 일치" : "🔴 불일치"}
                </span>
              </div>
              <div className="space-y-0.5 text-[10px] font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">현재</span>
                  <span className="text-slate-200">
                    손익 {signedFmt(b.sign)} / 자금 {signedFmt(b.fund)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">기대</span>
                  <span className="text-blue-300">
                    손익 {signedFmt(ex.sign)} / 자금 {signedFmt(ex.fund)}
                  </span>
                </div>
                {!matches && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">차이</span>
                    <span className="text-red-300">
                      손익 {signedFmt(diffSign)} / 자금 {signedFmt(diffFund)}
                    </span>
                  </div>
                )}
              </div>
              <div
                className={`mt-1.5 text-[10px] leading-tight ${
                  isOk ? "text-green-400/90" : "text-red-400/90"
                }`}
              >
                {isOk ? "💡 " + ex.note : "🔴 " + r.msg}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
