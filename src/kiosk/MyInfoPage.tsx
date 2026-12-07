import { useState } from 'react';
import { CheckCircle2, Circle, KeyRound, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { STATUS_LABELS } from '@shared/email';
import type { MyOverview } from '@shared/lookup';
import { useLang } from '@/i18n';
import { api } from '@/data';
import { Badge, Button, Card, Empty, Input, cn } from '@/components/ui';
import { formatDateTime } from '@/lib/time';
import { PageTitle } from './KioskLayout';

const STATUS_TONE: Record<string, 'slate' | 'amber' | 'green' | 'red' | 'cyan'> = {
  new: 'cyan', under_review: 'amber', approved: 'green', completed: 'green', rejected: 'red', cancelled: 'slate',
};

/**
 * "My information": student ID → one-time code emailed to the address on their own requests → their requests.
 * Results live only in this component's state; the idle reset (or "Sign out") wipes them.
 */
export default function MyInfoPage() {
  const { t, lang } = useLang();
  const [step, setStep] = useState<'id' | 'code' | 'done'>('id');
  const [studentCode, setStudentCode] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone: 'info' | 'warn' | 'error' } | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [data, setData] = useState<MyOverview | null>(null);
  const statusLabel = (s: string) => (STATUS_LABELS[s] ?? [s, s])[lang === 'mn' ? 0 : 1];

  const requestCode = async () => {
    setBusy(true);
    setNotice(null);
    setDevCode(null);
    try {
      const r = await api.requestStudentCode(studentCode);
      if (!r.ok) return setNotice({ text: t(`me.${r.error}`), tone: 'error' });
      setCode('');
      setStep('code');
      if (r.dev_code) setDevCode(r.dev_code);
      if (r.delivery === 'failed') setNotice({ text: t('me.deliveryFailed'), tone: 'error' });
      else if (r.delivery === 'not_sent_dev_mode' && !r.dev_code) setNotice({ text: t('me.emailNotConfigured'), tone: 'warn' });
      else if (r.masked_email) setNotice({ text: t('me.codeSentTo', { email: r.masked_email }), tone: 'info' });
      else setNotice({ text: t('me.codeSentGeneric'), tone: 'info' });
    } catch {
      setNotice({ text: t('common.networkError'), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const r = await api.verifyStudentCode(studentCode, code);
      if (!r.ok) return setNotice({ text: t(`me.${r.error}`), tone: 'error' });
      setData(r.overview);
      setDevCode(null);
      setStep('done');
    } catch {
      setNotice({ text: t('common.networkError'), tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    setData(null);
    setStudentCode('');
    setCode('');
    setNotice(null);
    setDevCode(null);
    setStep('id');
  };

  const noticeBox = notice && (
    <p className={cn('mt-5 rounded-2xl p-4 text-lg', notice.tone === 'error' ? 'bg-red-50 text-red-800' : notice.tone === 'warn' ? 'bg-amber-50 text-amber-800' : 'bg-[#e8f0fb] text-[#0f3f86]')}>
      {notice.text}
    </p>
  );

  return (
    <div className="fade-in">
      <PageTitle
        icon={<UserRound className="size-9" />}
        title={t('me.title')}
        right={step === 'done' && <Button size="lg" variant="outline" onClick={signOut}><LogOut className="size-6" /> {t('me.logout')}</Button>}
      />

      {step !== 'done' && (
        <Card className="rounded-[28px] p-10">
          <p className="text-xl leading-relaxed text-slate-600">{t('me.intro')}</p>
          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => { e.preventDefault(); if (step === 'id') requestCode(); else verify(); }}
          >
            <label className="block">
              <span className="mb-2 block text-lg font-semibold text-slate-900">{t('me.studentCode')}</span>
              <Input
                id="me-student-code"
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
                disabled={step === 'code'}
                autoComplete="off"
                className="h-16 text-2xl tracking-wider"
                placeholder="B231940001"
              />
            </label>
            {step === 'code' && (
              <label className="block">
                <span className="mb-2 block text-lg font-semibold text-slate-900">{t('me.enterCode')}</span>
                <Input
                  id="me-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="h-20 text-center text-4xl font-semibold tracking-[0.5em]"
                  placeholder="••••••"
                />
              </label>
            )}
            {devCode && (
              <p className="rounded-2xl bg-amber-100 p-4 text-lg font-semibold text-amber-900">
                {t('me.devCode')} <span className="ml-2 font-mono text-2xl tracking-widest">{devCode}</span>
              </p>
            )}
            {noticeBox}
            <div className="grid grid-cols-2 gap-3 pt-2">
              {step === 'id' ? (
                <Button type="submit" size="xl" variant="accent" className="col-span-2" disabled={busy || studentCode.trim().length < 6}>
                  <KeyRound className="size-7" /> {t('me.sendCode')}
                </Button>
              ) : (
                <>
                  <Button size="xl" variant="outline" onClick={requestCode} disabled={busy}>{t('me.newCode')}</Button>
                  <Button type="submit" size="xl" variant="accent" disabled={busy || code.length !== 6}>
                    <ShieldCheck className="size-7" /> {t('me.verify')}
                  </Button>
                </>
              )}
            </div>
          </form>
          <p className="mt-6 text-base text-slate-500">{t('me.privacy')}</p>
        </Card>
      )}

      {step === 'done' && data && (
        <>
          <div className="glass mb-5 flex items-center gap-5 rounded-[28px] p-6">
            <div className="grid size-16 place-items-center rounded-2xl bg-white text-2xl font-semibold text-[#0f3f86]">
              {(data.student_name ?? data.student_code).slice(0, 1)}
            </div>
            <div>
              <div className="text-2xl font-semibold">{data.student_name ?? '—'}</div>
              <div className="text-lg tabular-nums text-white/70">{data.student_code}</div>
            </div>
          </div>
          <h2 className="mb-3 text-base font-semibold uppercase tracking-[0.12em] text-white/60">{t('me.myRequests')} ({data.requests.length})</h2>
          {data.requests.length === 0 ? (
            <Empty text={t('me.noRequests')} />
          ) : (
            <div className="overflow-hidden rounded-[28px] bg-white">
              {data.requests.map((r, i) => (
                <div key={r.public_id} className={cn('px-7 py-6', i && 'border-t border-slate-100')}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="font-mono text-lg font-semibold tracking-wide text-[#0f3f86]">{r.public_id}</div>
                      <div className="mt-1 text-[22px] font-semibold text-slate-900">{lang === 'en' ? r.form_title_en ?? r.form_title_mn : r.form_title_mn}</div>
                      <div className="mt-1 text-base text-slate-500">{t('me.submitted')}: {formatDateTime(r.created_at, lang)}</div>
                    </div>
                    <Badge tone={STATUS_TONE[r.status] ?? 'slate'} className="shrink-0 px-4 py-1.5 text-base">{statusLabel(r.status)}</Badge>
                  </div>
                  {r.history.length > 0 && (
                    <ol className="mt-4 space-y-2 border-l-2 border-slate-200 pl-5">
                      {r.history.map((h, j) => (
                        <li key={j} className="flex items-center gap-3 text-base text-slate-600">
                          {j === r.history.length - 1 ? <CheckCircle2 className="-ml-[31px] size-5 bg-white text-accent" /> : <Circle className="-ml-[31px] size-5 bg-white text-slate-300" />}
                          <span className="font-semibold text-slate-800">{statusLabel(h.to_status)}</span>
                          <span className="tabular-nums">{formatDateTime(h.created_at, lang)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
          )}
          <Button size="xl" className="mt-6 w-full" onClick={signOut}><LogOut className="size-7" /> {t('me.logout')}</Button>
        </>
      )}
    </div>
  );
}
