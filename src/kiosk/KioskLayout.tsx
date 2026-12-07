import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Accessibility, ArrowLeft, HelpCircle, Home, Search, Wifi, WifiOff } from 'lucide-react';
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
  const { sessionKey, resetSession, a11y, setA11y } = useKioskSession();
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

  const navBtn = 'press glass flex h-16 items-center gap-3 rounded-full px-6 text-xl font-semibold text-white';
  return (
    <div className={cn('kiosk kiosk-bg min-h-screen', a11y && 'a11y', lang === 'en' && 'lang-en')}>
    {/* Portrait kiosk column (1080 px wide). On a landscape monitor it stays centred as a vertical screen. */}
    <div className="relative mx-auto flex min-h-screen w-full max-w-[1080px] flex-col">
      {isDevMode && <div className="bg-[#1b2940] py-1 text-center text-xs font-semibold text-[#c5dfff]">{t('app.devMode')}</div>}
      <header className="px-4 pt-6 sm:px-8">
        <div className="flex items-center justify-between gap-6">
          <button onClick={resetSession} className="text-left">
            <Logo />
          </button>
          <div className="flex flex-wrap items-center justify-end gap-2"><LangSwitch /><button onClick={() => navigate("/admin")} className="glass rounded-xl px-4 py-3 text-sm font-semibold text-white">⚙ Admin</button></div>
        </div>
        <div className="mt-7 flex items-end justify-between border-y border-white/15 py-5">
          <div className="leading-none">
            <div className="text-[56px] sm:text-[72px] font-extralight tabular-nums tracking-tight">{clock.time}</div>
          </div>
          <div className="pb-2 text-right">
            <div className="text-2xl font-medium capitalize text-white/85">{clock.date}</div>
            <div className="mt-2 flex items-center justify-end gap-2 text-base text-white/50">
              {online ? <Wifi className="size-5" /> : <WifiOff className="size-5 text-red-300" />}
              {online ? t('common.online') : t('common.offline')}
            </div>
          </div>
        </div>
      </header>

      {a11y && <div className="a11y-banner mx-4 mt-4 rounded-2xl px-5 py-3 text-center text-lg font-semibold sm:mx-8">{t('common.a11yOn')}</div>}
      {!online && <div className="mx-10 mt-3 rounded-2xl bg-red-500/90 py-3 text-center text-lg font-semibold">{t('common.networkError')}</div>}

      <main key={sessionKey} className="flex-1 px-4 py-5 pb-40 sm:px-8">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-[1080px] -translate-x-1/2 items-center justify-between gap-4 border-t border-white/15 bg-[#111b2e]/95 px-4 pb-5 pt-4 sm:px-8 backdrop-blur-xl">
        {/* Secondary tools on the left; primary navigation (back / home) on the right, where most hands reach */}
        <div className="flex gap-3">
          <button className={cn(navBtn, a11y && 'nav-on')} onClick={() => setA11y(!a11y)} aria-pressed={a11y}>
            <Accessibility className="size-6" /> {t('common.a11y')}
          </button>
          <button className={navBtn} onClick={() => setHelp(true)} aria-label={t('common.help')}>
            <HelpCircle className="size-6" />
          </button>
        </div>
        <div className="flex gap-3">
          <button className={navBtn} onClick={() => navigate('/search')}>
            <Search className="size-6" /> {t('common.search')}
          </button>
          {!atHome && (
            <button className={navBtn} onClick={() => navigate(-1)}>
              <ArrowLeft className="size-6" /> {t('common.back')}
            </button>
          )}
          <button className={cn(navBtn, 'nav-primary')} onClick={() => navigate('/')}>
            <Home className="size-6" /> {t('common.home')}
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
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-5">
        {icon && <div className="glass-strong grid size-16 place-items-center rounded-2xl text-white">{icon}</div>}
        <div>
          <h1 className="text-[40px] font-semibold leading-tight tracking-tight text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-lg font-medium text-[#c5dfff]">{subtitle}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

/**
 * Filter "bubbles" used across kiosk pages: always one row. Overflowing options scroll sideways
 * (with edge fades), and a highlight bubble glides to the selected option, which is scrolled into view.
 */
export function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const measureEdges = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft > 4, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useLayoutEffect(() => {
    const el = rowRef.current;
    const btn = el?.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(value)}"]`);
    if (!el || !btn) return setPill(null);
    setPill({ left: btn.offsetLeft, width: btn.offsetWidth });
    const target = btn.offsetLeft - (el.clientWidth - btn.offsetWidth) / 2;
    el.scrollTo?.({ left: Math.max(0, target), behavior: 'smooth' });
    measureEdges();
  }, [value, options.length, measureEdges]);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      measureEdges();
      const btn = el.querySelector<HTMLButtonElement>(`[data-value="${CSS.escape(value)}"]`);
      if (btn) setPill({ left: btn.offsetLeft, width: btn.offsetWidth });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, measureEdges]);

  const mask = edges.start && edges.end
    ? 'linear-gradient(90deg, transparent, #000 56px, #000 calc(100% - 56px), transparent)'
    : edges.end ? 'linear-gradient(90deg, #000 calc(100% - 56px), transparent)'
    : edges.start ? 'linear-gradient(90deg, transparent, #000 56px)' : undefined;

  return (
    <div
      ref={rowRef}
      onScroll={measureEdges}
      className="chip-row relative flex max-w-full gap-2 overflow-x-auto rounded-full p-1"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      {pill && (
        <span
          aria-hidden
          className="chip-pill absolute top-1 bottom-1 rounded-full"
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            data-value={o.value}
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn('press relative z-10 h-12 shrink-0 whitespace-nowrap rounded-full px-5 text-lg font-medium transition-colors duration-300', active ? 'text-[#0b1220]' : 'chip-idle text-white/85')}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
