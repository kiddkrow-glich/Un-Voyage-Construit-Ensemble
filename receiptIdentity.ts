import { createHash } from "crypto";

export interface ReceiptParts {
  date?: string | null;
  time?: string | null;
  ticket?: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;
// Old receipts are refused so a stash of past tickets cannot be replayed into the total.
const MAX_AGE_DAYS = 60;

/**
 * One canonical identity per paper receipt, whichever engine read it:
 * ISO date | HH:MM | ticket digits. All three are required; only the hash is stored.
 */
export function receiptFingerprint(parts: ReceiptParts | null, now = new Date()): string | null {
  if (!parts) return null;

  const d = parts.date?.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  const t = parts.time?.trim().match(/^(\d{1,2})[:h](\d{2})/i);
  const ticket = (parts.ticket ?? "").replace(/\D/g, "");
  if (!d || !t || ticket.length < 3) return null;
  const ticketKey = ticket.replace(/^0+(?=\d)/, ""); // "0777-21" and "777-21" are one ticket

  const [day, month] = [Number(d[1]), Number(d[2])];
  const year = d[3].length === 2 ? 2000 + Number(d[3]) : Number(d[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null; // e.g. 31/02
  const age = now.getTime() - date.getTime();
  if (age < -DAY_MS || age > MAX_AGE_DAYS * DAY_MS) return null;

  const [hh, mm] = [Number(t[1]), Number(t[2])];
  if (hh > 23 || mm > 59) return null;

  const iso = date.toISOString().slice(0, 10);
  const hhmm = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  return createHash("sha256").update(`${iso}|${hhmm}|${ticketKey}`).digest("hex");
}
