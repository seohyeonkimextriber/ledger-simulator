"use client";
import type { ScenarioInput } from "@/lib/simulator";

export default function ScenarioBriefing({ scenario }: { scenario: ScenarioInput }) {
  const isIssue = scenario.expectedIssues && scenario.expectedIssues.length > 0;
  return (
    <div
      className={`rounded-lg border p-4 ${
        isIssue
          ? "border-red-700/40 bg-red-900/10"
          : "border-blue-700/40 bg-blue-900/10"
      }`}
    >
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-base">{isIssue ? "🐛" : "📌"}</span>
        <h3 className="text-sm font-bold">{scenario.name}</h3>
        {isIssue && (
          <span className="text-[10px] text-red-300 bg-red-900/40 px-2 py-0.5 rounded">
            의도적 위반 시나리오
          </span>
        )}
      </div>
      {scenario.note && (
        <p className="text-xs text-slate-300 leading-relaxed">{scenario.note}</p>
      )}
      <div className="grid grid-cols-3 gap-2 mt-3 text-[11px]">
        <Info label="채널" value={scenario.channelId} />
        <Info label="결제 유형" value={scenario.paymentType} />
        <Info label="예약 상태" value={scenario.status} />
      </div>
      {isIssue && (
        <div className="mt-3 text-[11px] text-red-300/90">
          💡 <strong>여기서 봐야 할 것</strong> — 아래 표 마지막 합계 행에 빨간 숫자가 나타나거나,
          ‘잔액 해석’ 패널에 🔴 메시지가 뜨면 정확히 이 이슈가 재현된 겁니다.
        </div>
      )}
      {!isIssue && scenario.status === "CANCELED" && (
        <div className="mt-3 text-[11px] text-green-300/90">
          💡 <strong>여기서 봐야 할 것</strong> — 취소 완결 시나리오는 <strong>모든 주체의 손익·자금이
          0</strong>이면 정상. 한 줄이라도 빨간색이면 이슈입니다.
        </div>
      )}
      {!isIssue && scenario.status === "CONFIRMED" && (
        <div className="mt-3 text-[11px] text-green-300/90">
          💡 <strong>여기서 봐야 할 것</strong> — 예약확정·정산 완료 시점은 <strong>자금(fund)이
          모두 0</strong>이면 정상. 손익(sign)은 고객 -정가 / 여행사 -매출이 잔존하는 게 자연이에요 —
          백시트에 ‘여행 수행 후 매출 인식’ 항목이 없어서 그렇습니다.
        </div>
      )}
      {!isIssue && scenario.status === "EXPIRED" && (
        <div className="mt-3 text-[11px] text-green-300/90">
          💡 <strong>여기서 봐야 할 것</strong> — 만료 케이스는 <strong>아무 항목도 생성되지 않아야
          정상</strong>. 환불 항목이 자동 생성되면 이슈 #3 패턴입니다.
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-slate-700 rounded px-2 py-1 bg-slate-800/40">
      <div className="text-[9px] uppercase text-slate-500">{label}</div>
      <div className="text-slate-200 font-medium">{value}</div>
    </div>
  );
}
