import type { ClassSchedule, Classroom, ScheduleException } from './types';
import { localParts, toMinutes } from './time';

export type RoomStatus = 'in_progress' | 'starting_soon' | 'available' | 'unavailable' | 'holiday' | 'unknown';

export interface Session {
  scheduleId: string | null;
  classroomId: string;
  courseId: string | null;
  instructorId: string | null;
  start: string;
  end: string;
  oneTime: boolean;
}

export interface RoomState {
  classroom: Classroom;
  status: RoomStatus;
  current: Session | null;
  next: Session | null;
  /** minutes until current session ends, or until next starts when starting_soon */
  minutesLeft: number | null;
  note: string | null;
}

export interface ScheduleInput {
  classrooms: Classroom[];
  schedules: ClassSchedule[];
  exceptions: ScheduleException[];
  startingSoonMinutes?: number;
}

/** All sessions on a given local date (recurring minus cancellations plus one-time classes). */
export function sessionsForDate(date: string, weekday: number, input: ScheduleInput): Session[] {
  const todays = input.exceptions.filter((e) => e.date === date);
  const cancelled = new Set(todays.filter((e) => e.kind === 'cancelled' && e.schedule_id).map((e) => e.schedule_id));
  const sessions: Session[] = input.schedules
    .filter((s) => s.day_of_week === weekday && s.valid_from <= date && s.valid_to >= date && !cancelled.has(s.id))
    .map((s) => ({
      scheduleId: s.id,
      classroomId: s.classroom_id,
      courseId: s.course_id,
      instructorId: s.instructor_id,
      start: s.start_time.slice(0, 5),
      end: s.end_time.slice(0, 5),
      oneTime: false,
    }));
  for (const e of todays) {
    if (e.kind === 'one_time_class' && e.classroom_id && e.start_time && e.end_time) {
      sessions.push({
        scheduleId: null,
        classroomId: e.classroom_id,
        courseId: e.course_id,
        instructorId: e.instructor_id,
        start: e.start_time.slice(0, 5),
        end: e.end_time.slice(0, 5),
        oneTime: true,
      });
    }
  }
  return sessions.sort((a, b) => a.start.localeCompare(b.start));
}

/** Timetable is considered usable when at least one schedule is valid for today's date. */
export function timetableIsCurrent(date: string, schedules: ClassSchedule[]): boolean {
  return schedules.some((s) => s.valid_from <= date && s.valid_to >= date);
}

/**
 * Timetable-based status. This does NOT detect physical occupancy: it only compares the
 * current Asia/Ulaanbaatar time with the stored timetable and exceptions.
 */
export function computeRoomStates(now: Date, input: ScheduleInput): RoomState[] {
  const soon = input.startingSoonMinutes ?? 15;
  const { date, weekday, minutes } = localParts(now);
  const current = timetableIsCurrent(date, input.schedules);
  const todays = input.exceptions.filter((e) => e.date === date);
  const holiday = todays.find((e) => e.kind === 'holiday' && !e.classroom_id);
  const sessions = sessionsForDate(date, weekday, input);

  return input.classrooms.map((classroom): RoomState => {
    const base: RoomState = { classroom, status: 'available', current: null, next: null, minutesLeft: null, note: null };
    if (classroom.unavailable) return { ...base, status: 'unavailable', note: classroom.unavailable_reason };
    const block = todays.find(
      (e) =>
        e.kind === 'room_unavailable' &&
        e.classroom_id === classroom.id &&
        (!e.start_time || !e.end_time || (toMinutes(e.start_time) <= minutes && minutes < toMinutes(e.end_time))),
    );
    if (block) return { ...base, status: 'unavailable', note: block.note_mn };
    if (holiday) return { ...base, status: 'holiday', note: holiday.note_mn };
    if (!current) return { ...base, status: 'unknown' };

    const mine = sessions.filter((s) => s.classroomId === classroom.id);
    const now_ = mine.find((s) => toMinutes(s.start) <= minutes && minutes < toMinutes(s.end)) ?? null;
    const next = mine.find((s) => toMinutes(s.start) > minutes) ?? null;
    if (now_) return { ...base, status: 'in_progress', current: now_, next, minutesLeft: toMinutes(now_.end) - minutes };
    if (next && toMinutes(next.start) - minutes <= soon) {
      return { ...base, status: 'starting_soon', next, minutesLeft: toMinutes(next.start) - minutes };
    }
    return { ...base, next };
  });
}

export interface Conflict {
  a: ClassSchedule;
  b: ClassSchedule;
}

/** Overlapping bookings of the same room on the same weekday with overlapping validity. */
export function findConflict(candidate: ClassSchedule, all: ClassSchedule[]): ClassSchedule | null {
  const cs = toMinutes(candidate.start_time);
  const ce = toMinutes(candidate.end_time);
  return (
    all.find(
      (s) =>
        s.id !== candidate.id &&
        s.classroom_id === candidate.classroom_id &&
        s.day_of_week === candidate.day_of_week &&
        s.valid_from <= candidate.valid_to &&
        candidate.valid_from <= s.valid_to &&
        toMinutes(s.start_time) < ce &&
        cs < toMinutes(s.end_time),
    ) ?? null
  );
}
