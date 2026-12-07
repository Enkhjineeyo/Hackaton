import { useNavigate } from 'react-router-dom';
import { Building2, ChevronRight, ClipboardList, DoorOpen, GraduationCap, MapPin, Megaphone, Search, Send, Sparkles } from 'lucide-react';
import { useLang, pick } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { cn } from '@/components/ui';
import { daysUntil } from '@/lib/time';
import { STATUS_STYLE, useRoomStates } from './rooms';
import { useNow } from './KioskLayout';

const SERVICES = [
  { key: 'department', to: '/department', icon: Building2 },
  { key: 'announcements', to: '/announcements', icon: Megaphone },
  { key: 'teachers', to: '/teachers', icon: GraduationCap },
  { key: 'classrooms', to: '/classrooms', icon: DoorOpen },
  { key: 'opportunities', to: '/opportunities', icon: Sparkles },
  { key: 'forms', to: '/forms', icon: ClipboardList },
  { key: 'requests', to: '/requests', icon: Send },
  { key: 'contact', to: '/contact', icon: MapPin },
] as const;

function Panel({ title, onOpen, children, className }: { title: string; onOpen?: () => void; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('glass rounded-[28px] p-6', className)}>
      <button onClick={onOpen} disabled={!onOpen} className="mb-4 flex w-full items-center justify-between text-left">
        <h2 className="text-lg font-semibold uppercase tracking-wider text-white/60">{title}</h2>
        {onOpen && <ChevronRight className="size-6 text-white/50" />}
      </button>
      {children}
    </section>
  );
}

export default function HomePage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const now = useNow();
  const announcements = usePublic('announcements');
  const opportunities = usePublic('opportunities');
  const forms = usePublic('forms');
  const { states } = useRoomStates();

  const important = (announcements.data ?? [])
    .slice()
    .sort((a, b) => Number(b.important) - Number(a.important) || b.publish_at.localeCompare(a.publish_at))
    .slice(0, 3);
  const upcoming = (opportunities.data ?? [])
    .filter((o) => o.deadline && daysUntil(o.deadline, now) >= 0)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
    .slice(0, 3);
  const activeForms = (forms.data ?? []).filter((f) => f.kind === 'custom' && f.show_on_home);
  const free = states?.filter((s) => s.status === 'available').length ?? 0;

  return (
    <div className="fade-in grid grid-cols-12 gap-6">
      <div className="col-span-8 flex flex-col gap-6">
        <button onClick={() => navigate('/search')} className="press glass flex h-[72px] items-center gap-4 rounded-full px-7 text-left text-xl text-white/60">
          <Search className="size-7 text-white/80" /> {t('home.searchPlaceholder')}
        </button>

        <div className="grid grid-cols-4 gap-5">
          {SERVICES.map(({ key, to, icon: Icon }) => (
            <button key={key} onClick={() => navigate(to)} className="press glass-strong flex aspect-[1.15] flex-col justify-between rounded-[28px] p-6 text-left">
              <div className="grid size-16 place-items-center rounded-2xl bg-white/95">
                <Icon className="size-8 text-[#0f3f86]" strokeWidth={1.8} />
              </div>
              <div className="text-[22px] font-semibold leading-snug">{t(`nav.${key}`)}</div>
            </button>
          ))}
        </div>

        {activeForms.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {activeForms.map((f) => (
              <button key={f.id} onClick={() => navigate(`/forms/${f.slug}`)} className="press flex h-14 items-center gap-3 rounded-full bg-white px-6 text-lg font-semibold text-[#0f3f86]">
                <ClipboardList className="size-5" /> {pick(f, 'title', lang).text} <ChevronRight className="size-5" />
              </button>
            ))}
          </div>
        )}
      </div>

      <aside className="col-span-4 flex flex-col gap-6">
        <Panel title={t('home.roomPreview')} onOpen={() => navigate('/classrooms')}>
          <div className="flex items-end gap-3">
            <span className="text-6xl font-light tabular-nums">{free}</span>
            <span className="pb-2 text-xl text-white/60">/ {states?.length ?? 0} {t('status.available').toLowerCase()}</span>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {states?.map((s) => (
              <div key={s.classroom.id} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
                <span className={cn('size-2.5 rounded-full', STATUS_STYLE[s.status].bar)} />
                <span className="text-lg font-semibold tabular-nums">{s.classroom.code}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={t('home.important')} onOpen={() => navigate('/announcements')}>
          <ul className="space-y-1">
            {important.map((a) => (
              <li key={a.id}>
                <button onClick={() => navigate(`/announcements/${a.id}`)} className="press w-full rounded-xl px-1 py-2 text-left text-lg font-medium leading-snug">
                  {pick(a, 'title', lang).text}
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title={t('home.upcoming')} onOpen={() => navigate('/opportunities')}>
          <ul className="space-y-2">
            {upcoming.map((o) => (
              <li key={o.id}>
                <button onClick={() => navigate(`/opportunities/${o.id}`)} className="press flex w-full items-center justify-between gap-3 rounded-xl px-1 py-1.5 text-left">
                  <span className="text-lg font-medium leading-snug">{pick(o, 'title', lang).text}</span>
                  <span className="shrink-0 rounded-full bg-white px-3 py-1 text-sm font-semibold tabular-nums text-[#0f3f86]">
                    {t('common.daysLeft', { count: daysUntil(o.deadline!, now) })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </aside>
    </div>
  );
}
