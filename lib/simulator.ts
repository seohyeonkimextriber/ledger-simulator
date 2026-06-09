import { LEDGER_TYPES, TYPE_BY_CODE, PARTIES, type Party } from "./policy";

export type Traveler = { id: string; label: string; listingPrice: number };

export type DiscountInput = {
  kind: "TUKGAH" | "COUPON" | "CUSTOM"; // 특가 / 쿠폰 / 커스텀
  party: "channel" | "platform" | "supplier";
  amount: number;          // 쿠폰/커스텀은 단일 금액
  perTraveler?: number[];  // 특가의 경우 여행자별 분배 (선택)
};

export type FeeInput = {
  pgFee?: number;     // 601
  pgVat?: number;     // 606
  channelFee?: number; // 600
  platformFee?: number; // 602
};

export type ScenarioInput = {
  name: string;
  channelId: string;
  paymentType: "FULL_PAYMENT" | "PARTIAL_PAYMENT" | "LINK_PAYMENT" | "SKIP_PAYMENT";
  status: "CONFIRMED" | "CANCELED" | "PARTIAL_CANCELED" | "EXPIRED";

  travelers: Traveler[];
  additionalCharge?: number; // 101
  discounts: DiscountInput[];

  // 결제 금액 (실제 결제된 금액 — sync 채널은 정가, 플랫폼은 할인반영가 등)
  paymentBreakdown?: {
    paymentCode: string; // e.g. "-001"
    amount: number;
  }[];

  // 정산
  settled?: boolean;
  fees?: FeeInput;

  // 취소 관련
  cancelTravelerIds?: string[];   // 부분취소: 취소된 여행자 ID
  penalty?: {
    mode: "PER_TRAVELER" | "PER_PAYMENT" | "PER_RESERVATION";
    amount?: number;          // PER_RESERVATION 일 때 단일
    perTraveler?: number[];   // PER_TRAVELER
    perPayment?: { code: string; amount: number }[]; // PER_PAYMENT
  };

  // 환불
  refunds?: {
    party: "channel" | "platform" | "supplier";
    amount: number;
  }[];

  // 정산 후 취소 reversal
  postSettleCancel?: boolean;

  // 결산
  closing?: boolean;

  // 메타 (이슈 매칭용)
  note?: string;
  expectedIssues?: string[]; // 이 시나리오가 의도적으로 재현하는 이슈 ID
};

export type LedgerItem = {
  typeCode: number;
  typeName: string;
  kind: string;
  amount: number;
  travelerId?: string;
  paymentCode?: string;
  desc?: string;
};

export type SimulationResult = {
  items: LedgerItem[];
  balances: Record<Party, { sign: number; fund: number }>;
  violations: string[];
  passes: string[];
};

const makeItem = (
  code: number,
  amount: number,
  extra: Partial<LedgerItem> = {},
): LedgerItem => {
  const def = TYPE_BY_CODE.get(code);
  if (!def) throw new Error(`Unknown typeCode ${code}`);
  return {
    typeCode: code,
    typeName: def.name,
    kind: def.kind,
    amount,
    ...extra,
  };
};

