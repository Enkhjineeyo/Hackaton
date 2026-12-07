import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Download, ExternalLink, Megaphone, Star } from 'lucide-react';
import { useLang } from '@/i18n';
import { usePublic } from '@/data/hooks';
import { api } from '@/data';
import { Badge, Bi, Button, Card, Empty, ErrorState, Spinner } from '@/components/ui';
import { formatDateTime } from '@/lib/time';
import type { AnnouncementCategory } from '@/lib/types';
import { Chips, PageTitle } from './KioskLayout';

const CATS: AnnouncementCategory[] = ['department', 'academic', 'scholarship', 'internship', 'competition', 'event', 'deadline', 'admin'];

export default function AnnouncementsPage() {
  const { t, lang } = useLang();
  const navigate = useNavigate();
  const q = usePublic('announcements');
  const [cat, setCat] = useState<'all' | AnnouncementCategory>('all');
  const now = new Date();
  // Hide anything expired/scheduled even if the backend has not archived it yet
  const items = (q.data ?? [])
    .filter((a) => a.status === 'published' && new Date(a.publish_at) <= now && (!a.expires_at || new Date(a.expires_at) > now))
    .filter((a) => cat === 'all' || a.category === cat)
    .sort((a, b) => Number(b.important) - Number(a.important) || b.publish_at.localeCompare(a.publish_at));

  return (
    <div className="fade-in">
      <PageTitle icon={<Megaphone className="size-9" />} title={t('nav.announcements')} />
      <div className="mb-5">
        <Chips value={cat} onChange={setCat} options={[{ value: 'all', label: t('common.all') }, ...CATS.map((c) => ({ value: c, label: t(`ann.${c}`) }))]} />
      </div>
      {q.isError ? <ErrorState onRetry={() => q.refetch()} /> : q.isLoading ? <Spinner /> : items.length === 0 ? <Empty text={t('common.noResults')} /> : (
        <div className="grid grid-cols-2 gap-4">
          {items.map((a) => (
            <button key={a.id} onClick={() => navigate(`/announcements/${a.id}`)} className="press rounded-2xl bg-white p-6 text-left shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center gap-2">
                <Badge tone="cyan">{t(`ann.${a.category}`)}</Badge>
                {a.important && <Badge tone="amber"><Star className="size-4" /> {t('home.important')}</Badge>}
                <span className="ml-auto text-sm text-slate-500">{formatDateTime(a.publish_at, lang, false)}</span>
              </div>
              <Bi row={a} field="title" as="h3" className="mt-3 text-2xl font-bold text-navy-900" />
              <Bi row={a} field="summary" as="p" className="mt-1 text-lg text-slate-600" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnnouncementDetailPage() {
  const { id } = useParams();
  const { t, lang } = useLang();
  const q = usePublic('announcements');
  const files = usePublic('media_files');
  const a = q.data?.find((x) => x.id === id);
  if (q.isLoading) return <Spinner />;
  if (!a) return <Empty text={t('common.noResults')} />;
  const file = files.data?.find((f) => f.id === a.attachment_file_id);
  const url = file ? api.fileUrl(file) : null;
  return (
    <Card className="fade-in mx-auto max-w-5xl p-10">
      <div className="flex items-center gap-3">
        <Badge tone="cyan">{t(`ann.${a.category}`)}</Badge>
        <span className="text-slate-500">{formatDateTime(a.publish_at, lang)}</span>
        {a.expires_at && <span className="text-slate-500">· {t('common.deadline')}: {formatDateTime(a.expires_at, lang, false)}</span>}
      </div>
      <Bi row={a} field="title" as="h1" className="mt-4 text-4xl font-bold text-navy-900" />
      {a.cover_url && <img src={a.cover_url} alt="" className="mt-6 max-h-96 w-full rounded-2xl object-cover" />}
      <Bi row={a} field="body" as="div" className="mt-6 text-xl leading-relaxed text-slate-700" />
      <div className="mt-8 flex gap-4">
        {url && (
          <a href={url} target="_blank" rel="noreferrer">
            <Button size="lg" variant="accent"><Download className="size-6" /> {t('ann.attachment')}</Button>
          </a>
        )}
        {a.registration_url && (
          <a href={a.registration_url} target="_blank" rel="noreferrer">
            <Button size="lg"><ExternalLink className="size-6" /> {t('ann.register')}</Button>
          </a>
        )}
      </div>
    </Card>
  );
}
