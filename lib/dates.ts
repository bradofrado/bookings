/**
 * Dates without a time, as `YYYY-MM-DD` text. A `Date` object is a moment, so
 * it can fall on another day in another time zone.
 */

const DENVER_DATE = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Denver',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Today's date where the sessions take place, whatever zone the code runs in. */
export function getTodayInDenver(now: Date = new Date()): string {
  const parts = Object.fromEntries(
    DENVER_DATE.formatToParts(now).map(({ type, value }) => [type, value])
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/** Whether the text is a day that exists, so not 2030-02-30. */
export function isDateText(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/** 0 = Sunday, 6 = Saturday. */
export function getDayOfWeek(dateText: string): number {
  return new Date(`${dateText}T00:00:00Z`).getUTCDay();
}

/** Such as "Tuesday, January 15, 2030". */
export function formatDateText(dateText: string): string {
  return new Date(`${dateText}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/** Such as "Jan 15, 2030", for lists. */
export function formatShortDateText(dateText: string): string {
  return new Date(`${dateText}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/** Turns "17:00:00" or "17:00" into "5:00 PM". */
export function formatTimeText(timeText: string): string {
  const [hours, minutes] = timeText.split(':');
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour >= 12 ? 'PM' : 'AM'}`;
}

/** A moment, such as when a request arrived, as the clock in Denver showed it. */
export function formatMoment(moment: Date): string {
  return moment.toLocaleString('en-US', {
    timeZone: 'America/Denver',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
