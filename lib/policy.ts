// 백시트(https://app.notion.com/p/37986ade8e7781d597d9cb42ed82b832) 정책을 그대로 코드화.
// 각 typeCode의 subject(customer/channel/platform/supplier) × dim(sign/fund) 영향을 정의.

export type Party = "customer" | "channel" | "platform" | "supplier";
export type Dim = "sign" | "fund";

export type PartyEffect = { sign: number; fund: number };

export type LedgerTypeDef = {
  code: number;
  name: string;
  kind:
    | "CHARGE"
    | "DISCOUNT"
    | "COUPON"
    | "PAYMENT"
    | "TRANSFER"
    | "FEE"
    | "REFUND"
    | "ADJUSTMENT"
    | "CLOSING";
  basis: string; // amount 산정 기준
  perTraveler?: boolean; // 여행자별 1건 생성?
  note?: string;
  effect: Record<Party, PartyEffect>;
};

const e = (
  c: PartyEffect,
  ch: PartyEffect,
  p: PartyEffect,
  s: PartyEffect,
): Record<Party, PartyEffect> => ({ customer: c, channel: ch, platform: p, supplier: s });

const z: PartyEffect = { sign: 0, fund: 0 };

export const LEDGER_TYPES: LedgerTypeDef[] = [
  // CHARGE
  {
    code: 100,
    name: "상품정가",
    kind: "CHARGE",
    basis: "예약 시점 listingPrice (여행자별 1건)",
    perTraveler: true,
    note: "🔴 모든 예약 ledger에 무조건 존재 필수",
    effect: e({ sign: -1, fund: 0 }, z, z, z),
  },
  {
    code: 101,
    name: "추가비용",
    kind: "CHARGE",
    basis: "수동 입력",
    effect: e({ sign: -1, fund: 0 }, z, z, z),
  },

  // DISCOUNT - 특가 (200~202)
  {
    code: 200,
    name: "특가할인(채널)",
    kind: "DISCOUNT",
    basis: "discountShare.channel (여행자별)",
    perTraveler: true,
    effect: e({ sign: 1, fund: 0 }, { sign: -1, fund: 0 }, z, z),
  },
  {
    code: 201,
    name: "특가할인(플랫폼)",
    kind: "DISCOUNT",
    basis: "discountShare.tripstore (여행자별)",
    perTraveler: true,
    effect: e({ sign: 1, fund: 0 }, z, { sign: -1, fund: 0 }, z),
  },
  {
    code: 202,
    name: "특가할인(여행사)",
    kind: "DISCOUNT",
    basis: "discountShare.supplier (여행자별)",
    perTraveler: true,
    effect: e({ sign: 1, fund: 0 }, z, z, { sign: -1, fund: 0 }),
  },

  // DISCOUNT - 커스텀 (210~212)
  {
    code: 210,
    name: "커스텀할인(채널)",
    kind: "DISCOUNT",
    basis: "수동 입력 - 채널 부담",
    effect: e({ sign: 1, fund: 0 }, { sign: -1, fund: 0 }, z, z),
  },
  {
    code: 211,
    name: "커스텀할인(플랫폼)",
    kind: "DISCOUNT",
    basis: "수동 입력 - 플랫폼 부담",
    effect: e({ sign: 1, fund: 0 }, z, { sign: -1, fund: 0 }, z),
  },
  {
    code: 212,
    name: "커스텀할인(여행사)",
    kind: "DISCOUNT",
    basis: "수동 입력 - 여행사 부담",
    effect: e({ sign: 1, fund: 0 }, z, z, { sign: -1, fund: 0 }),
  },

  // COUPON (300~302)
  {
    code: 300,
    name: "쿠폰할인(채널)",
    kind: "COUPON",
    basis: "사용 쿠폰액",
    effect: e({ sign: 1, fund: 0 }, { sign: -1, fund: 0 }, z, z),
  },
  {
    code: 301,
    name: "쿠폰할인(플랫폼)",
    kind: "COUPON",
    basis: "사용 쿠폰액",
    effect: e({ sign: 1, fund: 0 }, z, { sign: -1, fund: 0 }, z),
  },
  {
    code: 302,
    name: "쿠폰할인(여행사)",
    kind: "COUPON",
    basis: "사용 쿠폰액",
    effect: e({ sign: 1, fund: 0 }, z, z, { sign: -1, fund: 0 }),
  },

  // PAYMENT (400~402)
  {
    code: 400,
    name: "고객결제(채널)",
    kind: "PAYMENT",
    basis: "채널사 실결제액",
    note: "sync 채널(SSG/11번가/NOL/카카오쇼핑)",
    effect: e({ sign: 0, fund: 1 }, { sign: 0, fund: 1 }, z, z),
  },
  {
    code: 401,
    name: "고객결제(플랫폼)",
    kind: "PAYMENT",
    basis: "플랫폼 PG 실결제액",
    note: "tripstore/kakaobank/네이버쇼핑 등",
    effect: e({ sign: 0, fund: 1 }, z, { sign: 0, fund: 1 }, z),
  },
  {
    code: 402,
    name: "고객결제(여행사)",
    kind: "PAYMENT",
    basis: "여행사 직결제액",
    note: "경품/SKIP_PAYMENT 케이스",
    effect: e({ sign: 0, fund: 1 }, z, z, { sign: 0, fund: 1 }),
  },

  // TRANSFER (500~503)
  {
    code: 500,
    name: "채널 대금 이전",
    kind: "TRANSFER",
    basis: "채널자금 잔액",
    effect: e(z, { sign: 0, fund: -1 }, { sign: 0, fund: 1 }, z),
  },
  {
    code: 501,
    name: "플랫폼 대금 이전",
    kind: "TRANSFER",
    basis: "플랫폼자금 잔액 전액",
    effect: e(z, z, { sign: 0, fund: -1 }, { sign: 0, fund: 1 }),
  },
  {
    code: 502,
    name: "채널 대금 이전 취소",
    kind: "TRANSFER",
    basis: "500 역분개",
    effect: e(z, { sign: 0, fund: 1 }, { sign: 0, fund: -1 }, z),
  },
  {
    code: 503,
    name: "플랫폼 대금 이전 취소",
    kind: "TRANSFER",
    basis: "501 역분개",
    effect: e(z, z, { sign: 0, fund: 1 }, { sign: 0, fund: -1 }),
  },

  // FEE (600~606)
  {
    code: 600,
    name: "채널수수료",
    kind: "FEE",
    basis: "결제 순액 × 채널수수료율",
    effect: e(z, { sign: 1, fund: 0 }, { sign: -1, fund: 0 }, z),
  },
  {
    code: 601,
    name: "PG수수료",
    kind: "FEE",
    basis: "PG수수료 (부가세 별도)",
    note: "결제건(401)별 분리",
    effect: e(z, z, { sign: -1, fund: 0 }, z),
  },
  {
    code: 602,
    name: "플랫폼이용료",
    kind: "FEE",
    basis: "결제 순액 × 이용료율",
    effect: e(z, z, { sign: 1, fund: 0 }, { sign: -1, fund: 0 }),
  },
  {
    code: 603,
    name: "채널수수료 취소",
    kind: "FEE",
    basis: "600 역분개",
    effect: e(z, { sign: -1, fund: 0 }, { sign: 1, fund: 0 }, z),
  },
  {
    code: 604,
    name: "PG수수료 취소",
    kind: "FEE",
    basis: "601 역분개",
    effect: e(z, z, { sign: 1, fund: 0 }, z),
  },
  {
    code: 605,
    name: "플랫폼이용료 취소",
    kind: "FEE",
    basis: "602 역분개",
    effect: e(z, z, { sign: -1, fund: 0 }, { sign: 1, fund: 0 }),
  },
  {
    code: 606,
    name: "PG수수료 부가세",
    kind: "FEE",
    basis: "PG수수료 부가세 (별도 아이템)",
    note: "🆕 신규 분리 (2026-06)",
    effect: e(z, z, { sign: -1, fund: 0 }, z),
  },

  // REFUND (700~742)
  {
    code: 700,
    name: "예약취소",
    kind: "REFUND",
    basis: "인원별 1건씩, amount = 여행자별 listingPrice",
    perTraveler: true,
    note: "100과 1:1 매칭",
    effect: e({ sign: 1, fund: 0 }, z, z, z),
  },
  {
    code: 701,
    name: "취소위약금",
    kind: "REFUND",
    basis: "신규: 인원+예약 단위 / 기존: 트립결제코드 단위",
    effect: e({ sign: -1, fund: 0 }, z, z, z),
  },
  {
    code: 702,
    name: "환불실행(채널)",
    kind: "REFUND",
    basis: "실 환불액",
    effect: e({ sign: 0, fund: -1 }, { sign: 0, fund: -1 }, z, z),
  },
  {
    code: 703,
    name: "환불실행(플랫폼)",
    kind: "REFUND",
    basis: "실 환불액",
    effect: e({ sign: 0, fund: -1 }, z, { sign: 0, fund: -1 }, z),
  },
  {
    code: 704,
    name: "환불실행(여행사)",
    kind: "REFUND",
    basis: "실 환불액",
    effect: e({ sign: 0, fund: -1 }, z, z, { sign: 0, fund: -1 }),
  },
  {
    code: 710,
    name: "부분취소",
    kind: "REFUND",
    basis: "취소 상품 정가",
    effect: e({ sign: 1, fund: 0 }, z, z, z),
  },
  {
    code: 720,
    name: "특가취소(채널)",
    kind: "REFUND",
    basis: "200 환원",
    effect: e({ sign: -1, fund: 0 }, { sign: 1, fund: 0 }, z, z),
  },
  {
    code: 721,
    name: "특가취소(플랫폼)",
    kind: "REFUND",
    basis: "201 환원",
    effect: e({ sign: -1, fund: 0 }, z, { sign: 1, fund: 0 }, z),
  },
  {
    code: 722,
    name: "특가취소(여행사)",
    kind: "REFUND",
    basis: "202 환원",
    effect: e({ sign: -1, fund: 0 }, z, z, { sign: 1, fund: 0 }),
  },
  {
    code: 730,
    name: "쿠폰취소(채널)",
    kind: "REFUND",
    basis: "300 환원",
    effect: e({ sign: -1, fund: 0 }, { sign: 1, fund: 0 }, z, z),
  },
  {
    code: 731,
    name: "쿠폰취소(플랫폼)",
    kind: "REFUND",
    basis: "301 환원",
    effect: e({ sign: -1, fund: 0 }, z, { sign: 1, fund: 0 }, z),
  },
  {
    code: 732,
    name: "쿠폰취소(여행사)",
    kind: "REFUND",
    basis: "302 환원",
    effect: e({ sign: -1, fund: 0 }, z, z, { sign: 1, fund: 0 }),
  },
  {
    code: 740,
    name: "커스텀할인취소(채널)",
    kind: "REFUND",
    basis: "210 환원",
    effect: e({ sign: -1, fund: 0 }, { sign: 1, fund: 0 }, z, z),
  },
  {
    code: 741,
    name: "커스텀할인취소(플랫폼)",
    kind: "REFUND",
    basis: "211 환원",
    effect: e({ sign: -1, fund: 0 }, z, { sign: 1, fund: 0 }, z),
  },
  {
    code: 742,
    name: "커스텀할인취소(여행사)",
    kind: "REFUND",
    basis: "212 환원",
    effect: e({ sign: -1, fund: 0 }, z, z, { sign: 1, fund: 0 }),
  },

  // ADJUSTMENT
  {
    code: 800,
    name: "정산조정(플랫폼→여행사)",
    kind: "ADJUSTMENT",
    basis: "수동 입력",
    effect: e(z, z, { sign: -1, fund: -1 }, { sign: 1, fund: 1 }),
  },
  {
    code: 801,
    name: "정산조정(여행사→플랫폼)",
    kind: "ADJUSTMENT",
    basis: "수동 입력",
    effect: e(z, z, { sign: 1, fund: 1 }, { sign: -1, fund: -1 }),
  },

  // CLOSING
  {
    code: 900,
    name: "채널 결산 출금",
    kind: "CLOSING",
    basis: "채널 자금 잔액",
    effect: e(z, { sign: 0, fund: -1 }, z, z),
  },
  {
    code: 901,
    name: "플랫폼 결산 출금",
    kind: "CLOSING",
    basis: "플랫폼 자금 잔액",
    effect: e(z, z, { sign: 0, fund: -1 }, z),
  },
  {
    code: 902,
    name: "여행사 결산 출금",
    kind: "CLOSING",
    basis: "여행사 자금 잔액",
    effect: e(z, z, z, { sign: 0, fund: -1 }),
  },
];

