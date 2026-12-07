import { useNavigate } from 'react-router-dom';
import { Building2, ChevronRight, ClipboardList, DoorOpen, GraduationCap, MapPin, Megaphone, Search, Send, Sparkles, UserRound } from 'lucide-react';
import { useLang, pick } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { cn } from '@/components/ui';
import { daysUntil, formatDateTime } from '@/lib/time';
import { STATUS_STYLE, useRoomStates } from './rooms';
import { useNow } from './KioskLayout';

const SERVICES = [
  { key: 'classrooms', to: '/classrooms', icon: DoorOpen },
  { key: 'teachers', to: '/teachers', icon: GraduationCap },
  { key: 'announcements', to: '/announcements', icon: Megaphone },
  { key: 'opportunities', to: '/opportunities', icon: Sparkles },
  { key: 'requests', to: '/requests', icon: Send },
  { key: 'forms', to: '/forms', icon: ClipboardList },
  { key: 'department', to: '/department', icon: Building2 },
  { key: 'contact', to: '/contact', icon: MapPin },
] as const;

function Panel({ title, onOpen, children, className }: { title: string; onOpen?: () => void; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('glass rounded-[28px] p-6', className)}>
      <button onClick={onOpen} disabled={!onOpen} className="mb-4 flex w-full items-center justify-between text-left">
        <h2 className="text-base font-semibold uppercase tracking-[0.12em] text-white/55">{title}</h2>
        {onOpen && <ChevronRight className="size-6 text-white/50" />}
      </button>
      {children}
    </section>
  );
}

/** Portrait (1080×1920) home screen, airport-kiosk style: big service rows, live info below. */
export default function HomePage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const now = useNow();
  const announcements = usePublic('announcements');
  const opportunities = usePublic('opportunities');
  const forms = usePublic('forms');
  const { states } = useRoomStates();

  const news = (announcements.data ?? [])
    .slice()
    .sort((a, b) => Number(b.important) - Number(a.important) || b.publish_at.localeCompare(a.publish_at))
    .slice(0, 2);
  const upcoming = (opportunities.data ?? [])
    .filter((o) => o.deadline && daysUntil(o.deadline, now) >= 0)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
    .slice(0, 3);
  const activeForms = (forms.data ?? []).filter((f) => f.kind === 'custom' && f.show_on_home);
  const free = states?.filter((s) => s.status === 'available').length ?? 0;

  return (
    <div className="fade-in flex flex-col gap-5">
      <button onClick={() => navigate('/search')} className="press glass flex h-[76px] items-center gap-4 rounded-full px-7 text-left text-[22px] text-white/60">
        <Search className="size-7 text-white/80" /> {t('home.searchPlaceholder')}
      </button>

      <button onClick={() => navigate('/me')} className="press flex h-[112px] items-center gap-5 rounded-[28px] bg-white px-6 text-left text-[#0f3f86]">
        <div className="grid size-[68px] shrink-0 place-items-center rounded-[20px] bg-[#e8f0fb]">
          <UserRound className="size-9" strokeWidth={1.8} />
        </div>
        <div className="flex-1 text-[26px] font-semibold leading-tight">{t('me.tile')}</div>
        <ChevronRight className="size-8 text-slate-400" />
      </button>

      <div className="grid grid-cols-2 gap-4">
        {SERVICES.map(({ key, to, icon: Icon }) => (
          <button key={key} onClick={() => navigate(to)} className="press glass-strong flex h-[132px] items-center gap-5 rounded-[28px] px-6 text-left">
            <div className="grid size-[72px] shrink-0 place-items-center rounded-[20px] bg-white">
              <Icon className="size-9 text-[#0f3f86]" strokeWidth={1.8} />
            </div>
            <div className="text-[24px] font-semibold leading-tight">{t(`nav.${key}`)}</div>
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

      <Panel title={t('home.roomPreview')} onOpen={() => navigate('/classrooms')}>
        <div className="flex items-center gap-8">
          <div className="shrink-0">
            <div className="text-[72px] font-light leading-none tabular-nums">{free}<span className="text-3xl text-white/50">/{states?.length ?? 0}</span></div>
            <div className="mt-1 text-lg text-white/60">{t('status.available')}</div>
          </div>
          <div className="grid flex-1 grid-cols-3 gap-2">
            {states?.map((s) => (
              <div key={s.classroom.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white/10 px-4 py-3">
                <span className="text-xl font-semibold tabular-nums">{s.classroom.code}</span>
                <span className={cn('size-3 rounded-full', STATUS_STYLE[s.status].bar)} />
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title={t('home.important')} onOpen={() => navigate('/announcements')}>
        <div className="grid grid-cols-2 gap-4">
          {news.map((a) => (
            <button key={a.id} onClick={() => navigate(`/announcements/${a.id}`)} className="press overflow-hidden rounded-[22px] bg-white/10 text-left">
              {a.cover_url ? <img src={a.cover_url} alt="" className="h-40 w-full object-cover" /> : <div className="h-40 bg-white/5" />}
              <div className="p-4">
                <div className="text-sm text-white/55">{formatDateTime(a.publish_at, lang, false)}</div>
                <div className="mt-1 line-clamp-2 text-lg font-semibold leading-snug">{pick(a, 'title', lang).text}</div>
              </div>
            </button>
          ))}
        </div>
      </Panel>

      {upcoming.length > 0 && (
        <Panel title={t('home.upcoming')} onOpen={() => navigate('/opportunities')}>
          <ul className="divide-y divide-white/10">
            {upcoming.map((o) => (
              <li key={o.id}>
                <button onClick={() => navigate(`/opportunities/${o.id}`)} className="press flex w-full items-center justify-between gap-4 py-3 text-left">
                  <span className="text-xl font-medium leading-snug">{pick(o, 'title', lang).text}</span>
                  <span className="shrink-0 rounded-full bg-white px-4 py-1.5 text-base font-semibold tabular-nums text-[#0f3f86]">
                    {t('common.daysLeft', { count: daysUntil(o.deadline!, now) })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
