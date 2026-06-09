import { TYPE_BY_CODE, PARTIES, type Party } from "./policy";

export type RealLedgerItem = {
  typeCode: number;
  typeName?: string;
  amount: number;
  customer?: { sign: number; fund: number };
  channel?: { sign: number; fund: number };
  platform?: { sign: number; fund: number };
  supplier?: { sign: number; fund: number };
  description?: string;
  travelerId?: string;
};

export type RealLedger = {
  reservationCode: string;
  channel?: string;
  paymentType?: string;
  reservationStatus?: string;
  items: RealLedgerItem[];
  balances: Record<Party, { sign: number; fund: number }>;
};

export async function fetchRealLedger(code: string, token: string): Promise<RealLedger> {
  const r = await fetch(`/api/ledger/${code}`, {
    headers: { "x-admin-token": token },
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.error || `API ${r.status}`);
  }
  const d = await r.json();
  const items: RealLedgerItem[] = d.items || [];
  const balances: Record<Party, { sign: number; fund: number }> = {
    customer: { sign: 0, fund: 0 },
    channel: { sign: 0, fund: 0 },
    platform: { sign: 0, fund: 0 },
    supplier: { sign: 0, fund: 0 },
  };
  for (const it of items) {
    for (const p of PARTIES) {
      const ef = it[p];
      if (ef) {
        balances[p].sign += (ef.sign || 0) * (it.amount || 0);
        balances[p].fund += (ef.fund || 0) * (it.amount || 0);
      }
    }
  }
  return {
    reservationCode: code,
    channel: d.channel,
    paymentType: d.paymentType,
    reservationStatus: d.reservationStatus,
    items,
    balances,
  };
}

export function autoClassify(real: RealLedger): { tags: string[]; notes: string[] } {
  const tags: string[] = [];
  const notes: string[] = [];
  const has100 = real.items.some((it) => it.typeCode === 100);
  const has700 = real.items.some((it) => it.typeCode === 700);
  const paySum = real.items
    .filter((it) => [400, 401, 402].includes(it.typeCode))
    .reduce((a, it) => a + it.amount, 0);
  const refSum = real.items
    .filter((it) => [702, 703, 704].includes(it.typeCode))
    .reduce((a, it) => a + it.amount, 0);

  if (real.items.length === 0) {
    tags.push("이슈 #6 빈 ledger");
    notes.push("rsv_ledger_items에 한 줄도 없음. 마이그레이션 자체 실패 의심.");
  }
  if (!has100 && real.items.length > 0) {
    tags.push("100 누락");
    notes.push("상품정가(100) 행 없음. 데이터 정합성 위배.");
  }
  if (paySum === 0 && refSum > 0) {
    tags.push("이슈 #3 결제 0 환불 >0");
    notes.push("결제 항목 없이 환불만 생성. fallback 차단 필요.");
  }
  if (real.balances.customer.sign > 0) {
    tags.push("이슈 #2 고객 손익 +");
    notes.push(`고객 손익 +${real.balances.customer.sign.toLocaleString()} 잔존.`);
  }
  if (real.balances.channel.sign > 0 || real.balances.channel.fund > 0) {
    tags.push("이슈 #1 채널 잔액 +");
    notes.push(
      `채널 손익/자금 + 잔존 (취소 후 회수 누락 가능). 손익 ${real.balances.channel.sign}, 자금 ${real.balances.channel.fund}.`,
    );
  }
  if (
    real.reservationStatus === "CANCELED" &&
    !real.items.some((it) => [700, 702, 703, 704].includes(it.typeCode))
  ) {
    tags.push("이슈 #1 취소 항목 누락");
    notes.push("CANCELED인데 700/702/703/704 모두 없음.");
  }
  if (tags.length === 0) tags.push("✅ 큰 이슈 없음");
  return { tags, notes };
}
