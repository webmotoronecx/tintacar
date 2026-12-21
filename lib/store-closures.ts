import { z } from "zod";

/** A run of days the store is shut (its own closure or a public holiday), from the portal: store-local dates. */
export const closureSchema = z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), note: z.string().catch("") });
export type StoreClosure = z.infer<typeof closureSchema>;

const LOOKAHEAD_DAYS = 14;

/** Today as "YYYY-MM-DD" in eastern Australia (a day either side doesn't matter for a notice). */
export const todayIso = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(now);

const label = (iso: string) =>
  new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(",", "");

/**
 * The closure a visitor should know about: one under way, else the next one starting within two weeks.
 * "Closed Thu 24 Dec – Mon 4 Jan (Christmas break)", or null.
 */
export function closureNotice(closures: readonly StoreClosure[], now = new Date()): string | null {
  const today = todayIso(now);
  const horizon = todayIso(new Date(now.getTime() + LOOKAHEAD_DAYS * 86_400_000));
  const shown = closures
    .filter((c) => c.to >= today && c.from <= horizon && c.from <= c.to)
    .sort((a, b) => a.from.localeCompare(b.from))[0];
  if (!shown) return null;
  const span = shown.from === shown.to ? label(shown.from) : `${label(shown.from)} – ${label(shown.to)}`;
  return shown.note.trim() ? `Closed ${span} (${shown.note.trim()})` : `Closed ${span}`;
}
