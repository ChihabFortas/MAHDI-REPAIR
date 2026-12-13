/**
 * Order numbers: MR-YYMMDD-001, restarting at 001 every day (Algiers time).
 * The counter lives in tgCounters/orders { date: "YYMMDD", seq }.
 */
import { db, COL } from "./firestore";
import type { Transaction } from "firebase-admin/firestore";
import { algiersYYMMDD } from "./format";

export function formatOrderNumber(date: string, seq: number): string {
  return `MR-${date}-${String(seq).padStart(3, "0")}`;
}

/**
 * Reserve the next order number INSIDE an existing transaction, so the number,
 * the stock decrement and the order document are written together (or not at all).
 * Firestore rule: all reads of a transaction must come before its writes, so call
 * this together with your other reads, then write.
 */
export async function nextOrderNumber(tx: Transaction, now: Date = new Date()): Promise<string> {
  const ref = db.collection(COL.counters).doc("orders");
  const snap = await tx.get(ref);
  const today = algiersYYMMDD(now);
  const data = snap.exists ? (snap.data() as { date?: string; seq?: number }) : {};
  const seq = data.date === today ? (data.seq || 0) + 1 : 1;
  tx.set(ref, { date: today, seq });
  return formatOrderNumber(today, seq);
}
