import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, Mail, RefreshCw, Search, Send } from 'lucide-react';
import { STATUS_LABELS } from '@shared/email';
import { api } from '@/data';
import { useAdminList } from '@/data/hooks';
import { REQUEST_STATUSES, type EmailLog, type RequestStatus, type StudentRequest } from '@/lib/types';
import { Badge, Button, Card, Empty, Spinner, cn } from '@/components/ui';
import { downloadCsv, toCsv } from '@/lib/csv';
import { formatDateTime, localParts } from '@/lib/time';
import { useLang } from '@/i18n';
import { AdminTitle, useAdmin, useL } from './AdminLayout';

export const STATUS_TONE: Record<RequestStatus, 'cyan' | 'amber' | 'green' | 'red' | 'slate' | 'navy'> = {
  new: 'cyan', under_review: 'amber', approved: 'green', rejected: 'red', completed: 'navy', cancelled: 'slate',
};
export function ReqStatus({ s }: { s: RequestStatus }) {
  const { lang } = useLang();
  return <Badge tone={STATUS_TONE[s]} className="text-xs">{STATUS_LABELS[s][lang === 'en' ? 1 : 0]}</Badge>;
}
export function EmailStatus({ s }: { s: EmailLog['status'] }) {
  const tone = ({ sent: 'green', failed: 'red', queued: 'slate', not_sent_dev_mode: 'amber' } as const)[s];
  return <Badge tone={tone} className="text-xs">{s}</Badge>;
}

const inputCls = 'h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm';

