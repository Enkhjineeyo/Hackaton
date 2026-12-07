import { useMemo } from 'react';
import { usePublic } from '@/data/hooks';
import { computeRoomStates, type RoomState, type RoomStatus } from '@/lib/schedule';
import { useLang, pick } from '@/i18n';
import { Badge, cn } from '@/components/ui';
import { useNow } from './KioskLayout';

export function useRoomStates() {
  const now = useNow(30_000);
  const rooms = usePublic('classrooms');
  const schedules = usePublic('class_schedules');
  const exceptions = usePublic('schedule_exceptions');
  const courses = usePublic('courses');
  const instructors = usePublic('instructors_public');
  const settings = usePublic('system_settings');
  const states = useMemo(
    () =>
      rooms.data && schedules.data && exceptions.data
        ? computeRoomStates(now, {
            classrooms: [...rooms.data].sort((a, b) => a.code.localeCompare(b.code)),
            schedules: schedules.data,
            exceptions: exceptions.data,
            startingSoonMinutes: settings.data?.[0]?.starting_soon_minutes,
          })
        : null,
    [now, rooms.data, schedules.data, exceptions.data, settings.data],
  );
  const queries = [rooms, schedules, exceptions, courses, instructors];
  return {
    now,
    states,
    courses: courses.data ?? [],
    instructors: instructors.data ?? [],
    schedules: schedules.data ?? [],
    exceptions: exceptions.data ?? [],
    rooms: rooms.data ?? [],
    updatedAt: settings.data?.[0]?.schedule_updated_at ?? null,
    isLoading: queries.some((q) => q.isLoading),
    isError: queries.some((q) => q.isError),
    refetch: () => queries.forEach((q) => q.refetch()),
  };
}

export const STATUS_STYLE: Record<RoomStatus, { bar: string; tone: 'red' | 'green' | 'amber' | 'slate' | 'violet' }> = {
  in_progress: { bar: 'bg-red-500', tone: 'red' },
  starting_soon: { bar: 'bg-amber-400', tone: 'amber' },
  available: { bar: 'bg-emerald-500', tone: 'green' },
  unavailable: { bar: 'bg-slate-400', tone: 'slate' },
  holiday: { bar: 'bg-violet-500', tone: 'violet' },
  unknown: { bar: 'bg-slate-300', tone: 'slate' },
};

export function StatusBadge({ status, className }: { status: RoomStatus; className?: string }) {
  const { t } = useLang();
  return (
    <Badge tone={STATUS_STYLE[status].tone} className={cn('text-base', className)}>
      <span className={cn('size-2.5 rounded-full', STATUS_STYLE[status].bar, status === 'in_progress' && 'animate-pulse')} />
      {t(`status.${status}`)}
    </Badge>
  );
}

export function RoomCard({ state, compact }: { state: RoomState; compact?: boolean }) {
  const { t, lang } = useLang();
  const courses = usePublic('courses').data ?? [];
  const instructors = usePublic('instructors_public').data ?? [];
  const courseName = (id: string | null) => {
    const c = courses.find((x) => x.id === id);
    return c ? `${c.code} · ${pick(c, 'name', lang).text}` : '—';
  };
  const insName = (id: string | null) => {
    const i = instructors.find((x) => x.id === id);
    return i ? pick(i, 'full_name', lang).text : '';
  };
  const s = state;
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-white p-5 shadow-lg shadow-black/10">
      <div className={cn('absolute inset-y-0 left-0 w-2', STATUS_STYLE[s.status].bar)} />
      <div className="flex items-start justify-between gap-2 pl-2">
        <div>
          <div className={cn('font-semibold tracking-tight text-slate-900', compact ? 'text-3xl' : 'text-4xl')}>{s.classroom.code}</div>
          {!compact && <div className="text-sm text-slate-500">{pick(s.classroom, 'name', lang).text}</div>}
        </div>
        <StatusBadge status={s.status} />
      </div>
      <div className="mt-3 space-y-1 pl-2 text-base">
        {s.current && (
          <>
            <div className="font-semibold text-slate-900">{compact ? courses.find((c) => c.id === s.current!.courseId)?.code : courseName(s.current.courseId)}</div>
            {!compact && <div className="text-slate-600">{insName(s.current.instructorId)}</div>}
            <div className="text-slate-600 tabular-nums">
              {!compact && `${s.current.start}–${s.current.end} · `}<b className="text-red-600">{t('status.remaining', { count: s.minutesLeft ?? 0 })}</b>
            </div>
          </>
        )}
        {s.status === 'starting_soon' && s.next && (
          <div className="text-slate-700">
            <b>{compact ? courses.find((c) => c.id === s.next!.courseId)?.code : courseName(s.next.courseId)}</b> — <span className="text-amber-700">{t('status.startsIn', { count: s.minutesLeft ?? 0 })}</span>
          </div>
        )}
        {s.note && <div className="text-slate-500">{s.note}</div>}
        {!compact && s.status !== 'starting_soon' && (
          <div className="pt-1 text-sm text-slate-500">
            {t('status.next')}: {s.next ? `${s.next.start} · ${courseName(s.next.courseId)}` : t('status.noMore')}
          </div>
        )}
      </div>
    </div>
  );
}
