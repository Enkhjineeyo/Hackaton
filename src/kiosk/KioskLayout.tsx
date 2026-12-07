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
    <div className="flex items-center gap-4">
      <div className={cn('grid place-items-center rounded-2xl bg-white font-extrabold text-[#0f3f86]', small ? 'size-10 text-base' : 'size-14 text-xl')}>IS</div>
      <div className="leading-none">
        <div className={cn('font-semibold tracking-tight text-white', small ? 'text-lg' : 'text-[28px]')}>ISMD Connect</div>
        {!small && <LogoSub />}
      </div>
    </div>
  );
}
function LogoSub() {
  const { t } = useLang();
  return <div className="mt-1.5 text-[15px] font-medium text-white/60">{t('app.uni')}</div>;
}

function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="glass flex rounded-full p-1">
      {(['mn', 'en'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={cn('press h-12 min-w-28 rounded-full px-5 text-lg font-semibold', lang === l ? 'bg-white text-[#0f3f86]' : 'text-white/80')}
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

  const navBtn = 'press glass flex h-16 items-center gap-3 rounded-full px-7 text-xl font-semibold text-white';
  return (
    <div className="kiosk kiosk-bg flex h-full min-h-screen flex-col">
      {isDevMode && <div className="bg-amber-400/95 py-1 text-center text-sm font-semibold text-amber-950">{t('app.devMode')}</div>}
      <header className="flex items-center justify-between gap-6 px-10 pb-2 pt-7">
        <button onClick={resetSession} className="text-left">
          <Logo />
        </button>
        <div className="flex items-center gap-5">
          {!online && (
            <div className="flex items-center gap-2 rounded-full bg-red-500/90 px-4 py-2 text-base font-semibold">
              <WifiOff className="size-5" /> {t('common.offline')}
            </div>
          )}
          {online && <Wifi className="size-6 text-white/50" aria-label={t('common.online')} />}
          <div className="text-right leading-none">
            <div className="text-[44px] font-light tabular-nums tracking-tight">{clock.time}</div>
            <div className="mt-1 text-[15px] font-medium capitalize text-white/60">{clock.date}</div>
          </div>
          <LangSwitch />
        </div>
      </header>

      {!online && <div className="mx-10 mt-3 rounded-2xl bg-red-500/90 py-3 text-center text-lg font-semibold">{t('common.networkError')}</div>}

      <main key={sessionKey} className="flex-1 overflow-y-auto px-10 py-6 pb-36">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 px-10 pb-6 pt-3">
        <div className="flex gap-3">
          <button className={cn(navBtn, atHome && 'opacity-60')} onClick={() => navigate('/')}>
            <Home className="size-6" /> {t('common.home')}
          </button>
          {!atHome && (
            <button className={navBtn} onClick={() => navigate(-1)}>
              <ArrowLeft className="size-6" /> {t('common.back')}
            </button>
          )}
        </div>
        <div className="flex gap-3">
          <button className={navBtn} onClick={() => navigate('/search')}>
            <Search className="size-6" /> {t('common.search')}
          </button>
          <button className={navBtn} onClick={() => setHelp(true)} aria-label={t('common.help')}>
            <HelpCircle className="size-6" />
          </button>
        </div>
      </nav>

      {help && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061226]/60 backdrop-blur-sm" onClick={() => setHelp(false)}>
          <div className="fade-in max-w-2xl rounded-[32px] bg-white p-10 text-slate-900" onClick={(e) => e.stopPropagation()}>
            <h2 className="flex items-center gap-3 text-3xl font-semibold">
              <HelpCircle className="size-9 text-[#1a64c2]" /> {t('common.help')}
            </h2>
            <p className="mt-4 text-xl leading-relaxed text-slate-600">{t('home.helpText')}</p>
            <Button size="xl" className="mt-8 w-full rounded-full" onClick={() => setHelp(false)}>{t('common.close')}</Button>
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
    <div className="mb-7 flex items-center justify-between gap-4">
      <div className="flex items-center gap-5">
        {icon && <div className="glass-strong grid size-16 place-items-center rounded-2xl text-white">{icon}</div>}
        <div>
          <h1 className="text-[40px] font-semibold leading-tight tracking-tight text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-base font-medium text-white/55">{subtitle}</p>}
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
          className={cn('press h-12 rounded-full px-5 text-lg font-medium', value === o.value ? 'bg-white text-[#0f3f86]' : 'glass text-white/85')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
