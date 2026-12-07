import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ChevronRight, MapPin, X } from 'lucide-react';
import { useLang, pick } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { Bi, Empty, ErrorState, Spinner } from '@/components/ui';
import { Chips, PageTitle } from './KioskLayout';
import { Avatar } from './TeachersPage';

const HIDDEN = ['contact', 'location'];

/** Airport-style information board: one clear row per topic, details open below. */
export default function DepartmentPage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const q = usePublic('department_content');
  const staff = usePublic('instructors_public');
  const media = usePublic('media_files');
  const content = (q.data ?? []).filter((c) => !HIDDEN.includes(c.section));
  const sections = [...new Set(content.map((c) => c.section))];
  const gallery = (media.data ?? []).filter((m) => m.category === 'gallery' && m.url);
  const [tab, setTab] = useState<string>(sections[0] ?? 'about');
  const [open, setOpen] = useState<string | null>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  const active = (sections as string[]).includes(tab) || tab === 'staff' || tab === 'gallery' ? tab : sections[0];
  const items = content.filter((c) => c.section === active);

  return (
    <div className="fade-in">
      <PageTitle icon={<Building2 className="size-9" />} title={t('nav.department')} subtitle={t('hint.department')} />
      <div className="mb-6">
        <Chips
          value={active ?? ''}
          onChange={(v) => { setTab(v); setOpen(null); }}
          options={[...sections.map((s) => ({ value: s, label: t(`dept.${s}`) })), { value: 'staff', label: t('dept.staff') }, ...(gallery.length ? [{ value: 'gallery', label: t('dept.gallery') }] : [])]}
        />
      </div>

      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : q.isLoading ? <Spinner /> : active === 'staff' ? (
        <div className="overflow-hidden rounded-[28px] bg-white">
          {(staff.data ?? []).map((s, i) => (
            <button key={s.id} onClick={() => navigate(`/teachers/${s.id}`)} className={`press flex w-full items-center gap-5 px-6 py-4 text-left ${i ? 'border-t border-slate-100' : ''}`}>
              <Avatar ins={s} size="size-14" />
              <div className="min-w-0 flex-1">
                <Bi row={s} field="full_name" className="block text-xl font-semibold text-slate-900" />
                <span className="block truncate text-base text-slate-500">{pick(s, 'specialization', lang).text || t(`staff.${s.staff_type}`)}</span>
              </div>
              <ChevronRight className="size-6 text-slate-400" />
            </button>
          ))}
        </div>
      ) : active === 'gallery' ? (
        <div className="grid grid-cols-2 gap-4">
          {gallery.map((m, i) => (
            <button key={m.id} onClick={() => setPhoto(i)} className="press overflow-hidden rounded-[24px] bg-white/10 text-left">
              <img src={m.url!} alt="" className="h-64 w-full object-cover" loading="lazy" />
              <div className="px-5 py-3 text-lg font-medium">{pick(m, 'title', lang).text}</div>
            </button>
          ))}
        </div>
      ) : items.length === 0 ? <Empty text={t('common.noResults')} /> : (
        <div className="overflow-hidden rounded-[28px] bg-white">
          {items.map((c, i) => {
            const isOpen = open === c.id || items.length === 1;
            return (
              <div key={c.id} className={i ? 'border-t border-slate-100' : ''}>
                <button onClick={() => setOpen(isOpen ? null : c.id)} className="press flex w-full items-center justify-between gap-4 px-7 py-6 text-left">
                  <Bi row={c} field="title" className="text-[24px] font-semibold leading-snug text-slate-900" />
                  <ChevronRight className={`size-7 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                </button>
                {isOpen && (
                  <div className="fade-in px-7 pb-7">
                    {c.image_url && <img src={c.image_url} alt="" className="mb-4 max-h-80 w-full rounded-2xl object-cover" />}
                    <Bi row={c} field="body" as="p" className="text-xl leading-relaxed text-slate-700" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {photo !== null && gallery[photo] && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-[#061226]/90 p-8" onClick={() => setPhoto(null)}>
          <img src={gallery[photo].url!} alt="" className="max-h-[75vh] max-w-full rounded-2xl object-contain" />
          <div className="text-2xl font-semibold">{pick(gallery[photo], 'title', lang).text}</div>
          <button className="press glass flex h-16 items-center gap-3 rounded-full px-8 text-xl font-semibold"><X className="size-6" /> {t('common.close')}</button>
        </div>
      )}
    </div>
  );
}

export function ContactPage() {
  const { t } = useLang();
  const q = usePublic('department_content');
  const items = (q.data ?? []).filter((c) => HIDDEN.includes(c.section));
  return (
    <div className="fade-in">
      <PageTitle icon={<MapPin className="size-9" />} title={t('nav.contact')} />
      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : q.isLoading ? <Spinner /> : items.length === 0 ? <Empty text={t('common.noResults')} /> : (
        <div className="overflow-hidden rounded-[28px] bg-white">
          {items.map((c, i) => (
            <div key={c.id} className={`px-7 py-6 ${i ? 'border-t border-slate-100' : ''}`}>
              <Bi row={c} field="title" as="h2" className="text-[24px] font-semibold text-slate-900" />
              <Bi row={c} field="body" as="p" className="mt-2 text-xl leading-relaxed text-slate-700" />
              {c.image_url && <img src={c.image_url} alt="" className="mt-4 w-full rounded-2xl" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