export function simulate(s: ScenarioInput): SimulationResult {
  const items: LedgerItem[] = [];

  // 1. 100 상품정가 — 여행자별 1건
  for (const t of s.travelers) {
    items.push(makeItem(100, t.listingPrice, { travelerId: t.id, desc: t.label }));
  }

  // 2. 101 추가비용
  if (s.additionalCharge && s.additionalCharge > 0) {
    items.push(makeItem(101, s.additionalCharge));
  }

  // 3. 할인 (200/201/202, 210/211/212, 300/301/302)
  for (const d of s.discounts) {
    const codeMap: Record<string, Record<string, number>> = {
      TUKGAH: { channel: 200, platform: 201, supplier: 202 },
      CUSTOM: { channel: 210, platform: 211, supplier: 212 },
      COUPON: { channel: 300, platform: 301, supplier: 302 },
    };
    const code = codeMap[d.kind][d.party];
    if (d.perTraveler && d.kind === "TUKGAH") {
      d.perTraveler.forEach((amt, i) => {
        if (amt > 0)
          items.push(makeItem(code, amt, { travelerId: s.travelers[i]?.id }));
      });
    } else if (d.amount > 0) {
      items.push(makeItem(code, d.amount));
    }
  }

  // 4. 결제 (400/401/402) — paymentType + channel로 결정
  if (s.paymentType !== "SKIP_PAYMENT") {
    if (!(s.paymentType === "LINK_PAYMENT" && s.status === "EXPIRED")) {
      const ch = s.channelId;
      const syncChannels = ["ssg", "street11", "nol", "kakaoshopping", "mommom"];
      const isSync = syncChannels.includes(ch);
      const isSupplierDirect = ch === "tht_skip"; // placeholder
      const payCode = isSync ? 400 : isSupplierDirect ? 402 : 401;

      const breakdown =
        s.paymentBreakdown && s.paymentBreakdown.length > 0
          ? s.paymentBreakdown
          : [{ paymentCode: "-001", amount: defaultPaymentAmount(s) }];

      for (const p of breakdown) {
        items.push(makeItem(payCode, p.amount, { paymentCode: p.paymentCode }));
      }
    }
  } else {
    // SKIP_PAYMENT 또는 여행사 직수납: 402 1건
    if (s.paymentBreakdown && s.paymentBreakdown.length > 0) {
      for (const p of s.paymentBreakdown) {
        items.push(makeItem(402, p.amount, { paymentCode: p.paymentCode }));
      }
    }
  }

  // 5. 정산 (500/501) + 수수료 (600/601/602/606)
  if (s.settled) {
    const ch = s.channelId;
    const syncChannels = ["ssg", "street11", "nol", "kakaoshopping", "mommom"];
    const channelBalance = computeChannelBalance(items);
    if (syncChannels.includes(ch) && channelBalance > 0) {
      items.push(makeItem(500, channelBalance));
    }
    if (s.fees?.channelFee) items.push(makeItem(600, s.fees.channelFee));
    if (s.fees?.pgFee) items.push(makeItem(601, s.fees.pgFee));
    if (s.fees?.pgVat) items.push(makeItem(606, s.fees.pgVat));
    if (s.fees?.platformFee) items.push(makeItem(602, s.fees.platformFee));
    // 501 — 플랫폼 자금 잔액
    const platformBalance = computePlatformBalance(items);
    if (platformBalance > 0) items.push(makeItem(501, platformBalance));
  }

  // 6. 취소 (700) + 할인취소 (720~742) + 위약금 (701) + 환불 (702/703/704)
  if (s.status === "CANCELED" || s.status === "PARTIAL_CANCELED") {
    const targets =
      s.status === "PARTIAL_CANCELED" && s.cancelTravelerIds
        ? s.travelers.filter((t) => s.cancelTravelerIds!.includes(t.id))
        : s.travelers;

    // 700 — 인원별 1건씩 정가 기준
    for (const t of targets) {
      items.push(makeItem(700, t.listingPrice, { travelerId: t.id, desc: t.label }));
    }

    // 할인 취소 (reversal)
    for (const d of s.discounts) {
      const revMap: Record<string, Record<string, number>> = {
        TUKGAH: { channel: 720, platform: 721, supplier: 722 },
        CUSTOM: { channel: 740, platform: 741, supplier: 742 },
        COUPON: { channel: 730, platform: 731, supplier: 732 },
      };
      const code = revMap[d.kind][d.party];
      if (d.perTraveler && d.kind === "TUKGAH") {
        d.perTraveler.forEach((amt, i) => {
          const traveler = s.travelers[i];
          if (
            amt > 0 &&
            (s.status === "CANCELED" || s.cancelTravelerIds?.includes(traveler.id))
          )
            items.push(makeItem(code, amt, { travelerId: traveler.id }));
        });
      } else if (d.amount > 0 && s.status === "CANCELED") {
        items.push(makeItem(code, d.amount));
      }
    }

    // 701 — 위약금
    if (s.penalty) {
      if (s.penalty.mode === "PER_TRAVELER" && s.penalty.perTraveler) {
        s.penalty.perTraveler.forEach((amt, i) => {
          const traveler = s.travelers[i];
          if (amt > 0)
            items.push(makeItem(701, amt, { travelerId: traveler.id }));
        });
      } else if (s.penalty.mode === "PER_PAYMENT" && s.penalty.perPayment) {
        for (const p of s.penalty.perPayment) {
          items.push(makeItem(701, p.amount, { paymentCode: p.code }));
        }
      } else if (s.penalty.mode === "PER_RESERVATION" && s.penalty.amount) {
        items.push(makeItem(701, s.penalty.amount));
      }
    }

    // 환불
    if (s.refunds) {
      for (const r of s.refunds) {
        const refundCode = r.party === "channel" ? 702 : r.party === "platform" ? 703 : 704;
        if (r.amount > 0) items.push(makeItem(refundCode, r.amount));
      }
    }

    // 정산 후 취소 reversal (502/503/603/604/605)
    if (s.postSettleCancel) {
      const item500 = items.find((it) => it.typeCode === 500);
      const item501 = items.find((it) => it.typeCode === 501);
      const item600 = items.find((it) => it.typeCode === 600);
      const item601 = items.find((it) => it.typeCode === 601);
      const item602 = items.find((it) => it.typeCode === 602);
      const item606 = items.find((it) => it.typeCode === 606);
      if (item500) items.push(makeItem(502, item500.amount));
      if (item501) items.push(makeItem(503, item501.amount));
      if (item600) items.push(makeItem(603, item600.amount));
      if (item601) items.push(makeItem(604, item601.amount));
      if (item602) items.push(makeItem(605, item602.amount));
      if (item606) items.push(makeItem(604, item606.amount, { desc: "VAT 역분개" }));
    }
  }

  // 7. CLOSING
  if (s.closing) {
    const bal = computeBalances(items);
    if (bal.channel.fund !== 0) items.push(makeItem(900, Math.abs(bal.channel.fund)));
    if (bal.platform.fund !== 0) items.push(makeItem(901, Math.abs(bal.platform.fund)));
    if (bal.supplier.fund !== 0) items.push(makeItem(902, Math.abs(bal.supplier.fund)));
  }

  const balances = computeBalances(items);
  const { violations, passes } = validate(s, items, balances);

  return { items, balances, violations, passes };
}

