import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarClock, ChevronRight, ClipboardList, ExternalLink, FileText, Mail, Sparkles } from 'lucide-react';
import { useLang } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { api } from '@/data';
import { Badge, Bi, Button, Card, Empty, ErrorState, Spinner } from '@/components/ui';
import { daysUntil, formatDateTime } from '@/lib/time';
import type { Opportunity } from '@/lib/types';
import { Chips, PageTitle, useNow } from './KioskLayout';

type State = 'open' | 'closing' | 'closed' | 'none';
export function oppState(o: Opportunity, now: Date): State {
  if (!o.deadline) return 'none';
  const d = daysUntil(o.deadline, now);
  if (new Date(o.deadline) < now) return 'closed';
  return d <= 7 ? 'closing' : 'open';
}
const GROUP: Record<string, string> = {
  scholarship: 'scholarship', exchange: 'scholarship', internship: 'internship', job: 'internship',
  competition: 'competition', hackathon: 'competition', conference: 'event', seminar: 'event', workshop: 'event', event: 'event',
};

function Deadline({ o }: { o: Opportunity }) {
  const { t, lang } = useLang();
  const now = useNow();
  const s = oppState(o, now);
  if (s === 'none') return null;
  const tone = s === 'closed' ? 'red' : s === 'closing' ? 'amber' : 'green';
  return (
    <Badge tone={tone}>
      <CalendarClock className="size-4" />
      {s === 'closed' ? t('common.closed') : t('common.daysLeft', { count: daysUntil(o.deadline!, now) })}
      <span className="font-normal">· {formatDateTime(o.deadline, lang, false)}</span>
    </Badge>
  );
}