export const TYPE_BY_CODE = new Map(LEDGER_TYPES.map((t) => [t.code, t]));

export const PARTIES: Party[] = ["customer", "channel", "platform", "supplier"];
export const PARTY_LABEL: Record<Party, string> = {
  customer: "고객",
  channel: "채널",
  platform: "플랫폼",
  supplier: "여행사",
};

export const CHANNELS = [
  { id: "tripstore", label: "트립스토어", payment: 401 },
  { id: "ssg", label: "SSG (sync)", payment: 400 },
  { id: "street11", label: "11번가 (sync)", payment: 400 },
  { id: "nol", label: "NOL (sync)", payment: 400 },
  { id: "kakaoshopping", label: "카카오쇼핑 (sync)", payment: 400 },
  { id: "navershopping", label: "네이버쇼핑", payment: 401 },
  { id: "kakaobank", label: "카카오뱅크", payment: 401 },
  { id: "mommom", label: "맘맘 (정책정리중)", payment: 400 },
  { id: "tht", label: "THT (별도)", payment: 401 },
];

export const PAYMENT_TYPES = [
  { id: "FULL_PAYMENT", label: "전액결제" },
  { id: "PARTIAL_PAYMENT", label: "분할결제 (예약금+잔금)" },
  { id: "LINK_PAYMENT", label: "결제링크/가상계좌" },
  { id: "SKIP_PAYMENT", label: "결제생략 (경품/여행사직수납)" },
];

export const RESERVATION_STATUS = [
  { id: "CONFIRMED", label: "예약확정" },
  { id: "CANCELED", label: "예약취소" },
  { id: "PARTIAL_CANCELED", label: "부분취소" },
  { id: "EXPIRED", label: "만료/미입금" },
];
