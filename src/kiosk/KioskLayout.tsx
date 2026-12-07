import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, HelpCircle, Home, Search, Wifi, WifiOff } from 'lucide-react';
import { useLang } from '@/i18n';
import { formatClock } from '@/lib/time';
import { isDevMode } from '@/data';
import { Button, cn } from '@/components/ui';
import { KioskSessionProvider, useKioskSession } from './session';
import { OnScreenKeyboard } from './OnScreenKeyboard';

export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function Logo({ small }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={cn('grid place-items-center rounded-xl bg-accent font-black text-navy-950', small ? 'size-10 text-lg' : 'size-14 text-2xl')}>IS</div>
      <div className="leading-tight">
        <div className={cn('font-black tracking-wide text-white', small ? 'text-lg' : 'text-2xl')}>
          ISMD <span className="text-accent">CONNECT</span>
        </div>
        {!small && <LogoSub />}
      </div>
    </div>
  );
}
function LogoSub() {
  const { t } = useLang();
  return <div className="text-sm text-cyan-100/80">{t('app.dept')} · {t('app.uni')}</div>;
}

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex rounded-2xl bg-navy-800 p-1">
      {(['mn', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={cn('press h-12 min-w-28 rounded-xl px-4 text-lg font-bold', lang === l ? 'bg-white text-navy-900' : 'text-white')}
        >
          {l === 'mn' ? 'Монгол' : 'English'}
        </button>
      ))}
    </div>
  );
}

function Shell() {
  const { t, lang } = useLang();
  const now = useNow();
  const online = useOnline();
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionKey, resetSession } = useKioskSession();
  const [help, setHelp] = useState(false);
  const clock = formatClock(now, lang);
  const atHome = location.pathname === '/';

  // Optional full-screen when opened with ?kiosk=1 (production kiosks should use Chrome --kiosk)
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('kiosk')) return;
    const go = () => document.documentElement.requestFullscreen?.().catch(() => {});
    window.addEventListener('pointerdown', go, { once: true });
    return () => window.removeEventListener('pointerdown', go);
  }, [location.search]);

  return (
    <div className="kiosk flex h-full min-h-screen flex-col bg-slate-100">
      {isDevMode && <div className="bg-amber-400 py-1 text-center text-sm font-bold text-amber-950">{t('app.devMode')}</div>}
      <header className="flex items-center justify-between gap-6 bg-navy-900 px-8 py-4">
        <button onClick={resetSession} className="text-left">
          <Logo />
        </button>
        <div className="flex items-center gap-6">
          <div className={cn('flex items-center gap-2 text-sm font-semibold', online ? 'text-emerald-300' : 'text-red-300')}>
            {online ? <Wifi className="size-5" /> : <WifiOff className="size-5" />}
            {online ? t('common.online') : t('common.offline')}
          </div>
          <div className="text-right text-white">
            <div className="text-4xl font-bold tabular-nums">{clock.time}</div>
            <div className="text-sm capitalize text-cyan-100/80">{clock.date}</div>
          </div>
          <LangSwitch />
        </div>
      </header>

      {!online && <div className="bg-red-600 py-2 text-center text-lg font-semibold text-white">{t('common.networkError')}</div>}

      <main key={sessionKey} className="flex-1 overflow-y-auto px-8 py-6 pb-32">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-slate-200 bg-white/95 px-8 py-3 backdrop-blur">
        <div className="flex gap-3">
          <Button size="lg" variant={atHome ? 'outline' : 'primary'} onClick={() => navigate('/')}>
            <Home className="size-6" /> {t('common.home')}
          </Button>
          {!atHome && (
            <Button size="lg" variant="outline" onClick={() => navigate(-1)}>
              <ArrowLeft className="size-6" /> {t('common.back')}
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button size="lg" variant="outline" onClick={() => navigate('/search')}>
            <Search className="size-6" /> {t('common.search')}
          </Button>
          <Button size="lg" variant="outline" onClick={() => setHelp(true)}>
            <HelpCircle className="size-6" /> {t('common.help')}
          </Button>
        </div>
      </nav>

      {help && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60" onClick={() => setHelp(false)}>
          <div className="fade-in max-w-2xl rounded-3xl bg-white p-10" onClick={(e) => e.stopPropagation()}>
            <h2 className="flex items-center gap-3 text-3xl font-bold text-navy-900">
              <HelpCircle className="size-9 text-accent" /> {t('common.help')}
            </h2>
            <p className="mt-4 text-xl leading-relaxed text-slate-700">{t('home.helpText')}</p>
            <Button size="xl" className="mt-8 w-full" onClick={() => setHelp(false)}>{t('common.close')}</Button>
          </div>
        </div>
      )}
      <OnScreenKeyboard />
    </div>
  );
}

export default function KioskLayout() {
  return (
    <KioskSessionProvider>
      <Shell />
    </KioskSessionProvider>
  );
}

export function PageTitle({ icon, title, subtitle, right }: { icon?: React.ReactNode; title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div className="flex items-center gap-4">
        {icon && <div className="grid size-16 place-items-center rounded-2xl bg-navy-900 text-accent">{icon}</div>}
        <div>
          <h1 className="text-4xl font-bold text-navy-900">{title}</h1>
          {subtitle && <p className="mt-1 text-lg text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

/** Big segmented filter used across kiosk pages */
export function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn('press h-12 rounded-full px-5 text-lg font-semibold ring-1', value === o.value ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-navy-900 ring-slate-300')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
