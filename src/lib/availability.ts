export const REASON_CODES = [
  'AVAILABLE',
  'BLOCKED',
  'OUT_OF_RANGE',
  'INVALID_ORDER',
  'PAST_TIME',
  'TOO_LONG',
  'OVERLAP',
] as const;

export type ReasonCode = (typeof REASON_CODES)[number];

export const MAX_DURATION = 120; // minutes
export const DAY_MINUTES = 1440;
export const MIN_MINUTE = 0;
export const MAX_MINUTE = DAY_MINUTES; // end may equal the end of the day

export type Booking = { start: number; end: number };

export type CheckResult =
  | { status: 'available' }
  | { status: 'unavailable'; reason: string; code: ReasonCode };

export function isMinuteInRange(value: number): boolean {
  return value >= MIN_MINUTE && value <= MAX_MINUTE;
}

/** Convert minutes-after-midnight to a HH:MM clock string. */
export function formatClock(minutes: number): string {
  if (minutes === MAX_MINUTE) return '24:00';
  const m = ((Math.trunc(minutes) % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Two half-open intervals overlap iff they share any interior point. */
function overlaps(a: Booking, b: { start: number; end: number }): boolean {
  return a.start < b.end && b.start < a.end;
}

/**
 * Pure availability check. Does not mutate `bookings` and does not create
 * any booking. Returns an unambiguous Available / Unavailable result with a
 * plain-language reason when unavailable.
 */
export function canBook(
  start: number,
  end: number,
  now: number,
  bookings: readonly Booking[],
  blocked: boolean,
): CheckResult {
  if (blocked) {
    return { status: 'unavailable', reason: 'The room is blocked.', code: 'BLOCKED' };
  }
  // Both values must be real numbers inside the day; NaN and Infinity fail this check too.
  if (!(start >= MIN_MINUTE && start <= MAX_MINUTE && end >= MIN_MINUTE && end <= MAX_MINUTE)) {
    return {
      status: 'unavailable',
      reason: `Times must be between ${MIN_MINUTE} and ${MAX_MINUTE} minutes after midnight.`,
      code: 'OUT_OF_RANGE',
    };
  }
  if (start >= end) {
    return {
      status: 'unavailable',
      reason: 'The end time must be after the start time.',
      code: 'INVALID_ORDER',
    };
  }
  if (start <= now) {
    return {
      status: 'unavailable',
      reason: `The start time must be after the current time (${formatClock(now)}).`,
      code: 'PAST_TIME',
    };
  }
  if (end - start > MAX_DURATION) {
    const length = end - start;
    const over = length - MAX_DURATION;
    return {
      status: 'unavailable',
      reason: `The booking is ${length} minutes long, which is ${over} minute${over === 1 ? '' : 's'} over the ${MAX_DURATION}-minute maximum. The latest end time for this start is ${formatClock(start + MAX_DURATION)}; other bookings may still apply.`,
      code: 'TOO_LONG',
    };
  }
  for (const b of bookings) {
    if (overlaps(b, { start, end })) {
      return {
        status: 'unavailable',
        reason: `It overlaps the existing booking ${b.start}-${b.end} (${formatClock(b.start)}-${formatClock(b.end)}).`,
        code: 'OVERLAP',
      };
    }
  }
  return { status: 'available' };
}

export function checkRoom(
  room: { blocked: boolean; bookings: readonly Booking[] },
  start: number,
  end: number,
  now: number,
): CheckResult {
  return canBook(start, end, now, room.bookings, room.blocked);
}

export type ParseState =
  | { kind: 'empty' }
  | { kind: 'invalid' }
  | { kind: 'ok'; value: number };

// HH:MM (00:00-23:59, hour may have one digit) or exactly 24:00 for the end of the day.
const CLOCK_TEXT = /^(?:(24):(00)|([01]?\d|2[0-3]):([0-5]\d))$/;

/** Parse a raw input string (whole minutes or HH:MM) into minutes after midnight, without correcting it. */
export function parseMinutes(raw: string): ParseState {
  const trimmed = raw.trim();
  if (trimmed === '') return { kind: 'empty' };
  const clock = CLOCK_TEXT.exec(trimmed);
  if (clock) return { kind: 'ok', value: clock[1] === '24' ? DAY_MINUTES : Number(clock[3]) * 60 + Number(clock[4]) };
  if (!/^-?\d+$/.test(trimmed)) return { kind: 'invalid' };
  return { kind: 'ok', value: parseInt(trimmed, 10) };
}
