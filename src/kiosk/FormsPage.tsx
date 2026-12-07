import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { FORM_ICONS } from '@/components/icons';
import { CheckCircle2, ChevronRight, ClipboardList, MailCheck, MailWarning, Send, Lock } from 'lucide-react';
import { useLang } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { api, SubmitError, type SubmitResult } from '@/data';
import { DynamicForm } from '@/components/DynamicForm';
import { Bi, Button, Card, Empty, ErrorState, Spinner, cn } from '@/components/ui';
import { formatDateTime } from '@/lib/time';
import type { Form } from '@/lib/types';
import { PageTitle } from './KioskLayout';
import { useKioskSession } from './session';

function FormIcon({ name, className }: { name: string | null; className?: string }) {
  const I = (name && FORM_ICONS[name]) || ClipboardList;
  return <I className={className} />;
}

function FormGrid({ forms }: { forms: Form[] }) {
  const navigate = useNavigate();
  const { t, lang } = useLang();
  if (!forms.length) return <Empty text={t('form.noForms')} />;
  return (
    <div className="overflow-hidden rounded-[28px] bg-white">
      {forms.map((f, i) => (
        <button key={f.id} onClick={() => navigate(`/forms/${f.slug}`)} className={`press flex w-full items-center gap-5 px-6 py-5 text-left ${i ? 'border-t border-slate-100' : ''}`}>
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[#e8f0fb]"><FormIcon name={f.icon} className="size-8 text-[#0f3f86]" /></div>
          <div className="min-w-0 flex-1">
            <Bi row={f} field="title" as="h3" className="text-[22px] font-semibold text-slate-900" />
            {f.closes_at && <p className="mt-1 text-base font-semibold text-amber-700">{t('form.deadline')}: {formatDateTime(f.closes_at, lang)}</p>}
          </div>
          <ChevronRight className="size-6 shrink-0 text-slate-400" />
        </button>
      ))}
    </div>
  );
}

export default function FormsPage() {
  const { t } = useLang();
  const q = usePublic('forms');
  return (
    <div className="fade-in">
      <PageTitle icon={<ClipboardList className="size-9" />} title={t('nav.forms')} subtitle={t('hint.forms')} />
      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : q.isLoading ? <Spinner /> : <FormGrid forms={(q.data ?? []).filter((f) => f.kind === 'custom')} />}
    </div>
  );
}

export function RequestsPage() {
  const { t } = useLang();
  const q = usePublic('forms');
  const order = ['leave', 'meeting', 'internship_guideline', 'competition_guideline', 'general'];
  const forms = (q.data ?? []).filter((f) => f.kind !== 'custom').sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  return (
    <div className="fade-in">
      <PageTitle icon={<Send className="size-9" />} title={t('requests.title')} subtitle={t('hint.requests')} />
      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : q.isLoading ? <Spinner /> : <FormGrid forms={forms} />}
    </div>
  );
}

export function FormPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { t, lang } = useLang();
  const { resetSession } = useKioskSession();
  const forms = usePublic('forms');
  const fields = usePublic('form_fields');
  const instructors = usePublic('instructors_public');
  const files = usePublic('media_files');
  const form = forms.data?.find((f) => f.slug === slug);
  // one idempotency key per form session: double taps / retries never create duplicates
  const [idemKey, setIdemKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState<SubmitError | null>(null);

  const formFields = useMemo(() => (fields.data ?? []).filter((f) => f.form_id === form?.id), [fields.data, form?.id]);
  const initial = useMemo(() => {
    const v: Record<string, string> = {};
    for (const f of formFields) {
      if (f.type === 'instructor_select' && params.get('instructor')) v[f.key] = params.get('instructor')!;
      if (f.type === 'guideline_select' && params.get('guideline')) v[f.key] = params.get('guideline')!;
    }
    return v;
  }, [formFields, params]);

  if (forms.isLoading || fields.isLoading) return <Spinner />;
  if (forms.isError) return <ErrorState onRetry={() => forms.refetch()} />;
  if (!form) return <Empty icon={<Lock className="size-12 text-slate-300" />} text={t('form.closedMsg')} />;

  if (result) {
    const custom = lang === 'en' ? result.successMessage?.en ?? result.successMessage?.mn : result.successMessage?.mn;
    const emailMsg = { sent: t('form.emailSent'), failed: t('form.emailFailed'), not_sent_dev_mode: t('form.emailDev'), not_requested: '' }[result.email];
    return (
      <Card className="fade-in mx-auto mt-6 max-w-3xl p-12 text-center">
        <CheckCircle2 className="mx-auto size-24 text-emerald-500" />
        <h1 className="mt-4 text-4xl font-semibold text-slate-900">{t('form.successTitle')}</h1>
        {custom && <p className="mt-3 text-xl text-slate-600">{custom}</p>}
        <div className="mx-auto mt-8 w-fit rounded-2xl bg-navy-900 px-10 py-6 text-white">
          <div className="text-lg text-cyan-100/80">{t('form.requestId')}</div>
          <div className="text-5xl font-semibold tracking-wider">{result.publicId}</div>
        </div>
        <p className="mt-3 text-slate-500">{t('form.writeDown')}</p>
        {emailMsg && (
          <p className={cn('mx-auto mt-6 flex max-w-xl items-center justify-center gap-3 rounded-xl p-4 text-lg', result.email === 'sent' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800')}>
            {result.email === 'sent' ? <MailCheck className="size-7 shrink-0" /> : <MailWarning className="size-7 shrink-0" />} {emailMsg}
          </p>
        )}
        <Button size="xl" className="mt-10 w-full" onClick={resetSession}>{t('form.done')}</Button>
      </Card>
    );
  }

  const submit = async (values: Record<string, unknown>, fileMap: Record<string, File>) => {
    setSubmitting(true);
    setError(null);
    try {
      const r = await api.submit({ formId: form.id, values: values as never, files: fileMap, lang, idempotencyKey: idemKey });
      setResult(r);
      setIdemKey(crypto.randomUUID());
    } catch (e) {
      setError(e instanceof SubmitError ? e : new SubmitError('network'));
    } finally {
      setSubmitting(false);
    }
  };

  const errMsg = error && error.code !== 'validation' && ({
    closed: t('form.closedMsg'), limit_reached: t('form.limitMsg'), rate_limited: t('form.rateMsg'), network: t('common.networkError'), server: t('form.serverMsg'),
  } as Record<string, string>)[error.code];

  return (
    <div className="fade-in mx-auto max-w-4xl">
      <div className="mb-6 flex items-center gap-4">
        <div className="glass-strong grid size-16 place-items-center rounded-2xl"><FormIcon name={form.icon} className="size-9 text-white" /></div>
        <div>
          <Bi row={form} field="title" as="h1" className="text-[40px] font-semibold tracking-tight text-white" />
        </div>
      </div>
      <Card className="p-8">
        <DynamicForm
          key={form.id}
          fields={formFields}
          instructors={instructors.data ?? []}
          guidelines={files.data ?? []}
          initial={initial}
          submitting={submitting}
          serverErrors={error?.code === 'validation' ? error.fieldErrors : {}}
          onSubmit={submit}
        />
        {errMsg && <p className="mt-4 rounded-xl bg-red-50 p-4 text-lg font-semibold text-red-700">{errMsg}</p>}
      </Card>
    </div>
  );
}
