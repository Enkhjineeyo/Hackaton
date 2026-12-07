import { useEffect, useState } from 'react';
import { ArrowBigUp, Delete, Keyboard } from 'lucide-react';
import { useLang } from '@/i18n';
import { cn } from '@/components/ui';

type Layout = 'mn' | 'en' | 'num';
const LAYOUTS: Record<Layout, string[][]> = {
  mn: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'],
    ['ф', 'ц', 'у', 'ж', 'э', 'н', 'г', 'ш', 'ү', 'з', 'к', 'ъ'],
    ['й', 'ы', 'б', 'ө', 'а', 'х', 'р', 'о', 'л', 'д', 'п'],
    ['я', 'ч', 'ё', 'с', 'м', 'и', 'т', 'ь', 'в', 'ю', 'е', 'щ'],
  ],
  en: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', '@', '.', '_'],
  ],
  num: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['@', '.', '-', '_', '+', '/', ':', '(', ')', '#'],
    [',', '?', '!', '"', "'", '&', '%', '*', '=', ';'],
  ],
};

const SUPPORTED = new Set(['text', 'email', 'tel', 'search', 'number', 'password', 'url']);
type Target = HTMLInputElement | HTMLTextAreaElement;

function isTarget(el: Element | null): el is Target {
  if (el instanceof HTMLTextAreaElement) return true;
  return el instanceof HTMLInputElement && SUPPORTED.has(el.type) && !el.dataset.noKeyboard;
}

/** Writes through the native setter so React's onChange fires. */
function write(el: Target, fn: (value: string, start: number, end: number) => [string, number]) {
  let start = el.value.length;
  let end = start;
  try {
    if (el.selectionStart !== null) { start = el.selectionStart; end = el.selectionEnd ?? start; }
  } catch { /* email inputs do not expose selection */ }
  const [next, caret] = fn(el.value, start, end);
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, next);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  try { el.setSelectionRange(caret, caret); } catch { /* ignore */ }
}

/** Touch keyboard (Mongolian Cyrillic / English / symbols) shown when a kiosk text field is focused. */
export function OnScreenKeyboard() {
  const { lang, t } = useLang();
  const [target, setTarget] = useState<Target | null>(null);
  const [layout, setLayout] = useState<Layout>('mn');
  const [shift, setShift] = useState(false);

  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element;
      if (isTarget(el)) {
        setTarget(el);
        const latinOnly = el instanceof HTMLInputElement && ['email', 'url', 'number', 'tel'].includes(el.type);
        const numeric = el instanceof HTMLInputElement && (el.type === 'tel' || el.type === 'number' || el.inputMode === 'numeric');
        setLayout(numeric ? 'num' : latinOnly || lang === 'en' || el.dataset.latin ? 'en' : 'mn');
        setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
      }
    };
    const onBlur = () => setTimeout(() => { if (!isTarget(document.activeElement)) setTarget(null); }, 50);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
    };
  }, [lang]);

  if (!target) return null;

  const type = (ch: string) => {
    const c = shift ? ch.toUpperCase() : ch;
    write(target, (v, s, e) => [v.slice(0, s) + c + v.slice(e), s + c.length]);
    if (shift) setShift(false);
  };
  const backspace = () => write(target, (v, s, e) => (s !== e ? [v.slice(0, s) + v.slice(e), s] : [v.slice(0, Math.max(0, s - 1)) + v.slice(s), Math.max(0, s - 1)]));
  const keep = (e: React.PointerEvent | React.MouseEvent) => e.preventDefault(); // don't steal focus
  const key = 'press h-16 min-w-16 flex-1 rounded-xl bg-white text-2xl font-semibold text-slate-900 shadow ring-1 ring-slate-300 active:bg-cyan-100';

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-300 bg-slate-200/95 p-3 shadow-2xl backdrop-blur" onPointerDown={keep} onMouseDown={keep}>
      <div className="mx-auto flex max-w-5xl flex-col gap-2">
        {LAYOUTS[layout].map((row, i) => (
          <div key={i} className="flex justify-center gap-2">
            {row.map((k) => (
              <button key={k} type="button" className={key} onClick={() => type(k)}>
                {shift ? k.toUpperCase() : k}
              </button>
            ))}
            {i === LAYOUTS[layout].length - 1 && (
              <button type="button" className={cn(key, 'max-w-32 bg-slate-100')} onClick={backspace} aria-label="Backspace">
                <Delete className="mx-auto size-7" />
              </button>
            )}
          </div>
        ))}
        <div className="flex gap-2">
          {layout !== 'num' && (
            <button type="button" className={cn(key, 'max-w-28', shift && 'bg-cyan-200')} onClick={() => setShift(!shift)} aria-label="Shift">
              <ArrowBigUp className="mx-auto size-7" />
            </button>
          )}
          <button type="button" className={cn(key, 'max-w-28 text-lg')} onClick={() => setLayout(layout === 'num' ? 'mn' : 'num')}>
            {layout === 'num' ? t('keyboard.abc') : t('keyboard.num')}
          </button>
          <button type="button" className={cn(key, 'max-w-28 text-lg')} onClick={() => setLayout(layout === 'mn' ? 'en' : 'mn')}>
            {layout === 'mn' ? 'EN' : 'МН'}
          </button>
          <button type="button" className={cn(key, 'flex-[4] text-lg')} onClick={() => type(' ')}>
            {t('keyboard.space')}
          </button>
          {target instanceof HTMLInputElement && target.type === 'email' && (
            <button type="button" className={cn(key, 'max-w-40 text-lg')} onClick={() => type('@ufe.edu.mn')}>@ufe.edu.mn</button>
          )}
          <button type="button" className={cn(key, 'max-w-40 bg-navy-900 text-lg text-white active:bg-navy-800')} onClick={() => target.blur()}>
            <Keyboard className="mr-2 inline size-6" />
            {t('keyboard.done')}
          </button>
        </div>
      </div>
    </div>
  );
}
