import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, MapPin } from 'lucide-react';
import { useLang } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { Bi, Card, Empty, ErrorState, Spinner } from '@/components/ui';
import { Chips, PageTitle } from './KioskLayout';
import { Avatar } from './TeachersPage';

export default function DepartmentPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const q = usePublic('department_content');
  const staff = usePublic('instructors_public');
  const sections = [...new Set((q.data ?? []).filter((c) => !['contact', 'location'].includes(c.section)).map((c) => c.section))];
  const [tab, setTab] = useState<string>('all');
  const items = (q.data ?? []).filter((c) => !['contact', 'location'].includes(c.section)).filter((c) => tab === 'all' || c.section === tab);

  return (
    <div className="fade-in">
      <PageTitle icon={<Building2 className="size-9" />} title={t('nav.department')} />
      <div className="mb-5">
        <Chips value={tab} onChange={setTab} options={[{ value: 'all', label: t('common.all') }, ...sections.map((s) => ({ value: s, label: t(`dept.${s}`) })), { value: 'staff', label: t('dept.staff') }]} />
      </div>
      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : q.isLoading ? <Spinner /> : tab === 'staff' ? (
        (['head', 'academic', 'administrative'] as const).map((type) => {
          const list = (staff.data ?? []).filter((s) => s.staff_type === type);
          if (!list.length) return null;
          return (
            <div key={type} className="mb-6">
              <h2 className="mb-3 text-2xl font-semibold text-white">{t(`staff.${type}`)}</h2>
              <div className="grid grid-cols-3 gap-4">
                {list.map((s) => (
                  <button key={s.id} onClick={() => navigate(`/teachers/${s.id}`)} className="press flex items-center gap-4 rounded-[28px] bg-white p-4 text-left ring-1 ring-slate-200">
                    <Avatar ins={s} size="size-16" />
                    <div>
                      <Bi row={s} field="full_name" className="block text-lg font-semibold" />
                      <Bi row={s} field="title" className="block text-slate-500" />
                      {s.office && <div className="text-sm text-slate-500">{s.office}</div>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })
      ) : items.length === 0 ? <Empty text={t('common.noResults')} /> : (
        <div className="grid grid-cols-2 gap-4">
          {items.map((c) => (
            <Card key={c.id} className="p-8">
              <div className="text-sm font-semibold uppercase tracking-wide text-accent-dark">{t(`dept.${c.section}`)}</div>
              <Bi row={c} field="title" as="h2" className="mt-1 text-2xl font-semibold text-slate-900" />
              {c.image_url && <img src={c.image_url} alt="" className="mt-4 max-h-64 w-full rounded-xl object-cover" />}
              <Bi row={c} field="body" as="p" className="mt-3 text-lg leading-relaxed text-slate-700" />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ContactPage() {
  const { t } = useLang();
  const q = usePublic('department_content');
  const items = (q.data ?? []).filter((c) => c.section === 'contact' || c.section === 'location');
  return (
    <div className="fade-in">
      <PageTitle icon={<MapPin className="size-9" />} title={t('nav.contact')} />
      {q.isLoading ? <Spinner /> : (
        <div className="grid grid-cols-2 gap-6">
          {items.map((c) => (
            <Card key={c.id} className="p-8">
              <Bi row={c} field="title" as="h2" className="text-2xl font-semibold text-slate-900" />
              <Bi row={c} field="body" as="p" className="mt-3 text-xl leading-relaxed text-slate-700" />
              {c.image_url && <img src={c.image_url} alt="" className="mt-4 w-full rounded-xl" />}
            </Card>
          ))}
          <Card className="col-span-2 grid h-72 place-items-center bg-slate-50 p-8 text-center text-lg text-slate-500">
            {/* Floor map placeholder: replace with the real ISMD floor plan image from admin > Department */}
            <div>
              <MapPin className="mx-auto mb-2 size-12 text-accent" />
              3F · 301 · 302 · 303 · 304 · 305 · 306 · 310 ({t('app.demoData')})
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
