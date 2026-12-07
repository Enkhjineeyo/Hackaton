import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, CalendarDays, ChevronRight, GraduationCap, Mail, MapPin, Clock, Search, Send } from 'lucide-react';
import { useLang, pick } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { Badge, Bi, Button, Card, Empty, ErrorState, Input, Spinner } from '@/components/ui';
import type { Instructor } from '@/lib/types';
import { Chips, PageTitle } from './KioskLayout';

export function Avatar({ ins, size = 'size-20' }: { ins: Instructor; size?: string }) {
  const initials = ins.full_name_mn.replace(/\(.*\)/, '').trim().split(/[\s.]+/).filter(Boolean).slice(-1)[0]?.[0] ?? '?';
  return ins.photo_url ? (
    <img src={ins.photo_url} alt="" className={`${size} rounded-2xl object-cover`} />
  ) : (
    <div className={`${size} grid shrink-0 place-items-center rounded-2xl bg-[#ecebff] text-3xl font-semibold text-[#1b2470]`}>{initials}</div>
  );
}

export function norm(s: string | null | undefined) {
  return (s ?? '').toLowerCase().normalize('NFC');
}

export default function TeachersPage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const instructors = usePublic('instructors_public');
  const courses = usePublic('courses');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'instructors' | 'courses'>('instructors');
  const [spec, setSpec] = useState('all');

  const specs = useMemo(() => {
    const set = new Map<string, string>();
    for (const i of instructors.data ?? []) if (i.specialization_mn) set.set(i.specialization_mn, pick(i, 'specialization', lang).text);
    return [...set.entries()];
  }, [instructors.data, lang]);

  const filtered = (instructors.data ?? []).filter((i) => {
    const hay = norm(`${i.full_name_mn} ${i.full_name_en} ${i.specialization_mn} ${i.specialization_en} ${(courses.data ?? []).filter((c) => c.instructor_id === i.id).map((c) => `${c.code} ${c.name_mn} ${c.name_en}`).join(' ')}`);
    return (!q || hay.includes(norm(q))) && (spec === 'all' || i.specialization_mn === spec);
  });
  const filteredCourses = (courses.data ?? []).filter((c) => !q || norm(`${c.code} ${c.name_mn} ${c.name_en}`).includes(norm(q)));

  return (
    <div className="fade-in">
      <PageTitle icon={<GraduationCap className="size-9" />} title={t('nav.teachers')} subtitle={t('hint.teachers')} right={
        <Chips value={tab} onChange={setTab} options={[{ value: 'instructors', label: t('teachers.instructors') }, { value: 'courses', label: t('teachers.courseList') }]} />
      } />
      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 size-7 -translate-y-1/2 text-slate-400" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === 'instructors' ? t('teachers.searchPlaceholder') : t('common.search')} className="h-16 pl-14 text-xl" />
      </div>
      {tab === 'instructors' && (
        <>
          <div className="mb-5">
            <Chips value={spec} onChange={setSpec} options={[{ value: 'all', label: t('common.all') }, ...specs.map(([v, l]) => ({ value: v, label: l }))]} />
          </div>
          {instructors.isError ? <ErrorState onRetry={() => instructors.refetch()} /> : instructors.isLoading ? <Spinner /> : filtered.length === 0 ? <Empty text={t('common.noResults')} /> : (
            <div className="overflow-hidden rounded-[28px] bg-white">
              {filtered.map((i, idx) => (
                <button key={i.id} onClick={() => navigate(`/teachers/${i.id}`)} className={`press flex w-full items-center gap-5 px-6 py-4 text-left ${idx ? 'border-t border-slate-100' : ''}`}>
                  <Avatar ins={i} size="size-16" />
                  <div className="min-w-0 flex-1">
                    <Bi row={i} field="full_name" className="block text-[22px] font-semibold text-slate-900" />
                    <Bi row={i} field="title" className="block text-slate-600" />
                    {i.specialization_mn && <span className="block truncate text-base text-slate-500">{pick(i, 'specialization', lang).text}</span>}
                  </div>
                  <ChevronRight className="size-6 shrink-0 text-slate-400" />
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {tab === 'courses' && (
        courses.isLoading ? <Spinner /> : filteredCourses.length === 0 ? <Empty text={t('common.noResults')} /> : (
          <div className="grid grid-cols-1 gap-4">
            {filteredCourses.map((c) => {
              const ins = instructors.data?.find((i) => i.id === c.instructor_id);
              return (
                <Card key={c.id} className="p-5">
                  <div className="flex items-center gap-3">
                    <Badge tone="navy">{c.code}</Badge>
                    {c.level && <Badge>{c.level}</Badge>}
                    {c.semester && <Badge>{c.semester}</Badge>}
                  </div>
                  <Bi row={c} field="name" as="h3" className="mt-2 text-xl font-semibold text-slate-900" />
                  <Bi row={c} field="description" as="p" className="mt-1 text-slate-600" />
                  {ins && (
                    <button onClick={() => navigate(`/teachers/${ins.id}`)} className="mt-3 flex items-center gap-2 font-semibold text-accent-dark">
                      <GraduationCap className="size-5" /> {pick(ins, 'full_name', lang).text}
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}

export function TeacherDetailPage() {
  const { id } = useParams();
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const instructors = usePublic('instructors_public');
  const courses = usePublic('courses');
  const forms = usePublic('forms');
  const ins = instructors.data?.find((i) => i.id === id);
  if (instructors.isLoading) return <Spinner />;
  if (!ins) return <Empty text={t('common.noResults')} />;
  const taught = (courses.data ?? []).filter((c) => c.instructor_id === ins.id);
  const meetingForm = forms.data?.find((f) => f.kind === 'meeting');

  return (
    <div className="fade-in space-y-5">
      <Card className="rounded-[28px] p-8">
        <div className="flex items-center gap-6">
          <Avatar ins={ins} size="size-32" />
          <div>
            <Bi row={ins} field="full_name" as="h1" className="text-[36px] font-semibold leading-tight text-slate-900" />
            <Bi row={ins} field="title" as="p" className="text-lg text-slate-600" />
            {ins.specialization_mn && <Badge tone="cyan" className="mt-2 text-base">{pick(ins, 'specialization', lang).text}</Badge>}
          </div>
        </div>
        <div className="mt-6 space-y-3 text-lg">
          {ins.office && <div className="flex items-center gap-3"><MapPin className="size-6 text-accent" /> {ins.office}</div>}
          {ins.office_hours && <div className="flex items-center gap-3"><Clock className="size-6 text-accent" /> {ins.office_hours}</div>}
          <div className="flex items-center gap-3">
            <Mail className="size-6 text-accent" /> {ins.email ?? <span className="text-slate-400">{t('teachers.emailHidden')}</span>}
          </div>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3">
          {meetingForm && (
            <Button size="xl" variant="accent" className="w-full" onClick={() => navigate(`/forms/${meetingForm.slug}?instructor=${ins.id}`)}>
              <Send className="size-7" /> {t('teachers.requestMeeting')}
            </Button>
          )}
          <Button size="xl" variant="outline" className="w-full" onClick={() => navigate(`/classrooms?tab=teacher&teacher=${ins.id}`)}>
            <CalendarDays className="size-6" /> {t('teachers.schedule')}
          </Button>
        </div>
      </Card>
      <div className="space-y-5">
        {ins.bio_mn && (
          <Card className="p-6">
            <h2 className="mb-2 text-xl font-semibold text-slate-900">{t('teachers.bio')}</h2>
            <Bi row={ins} field="bio" as="p" className="text-lg leading-relaxed text-slate-700" />
          </Card>
        )}
        {ins.research_mn && (
          <Card className="p-6">
            <h2 className="mb-2 text-xl font-semibold text-slate-900">{t('teachers.research')}</h2>
            <Bi row={ins} field="research" as="p" className="text-lg text-slate-700" />
          </Card>
        )}
        <Card className="p-6">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-semibold text-slate-900"><BookOpen className="size-6 text-accent" /> {t('teachers.courses')}</h2>
          {taught.length === 0 ? <p className="text-slate-500">—</p> : (
            <div className="grid grid-cols-2 gap-3">
              {taught.map((c) => (
                <div key={c.id} className="rounded-xl bg-slate-50 p-4">
                  <Badge tone="navy">{c.code}</Badge>
                  <div className="mt-1 text-lg font-semibold">{pick(c, 'name', lang).text}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