export default function RequestsAdmin() {
  const L = useL();
  const { lang } = useLang();
  const navigate = useNavigate();
  const requests = useAdminList('student_requests');
  const forms = useAdminList('forms');
  const [q, setQ] = useState('');
  const [form, setForm] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const rows = useMemo(
    () =>
      (requests.data ?? [])
        .filter((r) => !q || `${r.public_id} ${r.student_name} ${r.student_code} ${r.email}`.toLowerCase().includes(q.toLowerCase()))
        .filter((r) => !form || r.form_id === form)
        .filter((r) => !status || r.status === status)
        .filter((r) => !from || localParts(new Date(r.created_at)).date >= from)
        .filter((r) => !to || localParts(new Date(r.created_at)).date <= to)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [requests.data, q, form, status, from, to],
  );
  const formName = (id: string) => forms.data?.find((f) => f.id === id)?.title_mn ?? '—';

  const exportCsv = () =>
    downloadCsv(
      `ismd-requests-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(rows.map((r) => ({ request_id: r.public_id, form: formName(r.form_id), status: r.status, name: r.student_name, student_id: r.student_code, email: r.email, created: formatDateTime(r.created_at, 'en'), ...r.data }))),
    );

  return (
    <div>
      <AdminTitle title={L('Оюутны хүсэлт', 'Student Requests')}>
        <Button variant="outline" onClick={exportCsv}><Download className="size-4" /> CSV / Excel</Button>
      </AdminTitle>
      <Card className="mb-4 flex flex-wrap items-center gap-3 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input className={cn(inputCls, 'w-72 pl-9')} placeholder={L('Нэр, ID, код, и-мэйл…', 'Name, request ID, email…')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={inputCls} value={form} onChange={(e) => setForm(e.target.value)}>
          <option value="">{L('Бүх ангилал', 'All categories')}</option>
          {forms.data?.map((f) => <option key={f.id} value={f.id}>{f.title_mn}</option>)}
        </select>
        <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">{L('Бүх төлөв', 'All statuses')}</option>
          {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s][lang === 'en' ? 1 : 0]}</option>)}
        </select>
        <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
        <span>–</span>
        <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
        <span className="ml-auto text-sm text-slate-500">{rows.length}</span>
      </Card>
      <Card className="overflow-hidden">
        {requests.isLoading ? <Spinner /> : rows.length === 0 ? <Empty text={L('Хүсэлт алга', 'No requests')} /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-3">ID</th><th>{L('Ангилал', 'Category')}</th><th>{L('Оюутан', 'Student')}</th><th>{L('Төлөв', 'Status')}</th><th>{L('Огноо', 'Date')}</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="cursor-pointer hover:bg-cyan-50" onClick={() => navigate(`/admin/requests/${r.id}`)}>
                  <td className="px-4 py-3 font-mono font-semibold">{r.public_id}</td>
                  <td>{formName(r.form_id)}</td>
                  <td>{r.student_name}<div className="text-xs text-slate-500">{r.student_code} · {r.email}</div></td>
                  <td><ReqStatus s={r.status} /></td>
                  <td className="text-slate-600">{formatDateTime(r.created_at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

export function RequestDetail() {
  const { id } = useParams();
  const L = useL();
  const { lang } = useLang();
  const me = useAdmin();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const requests = useAdminList('student_requests');
  const forms = useAdminList('forms');
  const fields = useAdminList('form_fields');
  const history = useAdminList('request_status_history');
  const notes = useAdminList('request_notes');
  const emails = useAdminList('email_logs');
  const admins = useAdminList('admin_users');
  const instructors = useAdminList('instructors');
  const files = useAdminList('media_files');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [info, setInfo] = useState('');

  const r = requests.data?.find((x) => x.id === id);
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin'] });
  const update = useMutation({ mutationFn: (patch: Partial<StudentRequest>) => api.upsert('student_requests', { id: r!.id, ...patch }), onSuccess: invalidate });
  const addNote = useMutation({ mutationFn: () => api.upsert('request_notes', { request_id: r!.id, body: note, author_id: me.id }), onSuccess: () => { setNote(''); invalidate(); } });
  const retry = useMutation({ mutationFn: (logId: string) => api.retryEmail(logId), onSuccess: invalidate });
  const statusMail = useMutation({
    mutationFn: () => api.sendStatusEmail(r!, message),
    onSuccess: (log) => { setMessage(''); setInfo(log.status === 'sent' ? L('Имэйл илгээгдлээ', 'Email sent') : `${L('Имэйл илгээгдээгүй', 'Email not sent')}: ${log.status}`); invalidate(); },
  });

  if (requests.isLoading) return <Spinner />;
  if (!r) return <Empty text="Not found" />;
  const form = forms.data?.find((f) => f.id === r.form_id);
  const formFields = (fields.data ?? []).filter((f) => f.form_id === r.form_id).sort((a, b) => a.sort_order - b.sort_order);
  const display = (key: string, v: unknown) => {
    const f = formFields.find((x) => x.key === key);
    if (!f) return String(v);
    if (f.type === 'instructor_select') return instructors.data?.find((i) => i.id === v)?.full_name_mn ?? String(v);
    if (f.type === 'guideline_select') return files.data?.find((x) => x.id === v)?.title_mn ?? String(v);
    if (f.type === 'select' || f.type === 'radio') return f.options.find((o) => o.value === v)?.label_mn ?? String(v);
    if (f.type === 'consent') return v ? '✓' : '—';
    if (Array.isArray(v)) return v.map((x) => f.options.find((o) => o.value === x)?.label_mn ?? x).join(', ');
    return String(v);
  };
  const openAttachment = async (path: string) => {
    const url = await api.requestAttachmentUrl(path);
    if (url) window.open(url, '_blank');
    else setInfo(L('DEV горимд хавсралт хадгалагддаггүй', 'Attachments are not stored in dev mode'));
  };

  return (
    <div>
      <button onClick={() => navigate('/admin/requests')} className="mb-3 flex items-center gap-1 text-sm text-slate-500"><ArrowLeft className="size-4" /> {L('Буцах', 'Back')}</button>
      <AdminTitle title={`${r.public_id} · ${form?.title_mn ?? ''}`}><ReqStatus s={r.status} /></AdminTitle>
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <Card className="p-6">
            <h2 className="mb-3 font-bold">{L('Илгээсэн мэдээлэл', 'Submitted data')}</h2>
            <dl className="grid grid-cols-3 gap-x-4 gap-y-2 text-sm">
              {Object.entries(r.data).map(([k, v]) => {
                const f = formFields.find((x) => x.key === k);
                return (
                  <div key={k} className="contents">
                    <dt className="text-slate-500">{f?.label_mn ?? k}</dt>
                    <dd className="col-span-2 whitespace-pre-wrap">
                      {f?.type === 'file' && typeof v === 'string' ? <button className="text-accent-dark underline" onClick={() => openAttachment(v)}>{v.split('/').pop()}</button> : display(k, v)}
                    </dd>
                  </div>
                );
              })}
              <dt className="text-slate-500">{L('Илгээсэн', 'Submitted')}</dt>
              <dd className="col-span-2">{formatDateTime(r.created_at, lang)} · {r.lang.toUpperCase()}</dd>
            </dl>
          </Card>

          <Card className="p-6">
            <h2 className="mb-3 font-bold">{L('Дотоод тэмдэглэл', 'Internal notes')}</h2>
            <div className="space-y-2">
              {(notes.data ?? []).filter((n) => n.request_id === r.id).map((n) => (
                <div key={n.id} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <div className="whitespace-pre-wrap">{n.body}</div>
                  <div className="mt-1 text-xs text-slate-500">{admins.data?.find((a) => a.id === n.author_id)?.email ?? ''} · {formatDateTime(n.created_at, lang)}</div>
                </div>
              ))}
            </div>
            <textarea className="mt-3 h-20 w-full rounded-lg border border-slate-300 p-2 text-sm" value={note} onChange={(e) => setNote(e.target.value)} placeholder={L('Зөвхөн ажилтнуудад харагдана', 'Visible to staff only')} />
            <Button size="sm" className="mt-2" disabled={!note.trim() || addNote.isPending} onClick={() => addNote.mutate()}>{L('Тэмдэглэл нэмэх', 'Add note')}</Button>
          </Card>

          <Card className="p-6">
            <h2 className="mb-3 flex items-center gap-2 font-bold"><Mail className="size-4" /> {L('Имэйл', 'Emails')}</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-100">
                {(emails.data ?? []).filter((e) => e.request_id === r.id).map((e) => (
                  <tr key={e.id}>
                    <td className="py-2">{e.template}</td>
                    <td>{e.to_email}</td>
                    <td><EmailStatus s={e.status} /> {e.attempts > 1 && <span className="text-xs text-slate-500">×{e.attempts}</span>}</td>
                    <td className="text-xs text-red-600">{e.status !== 'sent' && e.error}</td>
                    <td className="text-right">
                      {e.status !== 'sent' && (
                        <Button size="sm" variant="outline" disabled={retry.isPending} onClick={() => retry.mutate(e.id)}><RefreshCw className="size-3" /> {L('Дахин', 'Retry')}</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 border-t pt-4">
              <label className="text-xs font-semibold uppercase text-slate-500">{L('Оюутанд төлөвийн мэдэгдэл илгээх', 'Send status update to student')}</label>
              <textarea className="mt-1 h-20 w-full rounded-lg border border-slate-300 p-2 text-sm" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={L('Нэмэлт мессеж (заавал биш)', 'Optional message')} />
              <Button size="sm" className="mt-2" disabled={!r.email || statusMail.isPending} onClick={() => statusMail.mutate()}><Send className="size-3" /> {L('Илгээх', 'Send')}</Button>
              {info && <span className="ml-3 text-sm text-slate-600">{info}</span>}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-3 font-bold">{L('Төлөв өөрчлөх', 'Change status')}</h2>
            <div className="grid grid-cols-2 gap-2">
              {REQUEST_STATUSES.map((s) => (
                <Button key={s} size="sm" variant={r.status === s ? 'primary' : 'outline'} disabled={update.isPending || r.status === s} onClick={() => update.mutate({ status: s })}>
                  {STATUS_LABELS[s][lang === 'en' ? 1 : 0]}
                </Button>
              ))}
            </div>
            <label className="mt-4 block text-xs font-semibold uppercase text-slate-500">{L('Хариуцагч', 'Assigned to')}</label>
            <select className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-2 text-sm" value={r.assigned_to ?? ''} onChange={(e) => update.mutate({ assigned_to: e.target.value || null })}>
              <option value="">—</option>
              {admins.data?.map((a) => <option key={a.id} value={a.id}>{a.full_name || a.email}</option>)}
            </select>
            {update.isError && <p className="mt-2 text-sm text-red-600">{(update.error as Error).message}</p>}
          </Card>
          <Card className="p-6">
            <h2 className="mb-3 font-bold">{L('Түүх', 'History')}</h2>
            <ol className="space-y-3 border-l-2 border-slate-200 pl-4 text-sm">
              {(history.data ?? []).filter((h) => h.request_id === r.id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((h) => (
                <li key={h.id}>
                  <div>{h.from_status ? `${h.from_status} → ` : ''}<b>{h.to_status}</b></div>
                  <div className="text-xs text-slate-500">{formatDateTime(h.created_at, lang)} · {admins.data?.find((a) => a.id === h.changed_by)?.email ?? L('Киоск', 'Kiosk')}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function EmailLogsAdmin() {
  const L = useL();
  const { lang } = useLang();
  const emails = useAdminList('email_logs');
  const qc = useQueryClient();
  const retry = useMutation({ mutationFn: (id: string) => api.retryEmail(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }) });
  const rows = [...(emails.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <div>
      <AdminTitle title={L('Имэйлийн бүртгэл', 'Email Log')} />
      <p className="mb-4 rounded-lg bg-cyan-50 p-3 text-sm text-cyan-900">
        {L('Имэйлийг Supabase Edge Function → Resend-ээр илгээнэ. Түлхүүрүүд (RESEND_API_KEY, EMAIL_FROM, ADMIN_NOTIFY_EMAIL) зөвхөн серверт хадгалагдана: `supabase secrets set`.', 'Emails are sent by a Supabase Edge Function via Resend. Keys (RESEND_API_KEY, EMAIL_FROM, ADMIN_NOTIFY_EMAIL) live only on the server: `supabase secrets set`.')}
      </p>
      <Card className="overflow-hidden">
        {emails.isLoading ? <Spinner /> : rows.length === 0 ? <Empty text={L('Имэйл алга', 'No emails yet')} /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-3">{L('Огноо', 'Date')}</th><th>{L('Хүлээн авагч', 'To')}</th><th>{L('Гарчиг', 'Subject')}</th><th>{L('Төлөв', 'Status')}</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((e) => (
                <tr key={e.id}>
                  <td className="whitespace-nowrap px-4 py-2 text-slate-600">{formatDateTime(e.created_at, lang)}</td>
                  <td>{e.to_email}</td>
                  <td className="max-w-md truncate">{e.subject}</td>
                  <td><EmailStatus s={e.status} /><div className="text-xs text-red-600">{e.status !== 'sent' && e.error}</div></td>
                  <td className="pr-3 text-right">{e.status !== 'sent' && <Button size="sm" variant="outline" onClick={() => retry.mutate(e.id)}><RefreshCw className="size-3" /></Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
