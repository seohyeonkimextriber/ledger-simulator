"use client";

export default function ValidationPanel({
  violations,
  passes,
}: {
  violations: string[];
  passes: string[];
}) {
  return (
    <div className="rounded-lg border border-slate-700 p-3 space-y-2">
      <div className="text-xs text-slate-400 uppercase tracking-wider">검증 결과</div>
      {violations.length === 0 && passes.length > 0 && (
        <div className="text-green-400 text-sm">✅ 모든 검증 통과</div>
      )}
      {violations.map((v, i) => (
        <div key={`v-${i}`} className="text-red-400 text-xs leading-relaxed violation px-2 py-1 rounded">
          {v}
        </div>
      ))}
      {passes.map((p, i) => (
        <div key={`p-${i}`} className="text-green-400/80 text-xs leading-relaxed">
          {p}
        </div>
      ))}
    </div>
  );
}
