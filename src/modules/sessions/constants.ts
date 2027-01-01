import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import type { Prisma, SessionStatus } from "@prisma/client";
import { schoolDay, startOfSchoolDay } from "@/lib/dates";

dayjs.extend(utc);

export const SESSION_STATUSES = [
  "Scheduled",
  "Cancelled",
] as const satisfies readonly SessionStatus[];

export const SESSION_RANGES = [
  "last7Days",
  "thisMonth",
  "yearToDate",
  "all",
] as const;

export type SessionRange = (typeof SESSION_RANGES)[number];

export const DEFAULT_SESSION_RANGE: SessionRange = "thisMonth";

/** Normalizes a raw `?range=` search param, falling back to the default. */
export function parseSessionRange(raw?: string | string[]): SessionRange {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  return SESSION_RANGES.includes(candidate as SessionRange)
    ? (candidate as SessionRange)
    : DEFAULT_SESSION_RANGE;
}

/** The session start-time window for a range, in the school's timezone (`undefined` = no limit). */
export function sessionStartTimeFilter(
  range: SessionRange,
  now: Date = new Date(),
): Prisma.DateTimeFilter | undefined {
  const today = dayjs.utc(schoolDay(now));
  switch (range) {
    case "last7Days":
      return { gte: dayjs.utc(now).subtract(7, "day").toDate(), lt: now };
    case "thisMonth":
      return {
        gte: startOfSchoolDay(today.startOf("month").toDate()),
        lt: startOfSchoolDay(today.startOf("month").add(1, "month").toDate()),
      };
    case "yearToDate":
      return { gte: startOfSchoolDay(today.startOf("year").toDate()) };
    case "all":
      return undefined;
  }
}
