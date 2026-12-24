/**
 * Launch weeks run from Monday 00:00 UTC to the next Monday and are written as
 * the date of their Monday, for example "2026-12-21".
 */
const DAY = 86_400_000;
export const BOOKABLE_WEEKS = 8;

const toDate = (week: string) => new Date(`${week}T00:00:00Z`);
const toIsoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

export function getCurrentWeek(now = Date.now()): string {
  const daysSinceMonday = (new Date(now).getUTCDay() + 6) % 7;
  return toIsoDay(now - daysSinceMonday * DAY);
}

export function addWeeks(week: string, count: number): string {
  return toIsoDay(toDate(week).getTime() + count * 7 * DAY);
}

/** The weeks a maker can choose. The running week is never one of them. */
export function getBookableWeeks(): string[] {
  const current = getCurrentWeek();
  return Array.from({ length: BOOKABLE_WEEKS }, (_, i) =>
    addWeeks(current, i + 1)
  );
}

/** The chosen week, or next week when none was chosen or it has begun. */
export function getPlannedWeek(chosen: string | null | undefined): string {
  const next = addWeeks(getCurrentWeek(), 1);
  return chosen && chosen > next ? chosen : next;
}

export function isLaunchWeek(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = toDate(value).getTime();
  return !Number.isNaN(time) && getCurrentWeek(time) === value;
}

export type LaunchPhase = "upcoming" | "live" | "closed";

export function getLaunchPhase(week: string): LaunchPhase {
  const current = getCurrentWeek();
  if (week > current) return "upcoming";
  return week === current ? "live" : "closed";
}

function format(time: number, options: Intl.DateTimeFormatOptions): string {
  return new Date(time).toLocaleDateString("en-US", {
    timeZone: "UTC",
    ...options,
  });
}

/** "December 21 – 27" or "December 28 – January 3". */
export function formatWeek(week: string): string {
  const start = toDate(week).getTime();
  const end = start + 6 * DAY;
  const sameMonth = week.slice(0, 7) === toIsoDay(end).slice(0, 7);
  return `${format(start, { month: "long", day: "numeric" })} – ${format(
    end,
    sameMonth ? { day: "numeric" } : { month: "long", day: "numeric" }
  )}`;
}

/** "Monday, January 4". */
export function formatLaunchDay(week: string): string {
  return format(toDate(week).getTime(), {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

/** "3 days left" until the running week closes. */
export function formatTimeLeft(week: string, now = Date.now()): string {
  const hours = Math.max(
    1,
    Math.ceil((toDate(addWeeks(week, 1)).getTime() - now) / 3_600_000)
  );
  if (hours > 48) return `${Math.floor(hours / 24)} days left`;
  return `${hours} ${hours === 1 ? "hour" : "hours"} left`;
}
