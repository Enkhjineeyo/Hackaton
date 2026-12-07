import { describe, expect, it } from 'vitest';
import { computeRoomStates, findConflict } from './schedule';
import type { ClassSchedule, Classroom, ScheduleException } from './types';

const ts = '2026-01-01T00:00:00Z';
const room = (id: string, extra: Partial<Classroom> = {}): Classroom => ({
  id, code: id, name_mn: null, name_en: null, floor: 3, capacity: 30, unavailable: false, unavailable_reason: null, created_at: ts, updated_at: ts, ...extra,
});
const sched = (id: string, roomId: string, day: number, start: string, end: string): ClassSchedule => ({
  id, course_id: 'c1', instructor_id: 'i1', classroom_id: roomId, day_of_week: day, start_time: start, end_time: end,
  valid_from: '2026-09-01', valid_to: '2027-01-31', created_at: ts, updated_at: ts,
});
// 2026-12-07 is a Monday. 10:00 Ulaanbaatar = 02:00 UTC.
const at = (hhmm: string) => new Date(`2026-12-07T${hhmm}:00+08:00`);

describe('computeRoomStates', () => {
  const classrooms = [room('301'), room('302'), room('303'), room('304', { unavailable: true, unavailable_reason: 'Засвар' })];
  const schedules = [sched('s1', '301', 1, '09:40', '11:10'), sched('s2', '302', 1, '10:10', '11:40'), sched('s3', '303', 2, '10:00', '11:00')];
  const input = { classrooms, schedules, exceptions: [] as ScheduleException[] };

  it('derives statuses from the Ulaanbaatar time', () => {
    const states = computeRoomStates(at('10:00'), input);
    expect(states.map((s) => s.status)).toEqual(['in_progress', 'starting_soon', 'available', 'unavailable']);
    expect(states[0].minutesLeft).toBe(70);
    expect(states[1].minutesLeft).toBe(10);
  });

  it('is independent of device timezone (uses absolute instant)', () => {
    const states = computeRoomStates(new Date('2026-12-07T02:00:00Z'), input);
    expect(states[0].status).toBe('in_progress');
  });

  it('returns unknown when the timetable is outdated', () => {
    const states = computeRoomStates(new Date('2027-03-01T02:00:00Z'), input);
    expect(states[0].status).toBe('unknown');
  });

  it('honours cancellations and one-time classes', () => {
    const exceptions: ScheduleException[] = [
      { id: 'e1', date: '2026-12-07', kind: 'cancelled', schedule_id: 's1', classroom_id: '301', course_id: null, instructor_id: null, start_time: null, end_time: null, note_mn: null, note_en: null, created_at: ts, updated_at: ts },
      { id: 'e2', date: '2026-12-07', kind: 'one_time_class', schedule_id: null, classroom_id: '303', course_id: 'c2', instructor_id: 'i2', start_time: '09:00', end_time: '12:00', note_mn: null, note_en: null, created_at: ts, updated_at: ts },
    ];
    const states = computeRoomStates(at('10:00'), { ...input, exceptions });
    expect(states[0].status).toBe('available');
    expect(states[2].status).toBe('in_progress');
  });

  it('marks holidays', () => {
    const exceptions: ScheduleException[] = [
      { id: 'h', date: '2026-12-07', kind: 'holiday', schedule_id: null, classroom_id: null, course_id: null, instructor_id: null, start_time: null, end_time: null, note_mn: 'Баяр', note_en: 'Holiday', created_at: ts, updated_at: ts },
    ];
    expect(computeRoomStates(at('10:00'), { ...input, exceptions })[0].status).toBe('holiday');
  });
});

describe('findConflict', () => {
  it('detects overlapping bookings in the same room', () => {
    const all = [sched('s1', '301', 1, '09:40', '11:10')];
    expect(findConflict(sched('new', '301', 1, '11:00', '12:00'), all)?.id).toBe('s1');
    expect(findConflict(sched('new', '301', 1, '11:10', '12:00'), all)).toBeNull();
    expect(findConflict(sched('new', '302', 1, '10:00', '11:00'), all)).toBeNull();
  });
});
