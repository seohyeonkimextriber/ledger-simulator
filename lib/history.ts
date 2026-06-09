import type { RealLedger } from "./realFetch";

const KEY = "ledger-simulator.history.v1";

export type HistoryEntry = {
  id: string;            // reservationCode + timestamp
  code: string;          // reservationCode
  channel?: string;
  paymentType?: string;
  reservationStatus?: string;
  tags: string[];
  notes: string[];
  fetchedAt: string;     // ISO
  itemCount: number;
  balances: RealLedger["balances"];
  real: RealLedger;
};

export function loadHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]) {
  localStorage.setItem(KEY, JSON.stringify(entries.slice(0, 100))); // 최근 100건만
}

export function addHistory(entry: HistoryEntry) {
  const cur = loadHistory();
  // 같은 코드 + 같은 fetchedAt 중복 방지
  const filtered = cur.filter((e) => e.id !== entry.id);
  const next = [entry, ...filtered];
  saveHistory(next);
  return next;
}

export function removeHistory(id: string) {
  const cur = loadHistory();
  const next = cur.filter((e) => e.id !== id);
  saveHistory(next);
  return next;
}

export function clearHistory() {
  saveHistory([]);
}