export default function OpportunitiesPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const now = useNow();
  const q = usePublic('opportunities');
  const [scope, setScope] = useState('all');
  const [group, setGroup] = useState('all');
  const [state, setState] = useState('active');
  const items = (q.data ?? [])
    .filter((o) => scope === 'all' || o.scope === scope)
    .filter((o) => group === 'all' || GROUP[o.type] === group)
    .filter((o) => state === 'all' || (state === 'active' && oppState(o, now) !== 'closed') || oppState(o, now) === state || (state === 'open' && oppState(o, now) === 'none'))
    .sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'));

  return (
    <div className="fade-in">
      <PageTitle icon={<Sparkles className="size-9" />} title={t('nav.opportunities')} subtitle={t('hint.opportunities')} />
      <div className="mb-5 flex flex-col gap-3">
        <Chips value={scope} onChange={setScope} options={[{ value: 'all', label: t('common.all') }, { value: 'domestic', label: t('opp.domestic') }, { value: 'international', label: t('opp.international') }]} />
        <Chips value={group} onChange={setGroup} options={[{ value: 'all', label: t('common.all') }, ...['scholarship', 'internship', 'competition', 'event'].map((g) => ({ value: g, label: t(`opp.${g}`) }))]} />
        <Chips value={state} onChange={setState} options={[{ value: 'active', label: t('opp.active') }, { value: 'all', label: t('common.all') }, { value: 'open', label: t('common.openStatus') }, { value: 'closing', label: t('common.closingSoon') }, { value: 'closed', label: t('common.closed') }]} />
      </div>
      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : q.isLoading ? <Spinner /> : items.length === 0 ? <Empty text={t('common.noResults')} /> : (
        <div className="overflow-hidden rounded-[28px] bg-white">
          {items.map((o, i) => (
            <button key={o.id} onClick={() => navigate(`/opportunities/${o.id}`)} className={`press flex w-full items-center gap-4 px-6 py-5 text-left ${i ? 'border-t border-slate-100' : ''}`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="cyan">{t(`opp.${o.type}`)}</Badge>
                  <Badge>{t(`opp.${o.scope}`)}</Badge>
                  <Deadline o={o} />
                </div>
                <Bi row={o} field="title" as="h3" className="mt-2 text-[22px] font-semibold leading-snug text-slate-900" />
                {o.organization && <p className="text-base text-slate-500">{o.organization}</p>}
              </div>
              <ChevronRight className="size-6 shrink-0 text-slate-400" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function OpportunityDetailPage() {
  const { id } = useParams();
  const { t } = useLang();
  const navigate = useNavigate();
  const now = useNow();
  const q = usePublic('opportunities');
  const files = usePublic('media_files');
  const forms = usePublic('forms');
  const o = q.data?.find((x) => x.id === id);
  if (q.isLoading) return <Spinner />;
  if (!o) return <Empty text={t('common.noResults')} />;
  const file = files.data?.find((f) => f.id === o.guideline_file_id);
  const fileUrl = file ? api.fileUrl(file) : null;
  const applyForm = forms.data?.find((f) => f.id === o.form_id);
  const guidelineForm = file && forms.data?.find((f) => f.kind === (file.category === 'guideline_internship' ? 'internship_guideline' : 'competition_guideline'));
  const closed = oppState(o, now) === 'closed';

  const rows: [string, string][] = [
    ['opp.eligibility', 'eligibility'], ['opp.funding', 'funding'], ['opp.requiredDocs', 'required_docs'],
  ];
  return (
    <div className="fade-in space-y-5">
      <Card className="rounded-[28px] p-10">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="cyan">{t(`opp.${o.type}`)}</Badge>
          <Badge>{t(`opp.${o.scope}`)}</Badge>
          <Deadline o={o} />
        </div>
        <Bi row={o} field="title" as="h1" className="mt-4 text-4xl font-semibold text-slate-900" />
        {o.organization && <p className="mt-1 text-xl text-slate-500">{o.organization}</p>}
        <Bi row={o} field="description" as="p" className="mt-6 text-xl leading-relaxed text-slate-700" />
        <dl className="mt-6 grid grid-cols-2 gap-4">
          {rows.map(([label, field]) =>
            (o as unknown as Record<string, string | null>)[`${field}_mn`] ? (
              <div key={field} className="rounded-xl bg-slate-50 p-4">
                <dt className="text-sm font-semibold uppercase text-slate-500">{t(label)}</dt>
                <Bi row={o} field={field} as="div" className="text-lg" />
              </div>
            ) : null,
          )}
          {o.location && <div className="rounded-xl bg-slate-50 p-4"><dt className="text-sm font-semibold uppercase text-slate-500">{t('opp.location')}</dt><dd className="text-lg">{o.location}</dd></div>}
          {o.contact && <div className="rounded-xl bg-slate-50 p-4"><dt className="text-sm font-semibold uppercase text-slate-500">{t('opp.contact')}</dt><dd className="text-lg">{o.contact}</dd></div>}
        </dl>
      </Card>
      <div className="grid grid-cols-2 gap-4">
        {file && fileUrl && (
          <Card className="p-6">
            <div className="flex items-center gap-3">
              <FileText className="size-10 text-accent" />
              <Bi row={file} field="title" className="text-lg font-semibold" />
            </div>
            <a href={fileUrl} target="_blank" rel="noreferrer">
              <Button size="lg" variant="outline" className="mt-4 w-full"><FileText className="size-6" /> {t('common.open')} PDF</Button>
            </a>
            {guidelineForm && (
              <Button size="lg" variant="accent" className="mt-3 w-full" onClick={() => navigate(`/forms/${guidelineForm.slug}?guideline=${file.id}`)}>
                <Mail className="size-6" /> {t('common.guideline')} → {t('common.email')}
              </Button>
            )}
          </Card>
        )}
        {!closed && applyForm && (
          <Button size="xl" className="w-full" onClick={() => navigate(`/forms/${applyForm.slug}`)}>
            <ClipboardList className="size-7" /> {t('opp.applyForm')}
          </Button>
        )}
        {!closed && o.application_url && (
          <a href={o.application_url} target="_blank" rel="noreferrer" className="block">
            <Button size="xl" variant="outline" className="w-full"><ExternalLink className="size-7" /> {t('opp.applyLink')}</Button>
          </a>
        )}
      </div>
    </div>
  );
}
