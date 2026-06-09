import type { Party } from "./policy";
import type { ScenarioInput } from "./simulator";

export type Expected = Record<Party, { sign: number; fund: number; note: string }>;

const fmt = (n: number) => n.toLocaleString("ko-KR");

// 시나리오 종료 시점별 "최종 남아야 할 잔액"
export function expectedBalances(s: ScenarioInput): Expected {
  const listingTotal = s.travelers.reduce((a, t) => a + t.listingPrice, 0);
  const discountTotal = s.discounts.reduce((a, d) => {
    if (d.perTraveler) return a + d.perTraveler.reduce((x, y) => x + y, 0);
    return a + d.amount;
  }, 0);
  const paySum = (s.paymentBreakdown || []).reduce((a, p) => a + p.amount, 0);
  const channelFee = s.fees?.channelFee || 0;
  const pgFee = (s.fees?.pgFee || 0) + (s.fees?.pgVat || 0);
  const platformFee = s.fees?.platformFee || 0;

  // 1) EXPIRED / 빈 ledger: 모두 0이어야
  if (s.status === "EXPIRED" || s.travelers.length === 0) {
    return {
      customer: { sign: 0, fund: 0, note: "아무 항목 없음 = 0" },
      channel: { sign: 0, fund: 0, note: "아무 항목 없음 = 0" },
      platform: { sign: 0, fund: 0, note: "아무 항목 없음 = 0" },
      supplier: { sign: 0, fund: 0, note: "아무 항목 없음 = 0" },
    };
  }

  // 2) CANCELED 정상 완결: 모두 0이어야
  if (s.status === "CANCELED") {
    return {
      customer: { sign: 0, fund: 0, note: "결제 = 환불 + 위약금 → 0" },
      channel: { sign: 0, fund: 0, note: "받은 만큼 환불 → 0" },
      platform: { sign: 0, fund: 0, note: "수수료 = 위약금 정산 후 0" },
      supplier: { sign: 0, fund: 0, note: "매출 = 환불 → 0" },
    };
  }

  // 3) CONFIRMED + 정산 완료: 자금은 0, 손익은 매출/원가 잔존이 자연
  if (s.status === "CONFIRMED" && s.settled) {
    return {
      customer: {
        sign: -listingTotal,
        fund: paySum,
        note: "결제액 자금 보관 / 정가 채무 잔존 (여행 수행 전)",
      },
      channel: {
        sign: 0,
        fund: 0,
        note: "채널 자금 모두 플랫폼으로 이전 완료",
      },
      platform: {
        sign: channelFee > 0 ? -channelFee - pgFee + platformFee : platformFee - pgFee,
        fund: 0,
        note: `이용료(+) − PG수수료/부가세(−) − 채널수수료(−) = 수익`,
      },
      supplier: {
        sign: -platformFee,
        fund: paySum - channelFee - pgFee - platformFee,
        note: "플랫폼이용료 차감 후 매출 자금이 통장에 입금",
      },
    };
  }

  // 4) CONFIRMED + 정산 전: 채널 자금만 잔존 (sync 채널)
  if (s.status === "CONFIRMED" && !s.settled) {
    const syncChannels = ["ssg", "street11", "nol", "kakaoshopping", "mommom"];
    const isSync = syncChannels.includes(s.channelId);
    return {
      customer: {
        sign: -listingTotal,
        fund: paySum,
        note: "결제액 자금 / 정가 채무 잔존",
      },
      channel: {
        sign: 0,
        fund: isSync ? paySum : 0,
        note: isSync ? "채널 통장에 결제액 보관 (정산 대기)" : "결제 미경유 = 0",
      },
      platform: {
        sign: 0,
        fund: isSync ? 0 : paySum,
        note: isSync ? "결제 미경유 = 0" : "플랫폼 통장에 결제액 보관 (정산 대기)",
      },
      supplier: {
        sign: 0,
        fund: 0,
        note: "정산 전 = 0",
      },
    };
  }

  return {
    customer: { sign: 0, fund: 0, note: "" },
    channel: { sign: 0, fund: 0, note: "" },
    platform: { sign: 0, fund: 0, note: "" },
    supplier: { sign: 0, fund: 0, note: "" },
  };
}

export function expectedSummary(s: ScenarioInput): string {
  if (s.status === "EXPIRED" || s.travelers.length === 0)
    return "원장이 비어 있어야 정상 (모든 주체 0)";
  if (s.status === "CANCELED") return "취소 완결 → 모든 주체 손익·자금 0";
  if (s.status === "CONFIRMED" && s.settled)
    return "예약확정·정산 완료 → 자금 0 (고객/공급자 통장 잔존 제외) · 손익 잔존 자연";
  if (s.status === "CONFIRMED" && !s.settled)
    return "예약확정·정산 전 → 결제 받은 주체 자금 잔존 (정산 대기)";
  return "";
}
