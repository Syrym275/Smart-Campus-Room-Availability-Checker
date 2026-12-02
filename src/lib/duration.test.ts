import { describe, expect, it } from 'vitest';
import { canBook } from '@/lib/availability';
import { NOW_MINUTES, rooms } from '@/lib/fixtures';

// Issue #2: regression tests for the duration boundary (0, 120 and 121 minutes).
const room = rooms.find((r) => r.id === 'A-101')!; // one booking 10:00-11:00 (600-660)
const START = 720; // 12:00, free

describe('duration boundary (Issue #2)', () => {
  it('0 minutes is rejected', () => {
    const r = canBook(START, START, NOW_MINUTES, room.bookings, false);
    expect(r.status).toBe('unavailable');
    // the end-after-start check runs before the duration check
    expect(r.status === 'unavailable' && r.code).toBe('INVALID_ORDER');
  });

  it('120 minutes is the longest allowed duration', () => {
    expect(canBook(START, START + 120, NOW_MINUTES, room.bookings, false).status).toBe('available');
  });

  it('121 minutes is rejected as too long', () => {
    const r = canBook(START, START + 121, NOW_MINUTES, room.bookings, false);
    expect(r.status).toBe('unavailable');
    expect(r.status === 'unavailable' && r.code).toBe('TOO_LONG');
  });

  it('existing bookings are identical before and after the checks', () => {
    const before = JSON.stringify(room.bookings);
    [0, 120, 121].forEach((d) => canBook(START, START + d, NOW_MINUTES, room.bookings, false));
    expect(JSON.stringify(room.bookings)).toBe(before);
  });
});

describe('121-minute message (Issue #1)', () => {
  it('states the requested length, the excess and the latest allowed end time', () => {
    const r = canBook(START, START + 121, NOW_MINUTES, room.bookings, false);
    expect(r.status === 'unavailable' && r.reason).toBe(
      'The booking is 121 minutes long, which is 1 minute over the 120-minute maximum. The latest end time for this start is 14:00; other bookings may still apply.',
    );
  });

  it('uses the plural for a larger excess', () => {
    const r = canBook(START, START + 150, NOW_MINUTES, room.bookings, false);
    expect(r.status === 'unavailable' && r.reason).toBe(
      'The booking is 150 minutes long, which is 30 minutes over the 120-minute maximum. The latest end time for this start is 14:00; other bookings may still apply.',
    );
  });

  it('says other bookings may still apply when the suggested end overlaps one', () => {
    // 09:01 + 120 = 11:01, which would overlap the 10:00-11:00 booking
    const r = canBook(541, 662, NOW_MINUTES, room.bookings, false);
    expect(r.status === 'unavailable' && r.code).toBe('TOO_LONG');
    expect(r.status === 'unavailable' && r.reason).toContain('The latest end time for this start is 11:01; other bookings may still apply.');
    const atLimit = canBook(541, 661, NOW_MINUTES, room.bookings, false);
    expect(atLimit.status === 'unavailable' && atLimit.code).toBe('OVERLAP');
  });

  it('does not change the decision or the code', () => {
    const r = canBook(START, START + 121, NOW_MINUTES, room.bookings, false);
    expect(r.status).toBe('unavailable');
    expect(r.status === 'unavailable' && r.code).toBe('TOO_LONG');
  });
});
