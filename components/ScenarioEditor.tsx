"use client";
import { CHANNELS, PAYMENT_TYPES, RESERVATION_STATUS } from "@/lib/policy";
import type { ScenarioInput, Traveler, DiscountInput } from "@/lib/simulator";

const fmt = (n: number) => n.toLocaleString("ko-KR");

export default function ScenarioEditor({
  scenario,
  onChange,
}: {
  scenario: ScenarioInput;
  onChange: (s: ScenarioInput) => void;
}) {
  const update = (patch: Partial<ScenarioInput>) => onChange({ ...scenario, ...patch });

  const updateTraveler = (idx: number, t: Partial<Traveler>) => {
    const next = [...scenario.travelers];
    next[idx] = { ...next[idx], ...t };
    update({ travelers: next });
  };

  const addTraveler = () => {
    update({
      travelers: [
        ...scenario.travelers,
        {
          id: `T${scenario.travelers.length + 1}`,
          label: `여행자 ${scenario.travelers.length + 1}`,
          listingPrice: 1_000_000,
        },
      ],
    });
  };

  const removeTraveler = (idx: number) => {
    update({ travelers: scenario.travelers.filter((_, i) => i !== idx) });
  };

  const updateDiscount = (idx: number, d: Partial<DiscountInput>) => {
    const next = [...scenario.discounts];
    next[idx] = { ...next[idx], ...d };
    update({ discounts: next });
  };

  const addDiscount = () => {
    update({
      discounts: [
        ...scenario.discounts,
        { kind: "TUKGAH", party: "platform", amount: 0 },
      ],
    });
  };

  const removeDiscount = (idx: number) => {
    update({ discounts: scenario.discounts.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-4 text-xs">
      <Section title="채널 · 결제유형 · 상태">
        <div className="grid grid-cols-3 gap-2">
          <Select
            label="채널"
            value={scenario.channelId}
            options={CHANNELS.map((c) => ({ id: c.id, label: c.label }))}
            onChange={(v) => update({ channelId: v })}
          />
          <Select
            label="결제유형"
            value={scenario.paymentType}
            options={PAYMENT_TYPES}
            onChange={(v) => update({ paymentType: v as any })}
          />
          <Select
            label="예약상태"
            value={scenario.status}
            options={RESERVATION_STATUS}
            onChange={(v) => update({ status: v as any })}
          />
        </div>
      </Section>

      <Section
        title={`여행자 (${scenario.travelers.length}명, 합계 ${fmt(
          scenario.travelers.reduce((a, t) => a + t.listingPrice, 0),
        )}원)`}
        action={
          <button onClick={addTraveler} className="text-blue-400 hover:underline text-[10px]">
            + 여행자 추가
          </button>
        }
      >
        <div className="space-y-1">
          {scenario.travelers.map((t, i) => (
            <div key={i} className="flex gap-1 items-center">
              <input
                value={t.label}
                onChange={(e) => updateTraveler(i, { label: e.target.value })}
                className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1"
              />
              <input
                type="number"
                value={t.listingPrice}
                onChange={(e) => updateTraveler(i, { listingPrice: Number(e.target.value) })}
                className="w-32 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-right font-mono"
              />
              <button
                onClick={() => removeTraveler(i)}
                className="text-red-400 px-2 hover:text-red-300"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title={`할인 (${scenario.discounts.length}건)`}
        action={
          <button onClick={addDiscount} className="text-blue-400 hover:underline text-[10px]">
            + 할인 추가
          </button>
        }
      >
        <div className="space-y-1">
          {scenario.discounts.map((d, i) => (
            <div key={i} className="flex gap-1 items-center">
              <select
                value={d.kind}
                onChange={(e) => updateDiscount(i, { kind: e.target.value as any })}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1"
              >
                <option value="TUKGAH">특가(200)</option>
                <option value="CUSTOM">커스텀(210)</option>
                <option value="COUPON">쿠폰(300)</option>
              </select>
              <select
                value={d.party}
                onChange={(e) => updateDiscount(i, { party: e.target.value as any })}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1"
              >
                <option value="channel">채널</option>
                <option value="platform">플랫폼</option>
                <option value="supplier">여행사</option>
              </select>
              <input
                type="number"
                value={d.amount}
                onChange={(e) => updateDiscount(i, { amount: Number(e.target.value) })}
                className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-right font-mono"
              />
              <button
                onClick={() => removeDiscount(i)}
                className="text-red-400 px-2 hover:text-red-300"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </Section>

      <Section title="결제 내역 (paymentBreakdown)">
        <div className="space-y-1">
          {(scenario.paymentBreakdown || []).map((p, i) => (
            <div key={i} className="flex gap-1">
              <input
                value={p.paymentCode}
                onChange={(e) => {
                  const next = [...(scenario.paymentBreakdown || [])];
                  next[i] = { ...next[i], paymentCode: e.target.value };
                  update({ paymentBreakdown: next });
                }}
                className="w-24 bg-slate-800 border border-slate-700 rounded px-2 py-1"
              />
              <input
                type="number"
                value={p.amount}
                onChange={(e) => {
                  const next = [...(scenario.paymentBreakdown || [])];
                  next[i] = { ...next[i], amount: Number(e.target.value) };
                  update({ paymentBreakdown: next });
                }}
                className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-right font-mono"
              />
              <button
                onClick={() => {
                  const next = (scenario.paymentBreakdown || []).filter((_, idx) => idx !== i);
                  update({ paymentBreakdown: next });
                }}
                className="text-red-400 px-2 hover:text-red-300"
              >
                ×
              </button>
            </div>
          ))}
          <button
            onClick={() =>
              update({
                paymentBreakdown: [
                  ...(scenario.paymentBreakdown || []),
                  {
                    paymentCode: `-00${(scenario.paymentBreakdown || []).length + 1}`,
                    amount: 0,
                  },
                ],
              })
            }
            className="text-blue-400 hover:underline text-[10px]"
          >
            + 결제 추가
          </button>
        </div>
      </Section>

      <Section title="옵션">
        <div className="space-y-1">
          <Check
            checked={!!scenario.settled}
            label="정산 완료 (500/501/600/601/602/606 발생)"
            onChange={(v) => update({ settled: v })}
          />
          <Check
            checked={!!scenario.postSettleCancel}
            label="정산 후 취소 (502/503/603/604/605 reversal)"
            onChange={(v) => update({ postSettleCancel: v })}
          />
          <Check
            checked={!!scenario.closing}
            label="결산 출금 (900/901/902)"
            onChange={(v) => update({ closing: v })}
          />
        </div>
      </Section>

      {(scenario.status === "CANCELED" || scenario.status === "PARTIAL_CANCELED") && (
        <CancelSection scenario={scenario} update={update} />
      )}

      {scenario.note && (
        <div className="text-[10px] text-amber-300/80 bg-amber-900/20 border border-amber-700/30 rounded p-2">
          📝 {scenario.note}
        </div>
      )}
      {scenario.expectedIssues && scenario.expectedIssues.length > 0 && (
        <div className="text-[10px] text-red-300/80 bg-red-900/20 border border-red-700/30 rounded p-2">
          🐛 의도 재현 이슈: {scenario.expectedIssues.join(", ")}
        </div>
      )}
    </div>
  );
}

function CancelSection({
  scenario,
  update,
}: {
  scenario: ScenarioInput;
  update: (patch: Partial<ScenarioInput>) => void;
}) {
  const paySum = (scenario.paymentBreakdown || []).reduce((a, p) => a + p.amount, 0);

  const fillFullRefund = () => {
    update({
      penalty: { mode: "PER_RESERVATION", amount: 0 },
      refunds: paySum > 0
        ? [
            {
              party: scenario.channelId === "ssg" || scenario.channelId === "street11" || scenario.channelId === "nol" || scenario.channelId === "kakaoshopping" || scenario.channelId === "mommom" ? "channel" : "platform",
              amount: paySum,
            },
          ]
        : [],
    });
  };
  const fillPartialRefund = (penaltyPct: number) => {
    const penalty = Math.round(paySum * penaltyPct);
    update({
      penalty: { mode: "PER_RESERVATION", amount: penalty },
      refunds: paySum - penalty > 0
        ? [
            {
              party: scenario.channelId === "ssg" || scenario.channelId === "street11" || scenario.channelId === "nol" || scenario.channelId === "kakaoshopping" || scenario.channelId === "mommom" ? "channel" : "platform",
              amount: paySum - penalty,
            },
          ]
        : [],
    });
  };
  const fillPerTraveler = (penaltyEach: number) => {
    update({
      penalty: {
        mode: "PER_TRAVELER",
        perTraveler: scenario.travelers.map(() => penaltyEach),
      },
      refunds: paySum - penaltyEach * scenario.travelers.length > 0
        ? [
            {
              party: scenario.channelId === "ssg" || scenario.channelId === "street11" || scenario.channelId === "nol" || scenario.channelId === "kakaoshopping" || scenario.channelId === "mommom" ? "channel" : "platform",
              amount: paySum - penaltyEach * scenario.travelers.length,
            },
          ]
        : [],
    });
  };

  return (
    <div className="rounded border border-red-700/30 bg-red-900/10 p-2 space-y-3">
      <div className="text-[10px] uppercase tracking-wider text-red-300">
        🚨 취소 정보 (위약금 · 환불)
      </div>

      <Section
        title="자동 채움"
        action={null}
      >
        <div className="flex flex-wrap gap-1">
          <button
            onClick={fillFullRefund}
            className="text-[10px] px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded"
          >
            전액 환불 (위약금 0)
          </button>
          <button
            onClick={() => fillPartialRefund(0.1)}
            className="text-[10px] px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded"
          >
            10% 위약금
          </button>
          <button
            onClick={() => fillPartialRefund(0.3)}
            className="text-[10px] px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded"
          >
            30% 위약금
          </button>
          <button
            onClick={() => fillPartialRefund(0.5)}
            className="text-[10px] px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded"
          >
            50% 위약금
          </button>
          <button
            onClick={() => fillPerTraveler(50_000)}
            className="text-[10px] px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded"
          >
            인원별 5만원
          </button>
          <button
            onClick={() => update({ penalty: undefined, refunds: [] })}
            className="text-[10px] px-2 py-1 bg-red-900/50 hover:bg-red-900 rounded"
          >
            초기화
          </button>
        </div>
      </Section>

      <Section title="위약금 (701)">
        <div className="space-y-1">
          <div className="flex gap-1">
            <select
              value={scenario.penalty?.mode || ""}
              onChange={(e) => {
                const mode = e.target.value as any;
                if (!mode) {
                  update({ penalty: undefined });
                  return;
                }
                update({
                  penalty: {
                    mode,
                    amount: 0,
                    perTraveler: scenario.travelers.map(() => 0),
                    perPayment: (scenario.paymentBreakdown || []).map((p) => ({
                      code: p.paymentCode,
                      amount: 0,
                    })),
                  },
                });
              }}
              className="bg-slate-800 border border-slate-700 rounded px-2 py-1 flex-1"
            >
              <option value="">위약금 없음</option>
              <option value="PER_RESERVATION">예약 단위 1건</option>
              <option value="PER_TRAVELER">인원별</option>
              <option value="PER_PAYMENT">결제건별 (트립결제코드)</option>
            </select>
          </div>
          {scenario.penalty?.mode === "PER_RESERVATION" && (
            <input
              type="number"
              value={scenario.penalty.amount || 0}
              onChange={(e) =>
                update({
                  penalty: { ...scenario.penalty!, amount: Number(e.target.value) },
                })
              }
              className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-right font-mono"
              placeholder="위약금 금액"
            />
          )}
          {scenario.penalty?.mode === "PER_TRAVELER" &&
            scenario.travelers.map((t, i) => (
              <div key={t.id} className="flex gap-1 items-center">
                <span className="w-20 text-slate-400">{t.label}</span>
                <input
                  type="number"
                  value={scenario.penalty?.perTraveler?.[i] || 0}
                  onChange={(e) => {
                    const next = [...(scenario.penalty?.perTraveler || [])];
                    next[i] = Number(e.target.value);
                    update({ penalty: { ...scenario.penalty!, perTraveler: next } });
                  }}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-right font-mono"
                />
              </div>
            ))}
          {scenario.penalty?.mode === "PER_PAYMENT" &&
            (scenario.paymentBreakdown || []).map((p, i) => (
              <div key={p.paymentCode} className="flex gap-1 items-center">
                <span className="w-20 text-slate-400 font-mono">{p.paymentCode}</span>
                <input
                  type="number"
                  value={scenario.penalty?.perPayment?.[i]?.amount || 0}
                  onChange={(e) => {
                    const next = [...(scenario.penalty?.perPayment || [])];
                    next[i] = { ...next[i], amount: Number(e.target.value) };
                    update({ penalty: { ...scenario.penalty!, perPayment: next } });
                  }}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-right font-mono"
                />
              </div>
            ))}
        </div>
      </Section>

      <Section
        title={`환불 (${(scenario.refunds || []).length}건)`}
        action={
          <button
            onClick={() =>
              update({
                refunds: [...(scenario.refunds || []), { party: "platform", amount: 0 }],
              })
            }
            className="text-blue-400 hover:underline text-[10px]"
          >
            + 환불 추가
          </button>
        }
      >
        <div className="space-y-1">
          {(scenario.refunds || []).map((r, i) => (
            <div key={i} className="flex gap-1 items-center">
              <select
                value={r.party}
                onChange={(e) => {
                  const next = [...(scenario.refunds || [])];
                  next[i] = { ...next[i], party: e.target.value as any };
                  update({ refunds: next });
                }}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1"
              >
                <option value="channel">채널 (702)</option>
                <option value="platform">플랫폼 (703)</option>
                <option value="supplier">여행사 (704)</option>
              </select>
              <input
                type="number"
                value={r.amount}
                onChange={(e) => {
                  const next = [...(scenario.refunds || [])];
                  next[i] = { ...next[i], amount: Number(e.target.value) };
                  update({ refunds: next });
                }}
                className="flex-1 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-right font-mono"
              />
              <button
                onClick={() => {
                  const next = (scenario.refunds || []).filter((_, idx) => idx !== i);
                  update({ refunds: next });
                }}
                className="text-red-400 px-2 hover:text-red-300"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </Section>

      {scenario.status === "PARTIAL_CANCELED" && (
        <Section title="부분취소 — 취소된 여행자">
          <div className="space-y-1">
            {scenario.travelers.map((t) => (
              <label key={t.id} className="flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={(scenario.cancelTravelerIds || []).includes(t.id)}
                  onChange={(e) => {
                    const cur = scenario.cancelTravelerIds || [];
                    const next = e.target.checked
                      ? [...cur, t.id]
                      : cur.filter((id) => id !== t.id);
                    update({ cancelTravelerIds: next });
                  }}
                />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
        </Section>
      )}

      <Section title="정산 후 취소">
        <Check
          checked={!!scenario.postSettleCancel}
          label="정산까지 한 뒤 취소 (502/503/603/604/605 자동 reversal)"
          onChange={(v) => update({ postSettleCancel: v })}
        />
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[10px] uppercase tracking-wider text-slate-400">{title}</div>
        {action}
      </div>
      {children}
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <div className="text-[9px] uppercase text-slate-500 mb-0.5">{label}</div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Check({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-white">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded"
      />
      <span>{label}</span>
    </label>
  );
}
