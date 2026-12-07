import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useLang, pick } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { Card, Empty, Input } from '@/components/ui';
import { norm } from './TeachersPage';

interface Hit { id: string; title: string; sub?: string; to: string }

export default function SearchPage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const instructors = usePublic('instructors_public').data ?? [];
  const courses = usePublic('courses').data ?? [];
  const rooms = usePublic('classrooms').data ?? [];
  const anns = usePublic('announcements').data ?? [];
  const opps = usePublic('opportunities').data ?? [];
  const forms = usePublic('forms').data ?? [];
  const dept = usePublic('department_content').data ?? [];

  const term = norm(q.trim());
  // Searches both languages regardless of the current UI language
  const match = (...parts: (string | null | undefined)[]) => term.length > 0 && parts.some((p) => norm(p).includes(term));
  const groups: [string, Hit[]][] = term
    ? [
        ['instructors', instructors.filter((i) => match(i.full_name_mn, i.full_name_en, i.specialization_mn, i.specialization_en, i.title_mn)).map((i) => ({ id: i.id, title: pick(i, 'full_name', lang).text, sub: pick(i, 'title', lang).text, to: `/teachers/${i.id}` }))],
        ['courses', courses.filter((c) => match(c.code, c.name_mn, c.name_en)).map((c) => ({ id: c.id, title: `${c.code} · ${pick(c, 'name', lang).text}`, to: c.instructor_id ? `/teachers/${c.instructor_id}` : '/teachers' }))],
        ['classrooms', rooms.filter((r) => match(r.code, r.name_mn, r.name_en)).map((r) => ({ id: r.id, title: r.code, sub: pick(r, 'name', lang).text, to: '/classrooms' }))],
        ['announcements', anns.filter((a) => match(a.title_mn, a.title_en, a.summary_mn, a.summary_en, a.body_mn)).map((a) => ({ id: a.id, title: pick(a, 'title', lang).text, to: `/announcements/${a.id}` }))],
        ['opportunities', opps.filter((o) => match(o.title_mn, o.title_en, o.organization, o.description_mn, o.description_en)).map((o) => ({ id: o.id, title: pick(o, 'title', lang).text, sub: o.organization ?? '', to: `/opportunities/${o.id}` }))],
        ['forms', forms.filter((f) => match(f.title_mn, f.title_en, f.description_mn, f.description_en)).map((f) => ({ id: f.id, title: pick(f, 'title', lang).text, to: `/forms/${f.slug}` }))],
        ['department', dept.filter((d) => match(d.title_mn, d.title_en, d.body_mn, d.body_en)).map((d) => ({ id: d.id, title: pick(d, 'title', lang).text, to: d.section === 'contact' || d.section === 'location' ? '/contact' : '/department' }))],
      ]
    : [];
  const total = groups.reduce((n, [, h]) => n + h.length, 0);

  return (
    <div className="fade-in mx-auto max-w-5xl">
      <div className="relative">
        <Search className="absolute left-5 top-1/2 size-8 -translate-y-1/2 text-accent" />
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.searchPlaceholder')} className="h-20 pl-16 text-2xl" />
      </div>
      <p className="mt-3 text-slate-500">{t('search.hint')}</p>
      {term && total === 0 && <Empty text={t('common.noResults')} />}
      <div className="mt-6 space-y-6">
        {groups.filter(([, h]) => h.length).map(([key, hits]) => (
          <div key={key}>
            <h2 className="mb-2 text-xl font-bold text-navy-900">{t(`search.${key}`)} <span className="text-slate-400">({hits.length})</span></h2>
            <div className="grid grid-cols-2 gap-3">
              {hits.slice(0, 8).map((h) => (
                <Card key={h.id} className="press p-0">
                  <button onClick={() => navigate(h.to)} className="w-full p-4 text-left">
                    <div className="text-lg font-semibold text-navy-900">{h.title}</div>
                    {h.sub && <div className="text-slate-500">{h.sub}</div>}
                  </button>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
