import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Paperclip, Square, SquareCheck } from 'lucide-react';
import { validateSubmission, type FormField, type SubmissionValues } from '@shared/forms';
import { useLang, pick } from '@/i18n';
import type { Instructor, MediaFile } from '@/lib/types';
import { Button, Input, Textarea, cn } from './ui';

export interface DynamicFormProps {
  fields: FormField[];
  instructors: Instructor[];
  guidelines: MediaFile[];
  initial?: SubmissionValues;
  submitting?: boolean;
  serverErrors?: Record<string, string>;
  onSubmit?: (values: SubmissionValues, files: Record<string, File>) => void;
  preview?: boolean;
}

/** Renders any admin-defined form. Layout is driven entirely by the field definitions. */
export function DynamicForm({ fields, instructors, guidelines, initial = {}, submitting, serverErrors = {}, onSubmit, preview }: DynamicFormProps) {
  const { t, lang } = useLang();
  const [values, setValues] = useState<SubmissionValues>(initial);
  const [files, setFiles] = useState<Record<string, File>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState(false);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const sorted = useMemo(() => [...fields].sort((a, b) => a.sort_order - b.sort_order), [fields]);
  const guidelineOptions = (f: FormField) => guidelines.filter((g) => g.category === f.options[0]?.value);
  const dynamic = useMemo(() => {
    const d: Record<string, string[]> = {};
    for (const f of sorted) {
      if (f.type === 'instructor_select') d[f.key] = instructors.map((i) => i.id);
      if (f.type === 'guideline_select') d[f.key] = guidelineOptions(f).map((g) => g.id);
    }
    return d;
  }, [sorted, instructors, guidelines]); // eslint-disable-line react-hooks/exhaustive-deps

  const allErrors = { ...errors, ...serverErrors };
  const set = (key: string, v: SubmissionValues[string]) => {
    const next = { ...values, [key]: v };
    setValues(next);
    if (touched) setErrors(validateSubmission(sorted, withFiles(next), dynamic));
  };
  const withFiles = (v: SubmissionValues) => {
    const out = { ...v };
    for (const k of Object.keys(files)) out[k] = files[k].name;
    return out;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validateSubmission(sorted, withFiles(values), dynamic);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`field-${Object.keys(errs)[0]}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    onSubmit?.(values, files);
  };

  const label = (f: FormField) => pick(f, 'label', lang);
  const isFilled = (f: FormField) => {
    const v = values[f.key];
    if (f.type === 'file') return !!files[f.key];
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'boolean') return v;
    return v !== undefined && v !== null && String(v).trim() !== '';
  };
  const required = sorted.filter((f) => f.required && f.type !== 'info');
  const done = required.filter(isFilled).length;

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {required.length > 0 && !preview && (
        <div className="sticky top-0 z-10 -mx-2 rounded-2xl bg-white/95 px-2 pb-3 pt-1 backdrop-blur" aria-live="polite">
          <div className="mb-2 flex items-center justify-between text-base font-semibold text-slate-700">
            <span>{t('form.progress')}</span>
            <span className={cn('tabular-nums', done === required.length && 'text-emerald-700')}>
              {done === required.length && <CheckCircle2 className="mr-1 inline size-5" />}{done} / {required.length}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
            <div className={cn('h-full rounded-full transition-[width] duration-200', done === required.length ? 'bg-emerald-500' : 'bg-accent')} style={{ width: `${(done / required.length) * 100}%` }} />
          </div>
        </div>
      )}
      {sorted.map((f) => {
        const err = allErrors[f.key];
        const id = `field-${f.key}`;
        const v = values[f.key];
        const l = label(f);
        if (f.type === 'info') {
          return <div key={f.id} className="rounded-xl bg-cyan-50 p-4 text-lg text-cyan-900 ring-1 ring-cyan-200">{l.text}</div>;
        }
        const head = (
          <label htmlFor={id} className="mb-2 block text-lg font-semibold text-navy-900">
            {l.text}
            {f.required && (isFilled(f) && !err ? <CheckCircle2 className="ml-2 inline size-5 text-emerald-600" aria-label="ok" /> : <span className="ml-2 text-red-600">*</span>)}
            {l.fallback && <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs text-amber-800">{t('common.mnOnly')}</span>}
          </label>
        );
        const help = f.help_mn && <p className="mt-1 text-slate-500">{pick(f, 'help', lang).text}</p>;
        const errorEl = err && <p className="mt-1 font-semibold text-red-600">{t(`errors.${err}`)}</p>;
        let control: React.ReactNode;
        switch (f.type) {
          case 'long_text':
            control = <Textarea id={id} aria-invalid={!!err} value={(v as string) ?? ''} onChange={(e) => set(f.key, e.target.value)} maxLength={f.max_length ?? 2000} />;
            break;
          case 'select':
          case 'instructor_select':
          case 'guideline_select': {
            const opts =
              f.type === 'select' ? f.options.map((o) => ({ value: o.value, label: pick(o, 'label', lang).text }))
              : f.type === 'instructor_select' ? instructors.filter((i) => i.staff_type !== 'administrative').map((i) => ({ value: i.id, label: pick(i, 'full_name', lang).text }))
              : guidelineOptions(f).map((g) => ({ value: g.id, label: pick(g, 'title', lang).text }));
            // Big touch buttons instead of a tiny native dropdown
            control = (
              <div id={id} className="grid grid-cols-2 gap-3">
                {opts.map((o) => (
                  <button
                    type="button"
                    key={o.value}
                    onClick={() => set(f.key, o.value)}
                    className={cn('press min-h-14 rounded-xl px-4 py-3 text-left text-lg font-semibold ring-2', v === o.value ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white text-navy-900 ring-slate-300', err && v !== o.value && 'ring-red-300')}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            );
            break;
          }
          case 'radio':
            control = (
              <div id={id} className="flex flex-wrap gap-3">
                {f.options.map((o) => (
                  <button type="button" key={o.value} onClick={() => set(f.key, o.value)} className={cn('press h-14 rounded-xl px-6 text-lg font-semibold ring-2', v === o.value ? 'bg-navy-900 text-white ring-navy-900' : 'bg-white ring-slate-300')}>
                    {pick(o, 'label', lang).text}
                  </button>
                ))}
              </div>
            );
            break;
          case 'checkboxes': {
            const arr = Array.isArray(v) ? v : [];
            control = (
              <div id={id} className="flex flex-wrap gap-3">
                {f.options.map((o) => {
                  const on = arr.includes(o.value);
                  return (
                    <button type="button" key={o.value} onClick={() => set(f.key, on ? arr.filter((x) => x !== o.value) : [...arr, o.value])} className={cn('press flex h-14 items-center gap-2 rounded-xl px-5 text-lg font-semibold ring-2', on ? 'bg-cyan-50 ring-accent' : 'bg-white ring-slate-300')}>
                      {on ? <SquareCheck className="size-6 text-accent-dark" /> : <Square className="size-6 text-slate-400" />}
                      {pick(o, 'label', lang).text}
                    </button>
                  );
                })}
              </div>
            );
            break;
          }
          case 'consent':
            return (
              <div key={f.id} id={id}>
                <button type="button" onClick={() => set(f.key, v !== true)} className={cn('press flex w-full items-start gap-4 rounded-xl p-4 text-left text-lg ring-2', v === true ? 'bg-cyan-50 ring-accent' : 'bg-white ring-slate-300', err && 'ring-red-400')}>
                  {v === true ? <SquareCheck className="size-8 shrink-0 text-accent-dark" /> : <Square className="size-8 shrink-0 text-slate-400" />}
                  <span>{l.text}{f.required && <span className="ml-1 text-red-600">*</span>}</span>
                </button>
                {errorEl}
              </div>
            );
          case 'file':
            control = (
              <div id={id} className="flex items-center gap-4">
                <input
                  ref={(el) => { fileInputs.current[f.key] = el; }}
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 10 * 1024 * 1024) { setErrors({ ...errors, [f.key]: 'too_long' }); return; }
                    setFiles({ ...files, [f.key]: file });
                    set(f.key, file.name);
                  }}
                />
                <Button variant="outline" size="lg" onClick={() => fileInputs.current[f.key]?.click()}>
                  <Paperclip className="size-6" /> {t('form.selectFile')}
                </Button>
                <span className="text-lg text-slate-600">{files[f.key]?.name ?? t('form.noFile')}</span>
              </div>
            );
            break;
          default: {
            const typeMap: Record<string, string> = { email: 'email', phone: 'tel', date: 'date', time: 'time', student_id: 'text' };
            control = (
              <Input
                id={id}
                type={typeMap[f.type] ?? 'text'}
                aria-invalid={!!err}
                autoComplete="off"
                data-latin={f.type === 'student_id' ? '1' : undefined}
                value={(v as string) ?? ''}
                onChange={(e) => set(f.key, f.type === 'student_id' ? e.target.value.toUpperCase() : e.target.value)}
                maxLength={f.max_length ?? 200}
              />
            );
          }
        }
        return (
          <div key={f.id}>
            {head}
            {control}
            {help}
            {errorEl}
          </div>
        );
      })}
      {touched && Object.keys(allErrors).length > 0 && <p className="text-lg font-semibold text-red-600">{t('form.fixErrors')}</p>}
      {!preview && (
        <Button type="submit" size="xl" variant="accent" className="w-full" disabled={submitting}>
          <CheckCircle2 className="size-7" /> {submitting ? t('form.submitting') : t('form.submit')}
        </Button>
      )}
    </form>
  );
}
