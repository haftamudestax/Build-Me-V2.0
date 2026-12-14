/** UTC midnight at the start of a period of `days` days that ends today. */
export function periodStart(days: number, now: Date = new Date()): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1)),
  );
}

/** Every day of the period as YYYY-MM-DD, oldest first, ending today (UTC). */
export function buildDayKeys(days: number, now: Date = new Date()): string[] {
  return Array.from({ length: days }, (_, index) =>
    new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (days - 1 - index),
      ),
    )
      .toISOString()
      .slice(0, 10),
  );
}

/** Lines the rows up with the day keys, using 0 for days with no rows. */
export function seriesByDay(
  keys: string[],
  rows: Array<{ day: string; total: number }>,
): number[] {
  const totals = new Map(rows.map((row) => [row.day, row.total]));

  return keys.map((key) => totals.get(key) ?? 0);
}