import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { useLang, pick, type Lang } from '@/i18n';

export const cn = (...c: ClassValue[]) => twMerge(clsx(c));

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg' | 'xl';
const variants: Record<Variant, string> = {
  primary: 'bg-navy-900 text-white active:bg-navy-800 hover:bg-navy-800',
  accent: 'bg-accent text-white active:bg-accent-dark hover:bg-accent-dark',
  outline: 'border-2 border-slate-300 bg-white text-navy-900 active:bg-slate-100 hover:bg-slate-50',
  ghost: 'text-navy-900 active:bg-slate-200 hover:bg-slate-100',
  danger: 'bg-red-600 text-white active:bg-red-700 hover:bg-red-700',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-4 text-base rounded-xl gap-2',
  lg: 'h-14 px-6 text-lg rounded-full gap-2.5',
  xl: 'h-20 px-8 text-2xl rounded-full gap-3',
};

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...p }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn('press inline-flex select-none items-center justify-center font-medium disabled:opacity-50 disabled:pointer-events-none', variants[variant], sizes[size], className)}
      {...p}
    />
  ),
);

export function Card({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl bg-white text-slate-900 shadow-sm ring-1 ring-slate-200', className)} {...p} />;
}

export function Badge({ className, tone = 'slate', ...p }: React.HTMLAttributes<HTMLSpanElement> & { tone?: 'slate' | 'green' | 'amber' | 'red' | 'cyan' | 'navy' | 'violet' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700', green: 'bg-emerald-100 text-emerald-800', amber: 'bg-amber-100 text-amber-800',
    red: 'bg-red-100 text-red-800', cyan: 'bg-cyan-100 text-cyan-800', navy: 'bg-navy-900 text-white', violet: 'bg-violet-100 text-violet-800',
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold', tones[tone], className)} {...p} />;
}

const field = 'w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-lg outline-none focus:border-accent focus:ring-4 focus:ring-blue-100 aria-[invalid=true]:border-red-500';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(field, 'h-14', className)} {...p} />
));
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(field, 'min-h-32 py-3', className)} {...p} />
));
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select ref={ref} className={cn(field, 'h-14', className)} {...p} />
));

export function Spinner({ label }: { label?: string }) {
  const { t } = useLang();
  return (
    <div className="flex items-center justify-center gap-3 p-10 text-lg opacity-70">
      <Loader2 className="size-7 animate-spin text-accent" /> {label ?? t('common.loading')}
    </div>
  );
}

export function Empty({ text, icon }: { text: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-12 text-center text-lg opacity-70">
      {icon ?? <Inbox className="size-12 opacity-50" />}
      {text}
    </div>
  );
}

export function ErrorState({ onRetry, message }: { onRetry?: () => void; message?: string }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center justify-center gap-4 p-10 text-center">
      <AlertTriangle className="size-12 text-amber-500" />
      <p className="text-lg opacity-80">{message ?? t('common.networkError')}</p>
      {onRetry && (
        <Button variant="outline" size="lg" onClick={onRetry}>
          <RefreshCw className="size-5" /> {t('common.retry')}
        </Button>
      )}
    </div>
  );
}

/** Renders bilingual content and marks Mongolian-only fallbacks instead of inventing translations. */
export function Bi({ row, field, className, as: As = 'span', lang: forced }: { row: object; field: string; className?: string; as?: 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3'; lang?: Lang }) {
  const { lang: current, t } = useLang();
  const { text, fallback } = pick(row, field, forced ?? current);
  if (!text) return null;
  return (
    <As className={cn(className, 'whitespace-pre-line')}>
      {text}
      {fallback && (
        <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 align-middle text-xs font-semibold text-amber-800">{t('common.mnOnly')}</span>
      )}
    </As>
  );
}

export function biText(row: object, field: string, lang: Lang) {
  return pick(row, field, lang).text;
}
