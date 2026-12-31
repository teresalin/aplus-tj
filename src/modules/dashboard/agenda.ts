import dayjs from "dayjs";

/**
 * Groups the sessions of today and the next six days by local calendar day,
 * soonest first. Today is always included, even when it has no sessions.
 */
export function groupByDay<S extends { startTime: Date }>(
  sessions: S[],
  now: Date = new Date(),
) {
  const today = dayjs(now).format("YYYY-MM-DD");
  const tomorrow = dayjs(now).add(1, "day").format("YYYY-MM-DD");
  const end = dayjs(now).add(7, "day").format("YYYY-MM-DD");
  const byDay = new Map<string, S[]>([[today, []]]);

  for (const session of sessions) {
    const day = dayjs(session.startTime).format("YYYY-MM-DD");
    if (day < today || day >= end) continue;
    byDay.set(day, [...(byDay.get(day) ?? []), session]);
  }

  return [...byDay].map(([day, daySessions]) => ({
    day,
    label:
      day === today
        ? "Today"
        : day === tomorrow
          ? "Tomorrow"
          : dayjs(day).format("dddd, MMM D"),
    sessions: daySessions,
  }));
}
