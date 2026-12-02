import { describe, expect, it } from 'vitest';
import { canBook } from '@/lib/availability';
import { NOW_MINUTES, rooms } from '@/lib/fixtures';

// Issue #2: regression tests for the duration boundary (0, 120 and 121 minutes).
const room = rooms.find((r) => r.id === 'A-101')!; // one booking 10:00-11:00 (600-660)
const START = 720; // 12:00, free

describe('duration boundary (Issue #2)', () => {
  it('0 minutes is rejected', () => {
    expect(canBook(START, START, NOW_MINUTES, room.bookings, false).status).toBe('unavailable');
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
