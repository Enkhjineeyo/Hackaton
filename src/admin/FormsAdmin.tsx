import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Copy, Download, Eye, Inbox, Pencil, Plus, Trash2, X } from 'lucide-react';
import { FIELD_TYPES, type FieldType, type FormField } from '@shared/forms';
import { api } from '@/data';
import { useAdminList } from '@/data/hooks';
import type { Form, Row } from '@/lib/types';
import { Badge, Button, Card, Empty, Spinner, cn } from '@/components/ui';
import { DynamicForm } from '@/components/DynamicForm';
import { FORM_ICONS } from '@/components/icons';
import { downloadCsv, toCsv } from '@/lib/csv';
import { formatDateTime } from '@/lib/time';
import { useLang } from '@/i18n';
import { AdminTitle, useL } from './AdminLayout';
import { FieldInput, StatusPill, confirmDelete, type FieldDef } from './Crud';
import { ReqStatus } from './RequestsAdmin';

const TYPE_LABEL: Record<FieldType, [string, string]> = {
  short_text: ['Богино текст', 'Short text'], long_text: ['Урт текст', 'Long text'], email: ['И-мэйл', 'Email'], phone: ['Утас', 'Phone'],
  student_id: ['Оюутны код', 'Student ID'], select: ['Сонголт (нэг)', 'Dropdown'], radio: ['Олон сонголтоос нэг', 'Multiple choice'],
  checkboxes: ['Чагтлах (олон)', 'Checkboxes'], date: ['Огноо', 'Date'], time: ['Цаг', 'Time'], file: ['Файл', 'File upload'],
  consent: ['Зөвшөөрөл', 'Consent checkbox'], info: ['Мэдээллийн текст', 'Information text'], instructor_select: ['Багш сонгох', 'Instructor picker'],
  guideline_select: ['Удирдамж сонгох', 'Guideline picker'],
};

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `form-${Date.now().toString(36)}`;

