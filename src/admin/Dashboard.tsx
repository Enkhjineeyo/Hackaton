import { useNavigate } from 'react-router-dom';
import { CalendarDays, CheckCircle2, ClipboardList, Clock, DoorOpen, Inbox, Megaphone, Sparkles } from 'lucide-react';
import { useAdminList } from '@/data/hooks';
import { computeRoomStates, sessionsForDate } from '@/lib/schedule';
import { formatDateTime, localParts } from '@/lib/time';
import { useLang } from '@/i18n';
import { Card, Spinner } from '@/components/ui';
import { AdminTitle, useL } from './AdminLayout';
import { ReqStatus } from './RequestsAdmin';

export default function Dashboard() {
  const L = useL();
  const { lang } = useLang();
  const navigate = useNavigate();
  const requests = useAdminList('student_requests');
  const forms = useAdminList('forms');
  const anns = useAdminList('announcements');
  const opps = useAdminList('opportunities');
  const schedules = useAdminList('class_schedules');
  const exceptions = useAdminList('schedule_exceptions');
  const rooms = useAdminList('classrooms');
  if (requests.isLoading || schedules.isLoading) return <Spinner />;

  const now = new Date();
  const r = requests.data ?? [];
  const lp = localParts(now);
  const input = { classrooms: rooms.data ?? [], schedules: schedules.data ?? [], exceptions: exceptions.data ?? [] };
  const todays = sessionsForDate(lp.date, lp.weekday, input);
  const states = computeRoomStates(now, input);
  const free = states.filter((s) => s.status === 'available').length;

  const stats = [
    { icon: Inbox, mn: 'Нийт хүсэлт', en: 'Total requests', v: r.length, to: '/admin/requests' },
    { icon: Clock, mn: 'Хүлээгдэж буй', en: 'Pending', v: r.filter((x) => x.status === 'new' || x.status === 'under_review').length, to: '/admin/requests' },
    { icon: CheckCircle2, mn: 'Шийдвэрлэсэн', en: 'Completed', v: r.filter((x) => x.status === 'completed' || x.status === 'approved').length, to: '/admin/requests' },
    { icon: ClipboardList, mn: 'Идэвхтэй форм', en: 'Active forms', v: (forms.data ?? []).filter((f) => f.status === 'active').length, to: '/admin/forms' },
    { icon: Megaphone, mn: 'Идэвхтэй зарлал', en: 'Active announcements', v: (anns.data ?? []).filter((a) => a.status === 'published' && (!a.expires_at || new Date(a.expires_at) > now)).length, to: '/admin/announcements' },
    { icon: Sparkles, mn: 'Удахгүй болох', en: 'Upcoming deadlines', v: (opps.data ?? []).filter((o) => o.status === 'published' && o.deadline && new Date(o.deadline) > now).length, to: '/admin/opportunities' },
    { icon: CalendarDays, mn: 'Өнөөдрийн хичээл', en: "Today's classes", v: todays.length, to: '/admin/timetable' },
    { icon: DoorOpen, mn: 'Одоо чөлөөтэй анги', en: 'Rooms free now', v: `${free}/${states.length}`, to: '/admin/classrooms' },
  ];
  return (
    <div>
      <AdminTitle title={L('Хянах самбар', 'Dashboard')} />
      <div className="grid grid-cols-4 gap-4">
        {stats.map((s) => (
          <button key={s.en} onClick={() => navigate(s.to)} className="rounded-2xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-200 hover:ring-accent">
            <s.icon className="size-6 text-accent" />
            <div className="mt-3 text-3xl font-bold text-navy-900">{s.v}</div>
            <div className="text-sm text-slate-500">{L(s.mn, s.en)}</div>
          </button>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="mb-3 font-bold">{L('Сүүлийн хүсэлтүүд', 'Recent submissions')}</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {r.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8).map((x) => (
              <li key={x.id} className="flex cursor-pointer items-center justify-between py-2 hover:bg-slate-50" onClick={() => navigate(`/admin/requests/${x.id}`)}>
                <span><b className="font-mono">{x.public_id}</b> · {x.student_name ?? '—'}</span>
                <span className="flex items-center gap-2"><ReqStatus s={x.status} /> <span className="text-xs text-slate-500">{formatDateTime(x.created_at, lang)}</span></span>
              </li>
            ))}
            {r.length === 0 && <li className="py-4 text-slate-500">{L('Одоогоор хүсэлт алга', 'No requests yet')}</li>}
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 font-bold">{L('Анги танхимын төлөв (хуваариар)', 'Classroom overview (timetable-based)')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {states.sort((a, b) => a.classroom.code.localeCompare(b.classroom.code)).map((s) => (
              <div key={s.classroom.id} className="rounded-lg bg-slate-50 p-3">
                <div className="text-lg font-bold">{s.classroom.code}</div>
                <div className="text-xs text-slate-600">{s.status}{s.current ? ` · ${s.current.start}–${s.current.end}` : ''}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
