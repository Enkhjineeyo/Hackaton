import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DoorOpen, Info } from 'lucide-react';
import { useLang, pick } from '@/i18n';
import { Card, Empty, ErrorState, Spinner, cn } from '@/components/ui';
import { localParts } from '@/lib/time';
import { sessionsForDate, type Session } from '@/lib/schedule';
import { formatDateTime } from '@/lib/time';
import { Chips, PageTitle } from './KioskLayout';
import { RoomCard, StatusBadge, useRoomStates } from './rooms';

type Tab = 'rooms' | 'now' | 'today' | 'weekly' | 'room' | 'teacher';

export default function ClassroomsPage() {
  const { t, lang } = useLang();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'rooms';
  const setTab = (v: Tab) => setParams({ tab: v }, { replace: true });
  const data = useRoomStates();
  const { now, states, courses, instructors, rooms } = data;
  const [roomId, setRoomId] = useState<string>('');
  const [teacherId, setTeacherId] = useState<string>(params.get('teacher') ?? '');

  const local = localParts(now);
  const input = { classrooms: rooms, schedules: data.schedules, exceptions: data.exceptions };
  const today = useMemo(() => sessionsForDate(local.date, local.weekday, input), [local.date, data.schedules, data.exceptions]); // eslint-disable-line react-hooks/exhaustive-deps
  // Weekly view uses the recurring timetable of the current week (dates computed from today)
  const week = useMemo(() => {
    const out: Record<number, Session[]> = {};
    for (let d = 1; d <= 7; d++) {
      const date = new Date(now.getTime() + (d - local.weekday) * 86_400_000);
      const lp = localParts(date);
      out[d] = sessionsForDate(lp.date, d, input);
    }
    return out;
  }, [local.date, data.schedules, data.exceptions]); // eslint-disable-line react-hooks/exhaustive-deps

  const course = (id: string | null) => courses.find((c) => c.id === id);
  const room = (id: string) => rooms.find((r) => r.id === id)?.code ?? '?';
  const teacher = (id: string | null) => {
    const i = instructors.find((x) => x.id === id);
    return i ? pick(i, 'full_name', lang).text : '';
  };

  const SessionRow = ({ s, showDay }: { s: Session; showDay?: number }) => {
    const c = course(s.courseId);
    const active = !showDay && local.minutes >= toMin(s.start) && local.minutes < toMin(s.end);
    return (
      <div className={cn('flex items-center gap-4 rounded-xl p-3 ring-1', active ? 'bg-red-50 ring-red-200' : 'bg-white ring-slate-200')}>
        <div className="w-32 text-lg font-semibold tabular-nums text-slate-900">{s.start}–{s.end}</div>
        <div className="grid h-12 w-16 place-items-center rounded-lg bg-navy-900 text-xl font-semibold text-white">{room(s.classroomId)}</div>
        <div className="flex-1">
          <div className="text-lg font-semibold text-slate-900">{c ? `${c.code} · ${pick(c, 'name', lang).text}` : '—'}</div>
          <div className="text-slate-500">{teacher(s.instructorId)}{s.oneTime && ' · ★'}</div>
        </div>
        {active && <StatusBadge status="in_progress" />}
      </div>
    );
  };

  const tabs: { value: Tab; label: string }[] = [
    { value: 'rooms', label: t('status.rooms') },
    { value: 'now', label: t('status.now') },
    { value: 'today', label: t('status.todaySchedule') },
    { value: 'weekly', label: t('status.weekly') },
    { value: 'room', label: t('status.byRoom') },
    { value: 'teacher', label: t('status.byTeacher') },
  ];

  return (
    <div className="fade-in">
      <PageTitle
        icon={<DoorOpen className="size-9" />}
        title={t('nav.classrooms')}
        subtitle={`${t('status.lastUpdate')}: ${formatDateTime(data.updatedAt, lang)}`}
      />
      <div className="mb-5 flex items-center justify-between gap-4">
        <Chips value={tab} onChange={setTab} options={tabs} />
      </div>
      <div className="mb-5 flex items-center gap-2 rounded-xl bg-cyan-50 p-3 text-cyan-900 ring-1 ring-cyan-200">
        <Info className="size-5 shrink-0" /> {t('status.disclaimer')}
      </div>

      {data.isError ? <ErrorState onRetry={data.refetch} /> : data.isLoading || !states ? <Spinner /> : (
        <>
          {tab === 'rooms' && (
            <div className="grid grid-cols-2 gap-4">
              {states.map((s) => <RoomCard key={s.classroom.id} state={s} />)}
            </div>
          )}
          {tab === 'now' && (
            <div className="space-y-3">
              {today.filter((s) => local.minutes >= toMin(s.start) && local.minutes < toMin(s.end)).map((s, i) => <SessionRow key={i} s={s} />)}
              {!today.some((s) => local.minutes >= toMin(s.start) && local.minutes < toMin(s.end)) && <Empty text={t('status.noMore')} />}
            </div>
          )}
          {tab === 'today' && (
            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-white">{t(`days.${local.weekday}`)}</h2>
              {today.length ? today.map((s, i) => <SessionRow key={i} s={s} />) : <Empty text={t('common.noResults')} />}
            </div>
          )}
          {tab === 'weekly' && (
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6].map((d) => (
                <Card key={d} className={cn('p-3', d === local.weekday && 'ring-2 ring-accent')}>
                  <h3 className="mb-2 text-center text-lg font-semibold text-slate-900">{t(`days.${d}`)}</h3>
                  <div className="space-y-2">
                    {week[d].map((s, i) => {
                      const c = course(s.courseId);
                      return (
                        <div key={i} className="rounded-lg bg-slate-50 p-2 text-sm">
                          <div className="font-semibold tabular-nums">{s.start}–{s.end} · <span className="text-accent-dark">{room(s.classroomId)}</span></div>
                          <div className="font-semibold text-slate-900">{c?.code}</div>
                          <div className="text-slate-500">{c ? pick(c, 'name', lang).text : ''}</div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              ))}
            </div>
          )}
          {tab === 'room' && (
            <div>
              <Chips value={roomId || rooms[0]?.id} onChange={setRoomId} options={[...rooms].sort((a, b) => a.code.localeCompare(b.code)).map((r) => ({ value: r.id, label: r.code }))} />
              <WeekList week={week} filter={(s) => s.classroomId === (roomId || rooms[0]?.id)} Row={SessionRow} />
            </div>
          )}
          {tab === 'teacher' && (
            <div>
              <Chips
                value={teacherId || instructors[0]?.id}
                onChange={setTeacherId}
                options={instructors.filter((i) => i.staff_type !== 'administrative').map((i) => ({ value: i.id, label: pick(i, 'full_name', lang).text }))}
              />
              <WeekList week={week} filter={(s) => s.instructorId === (teacherId || instructors[0]?.id)} Row={SessionRow} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function toMin(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function WeekList({ week, filter, Row }: { week: Record<number, Session[]>; filter: (s: Session) => boolean; Row: (p: { s: Session; showDay?: number }) => React.ReactElement }) {
  const { t } = useLang();
  const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => week[d].some(filter));
  if (!days.length) return <Empty text={t('common.noResults')} />;
  return (
    <div className="mt-5 space-y-5">
      {days.map((d) => (
        <div key={d}>
          <h3 className="mb-2 text-xl font-semibold text-white">{t(`days.${d}`)}</h3>
          <div className="space-y-2">{week[d].filter(filter).map((s, i) => <Row key={i} s={s} showDay={d} />)}</div>
        </div>
      ))}
    </div>
  );
}