export default function FormsAdmin() {
  const L = useL();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const forms = useAdminList('forms');
  const fields = useAdminList('form_fields');
  const requests = useAdminList('student_requests');

  const duplicate = async (f: Form) => {
    const { id: _i, created_at: _c, updated_at: _u, ...rest } = f;
    const copy = await api.upsert('forms', { ...rest, id: crypto.randomUUID(), slug: `${f.slug}-copy-${Date.now().toString(36)}`, title_mn: `${f.title_mn} (хуулбар)`, status: 'draft' });
    const ff = (fields.data ?? []).filter((x) => x.form_id === f.id).map((x) => ({ ...x, id: crypto.randomUUID(), form_id: copy.id }));
    await api.saveFormFields(copy.id, ff);
    qc.invalidateQueries();
  };
  const setStatus = async (f: Form, status: Form['status']) => {
    await api.upsert('forms', { id: f.id, status });
    qc.invalidateQueries();
  };
  const remove = async (f: Form) => {
    if (!confirmDelete(L)) return;
    try {
      await api.remove('forms', f.id);
    } catch {
      alert(L('Илгээлттэй формыг устгах боломжгүй. "Хаах" үйлдлийг ашиглана уу.', 'Forms with submissions cannot be deleted. Close it instead.'));
    }
    qc.invalidateQueries();
  };

  return (
    <div>
      <AdminTitle title={L('Форм бүтээгч', 'Form Builder')}>
        <Button onClick={() => navigate('/admin/forms/new')}><Plus className="size-4" /> {L('Шинэ форм', 'New form')}</Button>
      </AdminTitle>
      <Card className="overflow-hidden">
        {forms.isLoading ? <Spinner /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-3">{L('Нэр', 'Title')}</th><th>{L('Төрөл', 'Kind')}</th><th>{L('Төлөв', 'Status')}</th><th>{L('Илгээлт', 'Submissions')}</th><th>{L('Хугацаа', 'Window')}</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(forms.data ?? []).map((f) => {
                const count = (requests.data ?? []).filter((r) => r.form_id === f.id).length;
                return (
                  <tr key={f.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3"><b>{f.title_mn}</b><div className="text-xs text-slate-500">/{f.slug}</div></td>
                    <td><Badge className="text-xs">{f.kind}</Badge></td>
                    <td><StatusPill status={f.status} /></td>
                    <td>{count}{f.max_submissions ? ` / ${f.max_submissions}` : ''}</td>
                    <td className="text-xs text-slate-600">{f.opens_at || f.closes_at ? `${formatDateTime(f.opens_at, 'mn')} – ${formatDateTime(f.closes_at, 'mn')}` : '—'}</td>
                    <td className="px-2">
                      <div className="flex justify-end gap-1">
                        {f.status !== 'active' ? (
                          <Button size="sm" variant="accent" onClick={() => setStatus(f, 'active')}>{L('Нийтлэх', 'Publish')}</Button>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => setStatus(f, 'closed')}>{L('Хаах', 'Close')}</Button>
                        )}
                        <Button size="sm" variant="ghost" title={L('Илгээлтүүд', 'Submissions')} onClick={() => navigate(`/admin/forms/${f.id}/submissions`)}><Inbox className="size-4" /></Button>
                        <Button size="sm" variant="ghost" title={L('Засах', 'Edit')} onClick={() => navigate(`/admin/forms/${f.id}`)}><Pencil className="size-4" /></Button>
                        <Button size="sm" variant="ghost" title={L('Хуулбарлах', 'Duplicate')} onClick={() => duplicate(f)}><Copy className="size-4" /></Button>
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(f)}><Trash2 className="size-4" /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

const META: FieldDef[] = [
  { key: 'title_mn', mn: 'Гарчиг (МН)', en: 'Title (MN)', kind: 'text', required: true },
  { key: 'title_en', mn: 'Гарчиг (EN)', en: 'Title (EN)', kind: 'text' },
  { key: 'description_mn', mn: 'Тайлбар (МН)', en: 'Description (MN)', kind: 'text' },
  { key: 'description_en', mn: 'Тайлбар (EN)', en: 'Description (EN)', kind: 'text' },
  { key: 'slug', mn: 'URL нэр', en: 'Slug', kind: 'text', required: true },
  { key: 'status', mn: 'Төлөв', en: 'Status', kind: 'select', required: true, options: ['draft', 'active', 'closed'].map((v) => ({ value: v, label: v })) },
  { key: 'opens_at', mn: 'Хүлээн авч эхлэх', en: 'Submission start', kind: 'datetime' },
  { key: 'closes_at', mn: 'Эцсийн хугацаа', en: 'Submission deadline', kind: 'datetime' },
  { key: 'max_submissions', mn: 'Дээд тоо', en: 'Max submissions', kind: 'number' },
  { key: 'icon', mn: 'Дүрс', en: 'Icon', kind: 'select', options: Object.keys(FORM_ICONS).map((v) => ({ value: v, label: v })) },
  { key: 'success_message_mn', mn: 'Амжилтын мессеж (МН)', en: 'Success message (MN)', kind: 'text' },
  { key: 'success_message_en', mn: 'Амжилтын мессеж (EN)', en: 'Success message (EN)', kind: 'text' },
  { key: 'send_confirmation', mn: 'Оюутанд баталгаажуулах имэйл', en: 'Send confirmation email', kind: 'bool' },
  { key: 'show_on_home', mn: 'Нүүр хуудсанд харуулах', en: 'Show on kiosk home', kind: 'bool' },
];

export function FormBuilder() {
  const { id } = useParams();
  const L = useL();
  const { lang } = useLang();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const forms = useAdminList('forms');
  const allFields = useAdminList('form_fields');
  const instructors = useAdminList('instructors');
  const files = useAdminList('media_files');
  const isNew = id === 'new';
  const existing = forms.data?.find((f) => f.id === id);

  const [meta, setMeta] = useState<Partial<Form> | null>(null);
  const [fields, setFields] = useState<FormField[] | null>(null);
  const [notify, setNotify] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // initialise local state once data has loaded
  if (!meta && (isNew || existing)) {
    const m: Partial<Form> = isNew
      ? { id: crypto.randomUUID(), kind: 'custom', status: 'draft', title_mn: '', slug: '', send_confirmation: true, show_on_home: true, notify_emails: [], icon: 'ClipboardList' }
      : existing!;
    setMeta(m);
    setNotify((m.notify_emails ?? []).join(', '));
    setFields(isNew ? [] : (allFields.data ?? []).filter((f) => f.form_id === id).sort((a, b) => a.sort_order - b.sort_order));
  }
  const guidelineCats = useMemo(() => [...new Set((files.data ?? []).map((f) => f.category).filter((c) => c.startsWith('guideline')))], [files.data]);
  if (!meta || !fields) return <Spinner />;

  const addField = (type: FieldType) => {
    const n = fields.length + 1;
    const key = { email: 'email', student_id: 'student_id', consent: 'consent' }[type as string] && !fields.some((f) => f.key === type) ? type : `${type}_${n}`;
    setFields([...fields, {
      id: crypto.randomUUID(), form_id: meta.id!, key, type, label_mn: TYPE_LABEL[type][0], label_en: TYPE_LABEL[type][1], help_mn: null, help_en: null,
      required: type !== 'info', options: type === 'guideline_select' ? [{ value: 'guideline_competition', label_mn: '', label_en: null }] : ['select', 'radio', 'checkboxes'].includes(type) ? [{ value: 'option_1', label_mn: 'Сонголт 1', label_en: 'Option 1' }] : [],
      sort_order: n, max_length: null,
    }]);
  };
  const patch = (i: number, p: Partial<FormField>) => setFields(fields.map((f, j) => (j === i ? { ...f, ...p } : f)));
  const move = (i: number, d: number) => {
    const next = [...fields];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    setFields(next);
  };

  const save = async () => {
    setError('');
    const keys = fields.map((f) => f.key);
    if (!meta.title_mn?.trim()) return setError(L('Гарчиг оруулна уу', 'Title is required'));
    if (keys.some((k) => !/^[a-z][a-z0-9_]{0,39}$/.test(k))) return setError(L('Талбарын түлхүүр зөвхөн a-z, 0-9, _ байна', 'Field keys must be a-z, 0-9, _'));
    if (new Set(keys).size !== keys.length) return setError(L('Талбарын түлхүүр давхардсан', 'Duplicate field keys'));
    if (fields.some((f) => ['select', 'radio', 'checkboxes'].includes(f.type) && !f.options.length)) return setError(L('Сонголттой талбарт сонголт нэмнэ үү', 'Add options to choice fields'));
    if (meta.opens_at && meta.closes_at && meta.opens_at >= meta.closes_at) return setError(L('Эхлэх хугацаа дуусахаас өмнө байх ёстой', 'Start must be before deadline'));
    setSaving(true);
    try {
      const emails = (notify ?? '').split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
      const saved = await api.upsert('forms', { ...meta, slug: meta.slug || slugify(meta.title_en || meta.title_mn || ''), notify_emails: emails, max_submissions: meta.max_submissions || null });
      await api.saveFormFields(saved.id, fields.map((f, i) => ({ ...f, form_id: saved.id, sort_order: i })) as Row<'form_fields'>[]);
      await qc.invalidateQueries();
      navigate('/admin/forms');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const small = 'h-9 w-full rounded-md border border-slate-300 px-2 text-sm';
  return (
    <div>
      <AdminTitle title={isNew ? L('Шинэ форм', 'New form') : `${L('Форм засах', 'Edit form')}: ${meta.title_mn}`}>
        <Button variant="outline" onClick={() => setPreview(true)}><Eye className="size-4" /> {L('Урьдчилан харах', 'Preview')}</Button>
        <Button onClick={save} disabled={saving}>{L('Хадгалах', 'Save')}</Button>
      </AdminTitle>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid grid-cols-5 gap-6">
        <Card className="col-span-2 h-fit p-5">
          <h2 className="mb-3 font-bold">{L('Ерөнхий тохиргоо', 'Form settings')}</h2>
          <div className="grid grid-cols-2 gap-3">
            {META.map((f) => (
              <div key={f.key} className={f.kind === 'bool' ? 'col-span-2' : ''}>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">{L(f.mn, f.en)}</label>
                <FieldInput f={f} value={(meta as Record<string, unknown>)[f.key]} onChange={(v) => setMeta({ ...meta, [f.key]: v })} />
              </div>
            ))}
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">{L('Мэдэгдэл авах имэйлүүд (таслалаар)', 'Notification emails (comma separated)')}</label>
              <input className={small} value={notify ?? ''} onChange={(e) => setNotify(e.target.value)} placeholder="staff@ufe.edu.mn" />
            </div>
          </div>
        </Card>

        <div className="col-span-3 space-y-3">
          {fields.map((f, i) => (
            <Card key={f.id} className="p-4">
              <div className="mb-3 flex items-center gap-2">
                <Badge tone="navy" className="text-xs">{L(...TYPE_LABEL[f.type])}</Badge>
                <input className="h-8 w-44 rounded-md border border-slate-300 px-2 font-mono text-xs" value={f.key} onChange={(e) => patch(i, { key: e.target.value })} title="key" />
                {f.type !== 'info' && (
                  <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={f.required} onChange={(e) => patch(i, { required: e.target.checked })} /> {L('Заавал', 'Required')}</label>
                )}
                <div className="ml-auto flex gap-1">
                  <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="size-4" /></Button>
                  <Button size="sm" variant="ghost" disabled={i === fields.length - 1} onClick={() => move(i, 1)}><ArrowDown className="size-4" /></Button>
                  <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setFields(fields.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className={small} value={f.label_mn} onChange={(e) => patch(i, { label_mn: e.target.value })} placeholder="Нэр (МН)" />
                <input className={small} value={f.label_en ?? ''} onChange={(e) => patch(i, { label_en: e.target.value || null })} placeholder="Label (EN)" />
                {f.type !== 'info' && (
                  <>
                    <input className={small} value={f.help_mn ?? ''} onChange={(e) => patch(i, { help_mn: e.target.value || null })} placeholder="Тусламж (МН)" />
                    <input className={small} value={f.help_en ?? ''} onChange={(e) => patch(i, { help_en: e.target.value || null })} placeholder="Help (EN)" />
                  </>
                )}
              </div>
              {f.type === 'guideline_select' && (
                <div className="mt-2">
                  <label className="text-xs text-slate-500">{L('Удирдамжийн ангилал (зөвхөн батлагдсан файлууд харагдана)', 'Guideline category (approved files only)')}</label>
                  <select className={small} value={f.options[0]?.value} onChange={(e) => patch(i, { options: [{ value: e.target.value, label_mn: '', label_en: null }] })}>
                    {['guideline_internship', 'guideline_competition', 'guideline_event', ...guidelineCats].filter((v, k, a) => a.indexOf(v) === k).map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              )}
              {['select', 'radio', 'checkboxes'].includes(f.type) && (
                <div className="mt-3 space-y-1">
                  {f.options.map((o, k) => (
                    <div key={k} className="flex gap-1">
                      <input className={cn(small, 'w-32 font-mono text-xs')} value={o.value} onChange={(e) => patch(i, { options: f.options.map((x, j) => (j === k ? { ...x, value: e.target.value } : x)) })} />
                      <input className={small} value={o.label_mn} onChange={(e) => patch(i, { options: f.options.map((x, j) => (j === k ? { ...x, label_mn: e.target.value } : x)) })} placeholder="МН" />
                      <input className={small} value={o.label_en ?? ''} onChange={(e) => patch(i, { options: f.options.map((x, j) => (j === k ? { ...x, label_en: e.target.value || null } : x)) })} placeholder="EN" />
                      <Button size="sm" variant="ghost" onClick={() => patch(i, { options: f.options.filter((_, j) => j !== k) })}><X className="size-4" /></Button>
                    </div>
                  ))}
                  <Button size="sm" variant="outline" onClick={() => patch(i, { options: [...f.options, { value: `option_${f.options.length + 1}`, label_mn: '', label_en: null }] })}>
                    <Plus className="size-3" /> {L('Сонголт', 'Option')}
                  </Button>
                </div>
              )}
            </Card>
          ))}
          {fields.length === 0 && <Empty text={L('Доороос талбар нэмнэ үү', 'Add fields below')} />}
          <Card className="p-4">
            <div className="mb-2 text-xs font-semibold uppercase text-slate-500">{L('Талбар нэмэх', 'Add field')}</div>
            <div className="flex flex-wrap gap-2">
              {FIELD_TYPES.map((t) => <Button key={t} size="sm" variant="outline" onClick={() => addField(t)}><Plus className="size-3" /> {L(...TYPE_LABEL[t])}</Button>)}
            </div>
          </Card>
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-950/60 p-10" onClick={() => setPreview(false)}>
          <div className="w-full max-w-3xl rounded-2xl bg-slate-100 p-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-navy-900">{lang === 'en' ? meta.title_en || meta.title_mn : meta.title_mn}</h2>
              <button onClick={() => setPreview(false)}><X /></button>
            </div>
            <Card className="p-6">
              <DynamicForm fields={fields} instructors={(instructors.data ?? []).filter((i) => i.active)} guidelines={(files.data ?? []).filter((f) => f.public_approved && f.status === 'active')} preview />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

export function FormSubmissions() {
  const { id } = useParams();
  const L = useL();
  const { lang } = useLang();
  const navigate = useNavigate();
  const forms = useAdminList('forms');
  const fields = useAdminList('form_fields');
  const requests = useAdminList('student_requests');
  const form = forms.data?.find((f) => f.id === id);
  if (!form) return <Spinner />;
  const ff = (fields.data ?? []).filter((f) => f.form_id === id && f.type !== 'info').sort((a, b) => a.sort_order - b.sort_order);
  const rows = (requests.data ?? []).filter((r) => r.form_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const label = (f: FormField, v: unknown) => (f.type === 'select' || f.type === 'radio' ? f.options.find((o) => o.value === v)?.label_mn ?? v : Array.isArray(v) ? v.join(', ') : v);
  const exportCsv = () =>
    downloadCsv(`${form.slug}-submissions.csv`, toCsv(rows.map((r) => ({
      request_id: r.public_id, status: r.status, submitted: formatDateTime(r.created_at, 'en'),
      ...Object.fromEntries(ff.map((f) => [f.label_mn, label(f, r.data[f.key])])),
    }))));
  return (
    <div>
      <AdminTitle title={`${form.title_mn} — ${L('илгээлтүүд', 'submissions')} (${rows.length})`}>
        <Button variant="outline" onClick={exportCsv}><Download className="size-4" /> CSV / Excel</Button>
      </AdminTitle>
      <Card className="overflow-x-auto">
        {rows.length === 0 ? <Empty text={L('Илгээлт алга', 'No submissions')} /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-3 py-2">ID</th><th>{L('Төлөв', 'Status')}</th><th>{L('Огноо', 'Date')}</th>{ff.map((f) => <th key={f.id} className="px-2">{f.label_mn}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="cursor-pointer hover:bg-cyan-50" onClick={() => navigate(`/admin/requests/${r.id}`)}>
                  <td className="px-3 py-2 font-mono">{r.public_id}</td>
                  <td><ReqStatus s={r.status} /></td>
                  <td className="whitespace-nowrap">{formatDateTime(r.created_at, lang)}</td>
                  {ff.map((f) => <td key={f.id} className="max-w-48 truncate px-2">{String(label(f, r.data[f.key]) ?? '')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
