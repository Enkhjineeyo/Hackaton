import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock } from 'lucide-react';
import i18n, { useLang } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { Button } from '@/components/ui';

interface Ctx {
  sessionKey: number;
  resetSession: () => void;
  /** Accessible mode: larger text, high contrast, content lowered for wheelchair users. Cleared with the session. */
  a11y: boolean;
  setA11y: (v: boolean) => void;
}
const SessionCtx = createContext<Ctx>({ sessionKey: 0, resetSession: () => {}, a11y: false, setA11y: () => {} });
export const useKioskSession = () => useContext(SessionCtx);

const EVENTS = ['pointerdown', 'keydown', 'touchstart', 'wheel', 'input'] as const;

/**
 * Kiosk session + idle management.
 * After `idle_warning_seconds` a warning is shown; after `idle_reset_seconds` the session is wiped:
 * all routed components remount (form state cleared), language resets, focus/keyboard closes,
 * and the kiosk returns to the home screen. No personal data is stored in browser storage.
 */
export function KioskSessionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { t } = useLang();
  const settings = usePublic('system_settings').data?.[0];
  const warnAfter = settings?.idle_warning_seconds ?? 60;
  const resetAfter = settings?.idle_reset_seconds ?? 90;

  const [sessionKey, setSessionKey] = useState(0);
  const [a11y, setA11y] = useState(false);
  const [idle, setIdle] = useState(0);
  const last = useRef(Date.now());
  const dirty = useRef(false); // anything to clear?

  const resetSession = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    sessionStorage.removeItem('kiosk-scratch');
    i18n.changeLanguage('mn');
    setA11y(false);
    setSessionKey((k) => k + 1);
    navigate('/', { replace: true });
    window.scrollTo(0, 0);
    last.current = Date.now();
    dirty.current = false;
    setIdle(0);
  }, [navigate]);

  useEffect(() => {
    const onActivity = () => {
      last.current = Date.now();
      dirty.current = true;
      setIdle(0);
    };
    EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true, capture: true }));
    const timer = setInterval(() => {
      const secs = Math.floor((Date.now() - last.current) / 1000);
      setIdle(secs);
      if (secs >= resetAfter && dirty.current) resetSession();
    }, 1000);
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onActivity, { capture: true }));
      clearInterval(timer);
    };
  }, [resetAfter, resetSession]);

  const showWarning = dirty.current && idle >= warnAfter && idle < resetAfter;

  return (
    <SessionCtx.Provider value={{ sessionKey, resetSession, a11y, setA11y }}>
      {children}
      {showWarning && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-950/70 backdrop-blur-sm">
          <div className="fade-in w-[560px] rounded-[28px] bg-white p-10 text-center shadow-2xl">
            <Clock className="mx-auto size-16 text-accent" />
            <h2 className="mt-4 text-3xl font-semibold text-slate-900">{t('idle.title')}</h2>
            <p className="mt-3 text-xl text-slate-600">{t('idle.body', { count: resetAfter - idle })}</p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="xl" variant="accent" onClick={() => { last.current = Date.now(); setIdle(0); }}>
                {t('idle.continue')}
              </Button>
              <Button size="xl" variant="outline" onClick={resetSession}>
                {t('idle.reset')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </SessionCtx.Provider>
  );
}
