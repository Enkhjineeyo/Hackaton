import { useState } from 'react';
import { AlertTriangle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/data';
import { useAdminList, useRemove } from '@/data/hooks';
import { findConflict } from '@/lib/schedule';
import type { ClassSchedule, Row } from '@/lib/types';
import { Badge, Button, Card, Empty, Spinner, cn } from '@/components/ui';
import { formatDateTime } from '@/lib/time';
import { useLang } from '@/i18n';
import { AdminTitle, useL } from './AdminLayout';
import { EditPanel, confirmDelete, type FieldDef } from './Crud';

const DAYS_MN = ['', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба', 'Ням'];
const DAYS_EN = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function TimetableAdmin() {
  const L = useL();
  const { lang } = useLang();
  const qc = useQueryClient();
  const schedules = useAdminList('class_schedules');
  const excQ = useAdminList('schedule_exceptions');
  const rooms = useAdminList('classrooms');
  const courses = useAdminList('courses');
  const instructors = useAdminList('instructors');
  const settings = useAdminList('system_settings');
  const removeSchedule = useRemove('class_schedules');
  const removeExc = useRemove('schedule_exceptions');
  const [room, setRoom] = useState('');
  const [editing, setEditing] = useState<Partial<ClassSchedule> | null>(null);
  const [editingExc, setEditingExc] = useState<Partial<Row<'schedule_exceptions'>> | null>(null);
  const [conflict, setConflict] = useState<{ row: Partial<ClassSchedule>; with: ClassSchedule } | null>(null);

  const roomOpts = [...(rooms.data ?? [])].sort((a, b) => a.code.localeCompare(b.code)).map((r) => ({ value: r.id, label: r.code }));
  const courseOpts = (courses.data ?? []).map((c) => ({ value: c.id, label: `${c.code} ${c.name_mn}` }));
  const insOpts = (instructors.data ?? []).map((i) => ({ value: i.id, label: i.full_name_mn }));
  const dayOpts = [1, 2, 3, 4, 5, 6, 7].map((d) => ({ value: String(d), label: lang === 'en' ? DAYS_EN[d] : DAYS_MN[d] }));

  const fields: FieldDef[] = [
    { key: 'course_id', mn: 'Хичээл', en: 'Course', kind: 'ref', required: true, ref: { options: courseOpts }, wide: true },
    { key: 'instructor_id', mn: 'Багш', en: 'Instructor', kind: 'ref', ref: { options: insOpts } },
    { key: 'classroom_id', mn: 'Анги', en: 'Classroom', kind: 'ref', required: true, ref: { options: roomOpts } },
    { key: 'day_of_week', mn: 'Гараг', en: 'Weekday', kind: 'select', required: true, options: dayOpts },
    { key: 'start_time', mn: 'Эхлэх', en: 'Start', kind: 'time', required: true },
    { key: 'end_time', mn: 'Дуусах', en: 'End', kind: 'time', required: true },
    { key: 'valid_from', mn: 'Хүчинтэй (эхлэх)', en: 'Valid from', kind: 'date', required: true },
    { key: 'valid_to', mn: 'Хүчинтэй (дуусах)', en: 'Valid to', kind: 'date', required: true },
  ];
  const excFields: FieldDef[] = [
    { key: 'date', mn: 'Огноо', en: 'Date', kind: 'date', required: true },
    { key: 'kind', mn: 'Төрөл', en: 'Type', kind: 'select', required: true, options: [
      { value: 'cancelled', label: L('Хичээл цуцлагдсан', 'Class cancelled') },
      { value: 'room_unavailable', label: L('Анги ашиглах боломжгүй', 'Room unavailable') },
      { value: 'holiday', label: L('Амралтын өдөр', 'Holiday') },
      { value: 'one_time_class', label: L('Нэг удаагийн хичээл', 'One-time class') },
    ] },
    { key: 'classroom_id', mn: 'Анги', en: 'Classroom', kind: 'ref', ref: { options: roomOpts } },
    { key: 'schedule_id', mn: 'Цуцлах хичээл (цуцлах үед)', en: 'Schedule to cancel', kind: 'ref', ref: { options: (schedules.data ?? []).map((s) => ({ value: s.id, label: `${DAYS_EN[s.day_of_week]} ${s.start_time.slice(0, 5)} · ${roomOpts.find((r) => r.value === s.classroom_id)?.label} · ${courseOpts.find((c) => c.value === s.course_id)?.label}` })) }, wide: true },
    { key: 'course_id', mn: 'Хичээл (нэг удаагийн)', en: 'Course (one-time)', kind: 'ref', ref: { options: courseOpts } },
    { key: 'instructor_id', mn: 'Багш', en: 'Instructor', kind: 'ref', ref: { options: insOpts } },
    { key: 'start_time', mn: 'Эхлэх', en: 'Start', kind: 'time' },
    { key: 'end_time', mn: 'Дуусах', en: 'End', kind: 'time' },
    { key: 'note_mn', mn: 'Тайлбар (МН)', en: 'Note (MN)', kind: 'text' },
    { key: 'note_en', mn: 'Тайлбар (EN)', en: 'Note (EN)', kind: 'text' },
  ];

  const saveSchedule = async (row: Partial<ClassSchedule>, override = false) => {
    const r = { ...row, day_of_week: Number(row.day_of_week) } as ClassSchedule;
    if (r.end_time <= r.start_time) throw new Error(L('Дуусах цаг эхлэхээс хойш байх ёстой', 'End time must be after start time'));
    const clash = findConflict(r, schedules.data ?? []);
    if (clash && !override) {
      setConflict({ row: r, with: clash });
      throw new Error(L('Давхцал илэрлээ — доорх анхааруулгыг харна уу', 'Conflict detected — see the warning'));
    }
    await api.upsert('class_schedules', r);
    await qc.invalidateQueries();
  };

  const list = [...(schedules.data ?? [])]
    .filter((s) => !room || s.classroom_id === room)
    .sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time));
  const name = (opts: { value: string; label: string }[], id: string | null) => opts.find((o) => o.value === id)?.label ?? '—';

  return (
    <div>
      <AdminTitle title={L('Хичээлийн хуваарь', 'Timetable')}>
        <Button variant="outline" onClick={() => setEditingExc({ kind: 'cancelled', date: new Date().toISOString().slice(0, 10) })}><Plus className="size-4" /> {L('Өөрчлөлт / амралт', 'Exception / holiday')}</Button>
        <Button onClick={() => setEditing({ day_of_week: 1, start_time: '08:00', end_time: '09:30', valid_from: `${new Date().getFullYear()}-09-01`, valid_to: `${new Date().getFullYear() + 1}-01-31` })}><Plus className="size-4" /> {L('Хичээл нэмэх', 'Add class')}</Button>
      </AdminTitle>
      <p className="mb-4 text-sm text-slate-500">{L('Сүүлд шинэчилсэн', 'Last updated')}: {formatDateTime(settings.data?.[0]?.schedule_updated_at, lang)} · {L('Цагийг Улаанбаатарын цагаар оруулна.', 'Times are Asia/Ulaanbaatar local time.')}</p>

      {conflict && (
        <Card className="mb-4 flex items-center gap-4 border-l-4 border-amber-500 p-4">
          <AlertTriangle className="size-6 text-amber-500" />
          <div className="flex-1 text-sm">
            <b>{L('Ангийн давхцал', 'Room conflict')}:</b> {name(roomOpts, conflict.with.classroom_id)} · {DAYS_EN[conflict.with.day_of_week]} {conflict.with.start_time.slice(0, 5)}–{conflict.with.end_time.slice(0, 5)} · {name(courseOpts, conflict.with.course_id)}
          </div>
          <Button size="sm" variant="danger" onClick={async () => { await saveSchedule(conflict.row, true); setConflict(null); setEditing(null); }}>
            {L('Давхцлыг зөвшөөрч хадгалах', 'Override & save')}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConflict(null)}>{L('Болих', 'Cancel')}</Button>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" variant={room ? 'outline' : 'primary'} onClick={() => setRoom('')}>{L('Бүгд', 'All')}</Button>
        {roomOpts.map((r) => <Button key={r.value} size="sm" variant={room === r.value ? 'primary' : 'outline'} onClick={() => setRoom(r.value)}>{r.label}</Button>)}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <Card className="col-span-2 overflow-hidden">
          {schedules.isLoading ? <Spinner /> : list.length === 0 ? <Empty text="—" /> : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <tr><th className="px-4 py-3">{L('Гараг', 'Day')}</th><th>{L('Цаг', 'Time')}</th><th>{L('Анги', 'Room')}</th><th>{L('Хичээл', 'Course')}</th><th>{L('Багш', 'Instructor')}</th><th /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((s) => {
                  const clash = findConflict(s, schedules.data ?? []);
                  return (
                    <tr key={s.id} className={cn('hover:bg-slate-50', clash && 'bg-amber-50')}>
                      <td className="px-4 py-2">{dayOpts[s.day_of_week - 1].label}</td>
                      <td className="tabular-nums">{s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}</td>
                      <td><Badge tone="navy" className="text-xs">{name(roomOpts, s.classroom_id)}</Badge></td>
                      <td>{name(courseOpts, s.course_id)} {clash && <AlertTriangle className="inline size-4 text-amber-500" />}</td>
                      <td className="text-slate-600">{name(insOpts, s.instructor_id)}</td>
                      <td className="pr-2 text-right">
                        <Button size="sm" variant="ghost" onClick={() => setEditing({ ...s, start_time: s.start_time.slice(0, 5), end_time: s.end_time.slice(0, 5), day_of_week: String(s.day_of_week) as never })}><Pencil className="size-4" /></Button>
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => confirmDelete(L) && removeSchedule.mutate(s.id)}><Trash2 className="size-4" /></Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
        <Card className="h-fit p-4">
          <h2 className="mb-3 font-bold">{L('Өөрчлөлт, амралтын өдрүүд', 'Exceptions & holidays')}</h2>
          <ul className="space-y-2 text-sm">
            {[...(excQ.data ?? [])].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
              <li key={e.id} className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2">
                <div>
                  <b>{e.date}</b> · <Badge className="text-[10px]">{e.kind}</Badge>
                  <div className="text-xs text-slate-600">{e.classroom_id ? name(roomOpts, e.classroom_id) : ''} {e.start_time ? `${e.start_time.slice(0, 5)}–${e.end_time?.slice(0, 5)}` : ''} {e.note_mn}</div>
                </div>
                <div className="flex">
                  <Button size="sm" variant="ghost" onClick={() => setEditingExc(e)}><Pencil className="size-3" /></Button>
                  <Button size="sm" variant="ghost" className="text-red-600" onClick={() => confirmDelete(L) && removeExc.mutate(e.id)}><Trash2 className="size-3" /></Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {editing && (
        <EditPanel<'class_schedules'>
          title={editing.id ? L('Хичээл засах', 'Edit class') : L('Хичээл нэмэх', 'Add class')}
          fields={fields}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(row) => saveSchedule(row)}
        />
      )}
      {editingExc && (
        <EditPanel<'schedule_exceptions'>
          title={L('Хуваарийн өөрчлөлт', 'Schedule exception')}
          fields={excFields}
          initial={editingExc}
          onClose={() => setEditingExc(null)}
          onSave={async (row) => { await api.upsert('schedule_exceptions', row); await qc.invalidateQueries(); }}
        />
      )}
    </div>
  );
}
