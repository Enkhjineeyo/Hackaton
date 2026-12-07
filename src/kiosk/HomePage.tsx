import { useNavigate } from 'react-router-dom';
import { Building2, ChevronRight, ClipboardList, DoorOpen, GraduationCap, MapPin, Megaphone, Search, Send, Sparkles, AlertCircle } from 'lucide-react';
import { useLang } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { Bi, Card, Spinner } from '@/components/ui';
import { daysUntil } from '@/lib/time';
import { RoomCard, useRoomStates } from './rooms';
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

export default function HomePage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const now = useNow();
  const announcements = usePublic('announcements');
  const opportunities = usePublic('opportunities');
  const forms = usePublic('forms');
  const { states, isLoading } = useRoomStates();

  const important = (announcements.data ?? [])
    .slice()
    .sort((a, b) => Number(b.important) - Number(a.important) || b.publish_at.localeCompare(a.publish_at))
    .slice(0, 3);
  const upcoming = (opportunities.data ?? [])
    .filter((o) => o.deadline && daysUntil(o.deadline, now) >= 0)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
    .slice(0, 3);
  const activeForms = (forms.data ?? []).filter((f) => f.kind === 'custom' && f.show_on_home);

  return (
    <div className="fade-in grid grid-cols-3 gap-6">
      <section className="col-span-2 flex flex-col gap-6">
        <button
          onClick={() => navigate('/search')}
          className="press flex h-20 items-center gap-4 rounded-2xl bg-white px-6 text-left text-2xl text-slate-400 shadow-sm ring-2 ring-slate-200"
        >
          <Search className="size-8 text-accent" /> {t('home.searchPlaceholder')}
        </button>

        <div className="grid grid-cols-4 gap-4">
          {SERVICES.map(({ key, to, icon: Icon }) => (
            <button
              key={key}
              onClick={() => navigate(to)}
              className="press group flex h-52 flex-col justify-between rounded-3xl bg-navy-900 p-6 text-left text-white shadow-lg active:bg-navy-800"
            >
              <Icon className="size-14 text-accent" strokeWidth={1.6} />
              <div>
                <div className="text-2xl font-bold leading-tight">{t(`nav.${key}`)}</div>
                <div className="mt-1 text-base text-cyan-100/70">{t(`navDesc.${key}`)}</div>
              </div>
            </button>
          ))}
        </div>

        {activeForms.length > 0 && (
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-navy-900">
              <ClipboardList className="size-6 text-accent" /> {t('home.activeForms')}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {activeForms.map((f) => (
                <button key={f.id} onClick={() => navigate(`/forms/${f.slug}`)} className="press flex items-center justify-between rounded-xl bg-cyan-50 p-4 text-left ring-1 ring-cyan-200">
                  <Bi row={f} field="title" className="text-lg font-semibold text-navy-900" />
                  <ChevronRight className="size-6 text-accent" />
                </button>
              ))}
            </div>
          </Card>
        )}
      </section>

      <aside className="flex flex-col gap-6">
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-navy-900">
            <AlertCircle className="size-6 text-accent" /> {t('home.important')}
          </h2>
          {announcements.isLoading ? <Spinner /> : (
            <ul className="divide-y divide-slate-100">
              {important.map((a) => (
                <li key={a.id}>
                  <button onClick={() => navigate(`/announcements/${a.id}`)} className="press w-full py-3 text-left">
                    <Bi row={a} field="title" className="text-lg font-semibold text-navy-900" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-navy-900">
            <Sparkles className="size-6 text-accent" /> {t('home.upcoming')}
          </h2>
          <ul className="space-y-2">
            {upcoming.map((o) => (
              <li key={o.id}>
                <button onClick={() => navigate(`/opportunities/${o.id}`)} className="press flex w-full items-center justify-between gap-3 rounded-xl bg-slate-50 p-3 text-left">
                  <Bi row={o} field="title" className="font-semibold text-navy-900" />
                  <span className="shrink-0 rounded-lg bg-amber-100 px-2 py-1 text-sm font-bold text-amber-800">
                    {t('common.daysLeft', { count: daysUntil(o.deadline!, now) })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <button onClick={() => navigate('/classrooms')} className="mb-3 flex w-full items-center justify-between text-xl font-bold text-navy-900">
            <span className="flex items-center gap-2"><DoorOpen className="size-6 text-accent" /> {t('home.roomPreview')}</span>
            <ChevronRight className="size-6 text-slate-400" />
          </button>
          {isLoading || !states ? <Spinner /> : (
            <div className="grid grid-cols-2 gap-3">
              {states.slice(0, 4).map((s) => <RoomCard key={s.classroom.id} state={s} compact />)}
            </div>
          )}
        </Card>
      </aside>
    </div>
  );
}