function defaultPaymentAmount(s: ScenarioInput): number {
  const listingTotal = s.travelers.reduce((a, t) => a + t.listingPrice, 0);
  const discountTotal = s.discounts.reduce((a, d) => {
    if (d.perTraveler) return a + d.perTraveler.reduce((x, y) => x + y, 0);
    return a + d.amount;
  }, 0);
  const syncChannels = ["ssg", "street11", "nol", "kakaoshopping", "mommom"];
  if (syncChannels.includes(s.channelId)) {
    // sync 채널 (이슈 #2): 정가로 결제되는 패턴
    return listingTotal;
  }
  return Math.max(0, listingTotal + (s.additionalCharge || 0) - discountTotal);
}

function computeChannelBalance(items: LedgerItem[]): number {
  let sum = 0;
  for (const it of items) {
    const def = TYPE_BY_CODE.get(it.typeCode);
    if (!def) continue;
    sum += def.effect.channel.fund * it.amount;
  }
  return sum;
}

function computePlatformBalance(items: LedgerItem[]): number {
  let sum = 0;
  for (const it of items) {
    const def = TYPE_BY_CODE.get(it.typeCode);
    if (!def) continue;
    sum += def.effect.platform.fund * it.amount;
  }
  return sum;
}

export function computeBalances(items: LedgerItem[]): Record<Party, { sign: number; fund: number }> {
  const out: Record<Party, { sign: number; fund: number }> = {
    customer: { sign: 0, fund: 0 },
    channel: { sign: 0, fund: 0 },
    platform: { sign: 0, fund: 0 },
    supplier: { sign: 0, fund: 0 },
  };
  for (const it of items) {
    const def = TYPE_BY_CODE.get(it.typeCode);
    if (!def) continue;
    for (const p of PARTIES) {
      out[p].sign += def.effect[p].sign * it.amount;
      out[p].fund += def.effect[p].fund * it.amount;
    }
  }
  return out;
}

function validate(
  s: ScenarioInput,
  items: LedgerItem[],
  balances: Record<Party, { sign: number; fund: number }>,
): { violations: string[]; passes: string[] } {
  const violations: string[] = [];
  const passes: string[] = [];

  // 100 존재
  const has100 = items.some((it) => it.typeCode === 100);
  if (!has100) violations.push("🔴 100:상품정가 누락 - 데이터 정합성 위배");
  else passes.push("✅ 100:상품정가 존재");

  // 100 건수 == 여행자 수
  const count100 = items.filter((it) => it.typeCode === 100).length;
  if (count100 !== s.travelers.length)
    violations.push(`⚠️ 100 건수(${count100}) ≠ 여행자 수(${s.travelers.length})`);
  else passes.push(`✅ 100 건수 = 여행자 수 (${count100}건)`);

  // 취소 시 700 검증
  if (s.status === "CANCELED") {
    const count700 = items.filter((it) => it.typeCode === 700).length;
    if (count700 === 0)
      violations.push("🔴 취소 상태인데 700:예약취소 누락 (QA2 #1 패턴)");
    else if (count700 !== s.travelers.length)
      violations.push(`⚠️ 700 건수(${count700}) ≠ 여행자 수 — 인원별 룰 위배`);
    else passes.push(`✅ 700 인원별 생성 (${count700}건)`);
  }

  // 결제 없이 환불
  const paySum = items
    .filter((it) => [400, 401, 402].includes(it.typeCode))
    .reduce((a, it) => a + it.amount, 0);
  const refSum = items
    .filter((it) => [702, 703, 704].includes(it.typeCode))
    .reduce((a, it) => a + it.amount, 0);
  if (paySum === 0 && refSum > 0)
    violations.push("🔴 결제 없이 환불 — fallback 차단 정책 위배 (QA2 #3)");

  // 잔액 0 (결산 완료 전제)
  if (s.closing) {
    for (const p of PARTIES) {
      if (balances[p].sign !== 0 || balances[p].fund !== 0)
        violations.push(
          `🔴 ${p} 잔액 ≠ 0 (sign=${balances[p].sign}, fund=${balances[p].fund})`,
        );
    }
    if (violations.length === 0) passes.push("✅ 결산 완료 잔액 0");
  } else {
    // 결산 전이지만 customer는 0이어야 (취소 완결 시)
    if (s.status === "CANCELED") {
      if (balances.customer.sign !== 0)
        violations.push(`🔴 고객 손익 잔존 (${balances.customer.sign}) — QA2 #2 패턴`);
      if (balances.customer.fund !== 0)
        violations.push(`🔴 고객 자금 잔존 (${balances.customer.fund}) — 환불 불일치`);
    }
  }

  return { violations, passes };
}
