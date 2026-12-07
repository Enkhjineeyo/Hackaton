import { useState } from 'react';
import { Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import { z } from 'zod';
import { useAdminList, useRemove, useUpsert } from '@/data/hooks';
import type { Row, TableName } from '@/lib/types';
import { Badge, Button, Card, Empty, ErrorState, Spinner, cn } from '@/components/ui';
import { formatDateTime } from '@/lib/time';
import { useLang } from '@/i18n';
import { AdminTitle, useL } from './AdminLayout';

export type FieldKind = 'text' | 'textarea' | 'number' | 'bool' | 'select' | 'datetime' | 'date' | 'time' | 'email' | 'url' | 'ref';
export interface FieldDef {
  key: string;
  mn: string;
  en: string;
  kind: FieldKind;
  required?: boolean;
  options?: { value: string; label: string }[];
  ref?: { options: { value: string; label: string }[] };
  help?: string;
  wide?: boolean;
}
export interface ColumnDef<R> {
  mn: string;
  en: string;
  render: (r: R) => React.ReactNode;
}

const inputCls = 'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-cyan-100';

/** Server-independent validation of admin input with zod (the DB adds constraints + RLS on top). */
function schemaFor(fields: FieldDef[]) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of fields) {
    let s: z.ZodType;
    if (f.kind === 'bool') s = z.boolean();
    else if (f.kind === 'number') s = z.coerce.number().int();
    else if (f.kind === 'email') s = z.string().trim().email();
    else if (f.kind === 'url') s = z.string().trim().refine((v) => /^https?:\/\//.test(v) || v.startsWith('/') || v.startsWith('data:'), 'URL');
    else s = z.string().trim().min(1);
    shape[f.key] = f.required || f.kind === 'bool' ? s : s.optional().nullable().or(z.literal(''));
  }
  return z.object(shape);
}

export function FieldInput({ f, value, onChange }: { f: FieldDef; value: unknown; onChange: (v: unknown) => void }) {
  const v = value ?? '';
  switch (f.kind) {
    case 'textarea':
      return <textarea className={cn(inputCls, 'h-28 py-2')} value={String(v)} onChange={(e) => onChange(e.target.value)} />;
    case 'bool':
      return (
        <label className="flex h-10 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5 accent-cyan-600" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {f.help ?? ''}
        </label>
      );
    case 'select':
    case 'ref':
      return (
        <select className={inputCls} value={String(v)} onChange={(e) => onChange(e.target.value || null)}>
          {!f.required && <option value="">—</option>}
          {(f.options ?? f.ref?.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case 'datetime': {
      // stored as ISO UTC, edited as Asia/Ulaanbaatar local (UTC+8, no DST)
      const local = v ? new Date(new Date(String(v)).getTime() + 8 * 3_600_000).toISOString().slice(0, 16) : '';
      return <input type="datetime-local" className={inputCls} value={local} onChange={(e) => onChange(e.target.value ? new Date(e.target.value + ':00+08:00').toISOString() : null)} />;
    }
    default:
      return <input type={f.kind === 'number' ? 'number' : f.kind === 'date' ? 'date' : f.kind === 'time' ? 'time' : f.kind === 'email' ? 'email' : 'text'} className={inputCls} value={String(v)} onChange={(e) => onChange(e.target.value)} />;
  }
}

export function EditPanel<T extends TableName>({
  title, fields, initial, onClose, onSave, saving, extra,
}: {
  title: string;
  fields: FieldDef[];
  initial: Partial<Row<T>>;
  onClose: () => void;
  onSave: (row: Partial<Row<T>>) => Promise<unknown>;
  saving?: boolean;
  extra?: (row: Record<string, unknown>, set: (k: string, v: unknown) => void) => React.ReactNode;
}) {
  const L = useL();
  const [row, setRow] = useState<Record<string, unknown>>(initial as Record<string, unknown>);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const set = (k: string, v: unknown) => setRow((r) => ({ ...r, [k]: v }));

  const save = async () => {
    const res = schemaFor(fields).safeParse(row);
    if (!res.success) {
      const e: Record<string, string> = {};
      for (const issue of res.error.issues) e[String(issue.path[0])] = L('Буруу эсвэл хоосон байна', 'Invalid or empty');
      setErrors(e);
      return;
    }
    const clean: Record<string, unknown> = { ...row };
    for (const f of fields) if (clean[f.key] === '') clean[f.key] = null;
    for (const f of fields) if (f.kind === 'number' && clean[f.key] !== null && clean[f.key] !== undefined) clean[f.key] = Number(clean[f.key]);
    try {
      await onSave(clean as Partial<Row<T>>);
      onClose();
    } catch (e) {
      setServerError((e as Error).message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/40" onClick={onClose}>
      <div className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-navy-900">{title}</h2>
          <button onClick={onClose}><X className="size-5" /></button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.key} className={cn(f.wide || f.kind === 'textarea' ? 'col-span-2' : '')}>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-500">
                {L(f.mn, f.en)} {f.required && <span className="text-red-600">*</span>}
              </label>
              <FieldInput f={f} value={row[f.key]} onChange={(v) => set(f.key, v)} />
              {errors[f.key] && <p className="mt-1 text-xs text-red-600">{errors[f.key]}</p>}
            </div>
          ))}
        </div>
        {extra?.(row, set)}
        {serverError && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{serverError}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>{L('Болих', 'Cancel')}</Button>
          <Button onClick={save} disabled={saving}>{L('Хадгалах', 'Save')}</Button>
        </div>
      </div>
    </div>
  );
}

export function CrudPage<T extends TableName>({
  table, titleMn, titleEn, fields, columns, defaults, sort, filter, extra, canDuplicate,
}: {
  table: T;
  titleMn: string;
  titleEn: string;
  fields: FieldDef[];
  columns: ColumnDef<Row<T>>[];
  defaults: Partial<Row<T>>;
  sort?: (a: Row<T>, b: Row<T>) => number;
  filter?: (r: Row<T>) => boolean;
  extra?: (row: Record<string, unknown>, set: (k: string, v: unknown) => void) => React.ReactNode;
  canDuplicate?: boolean;
}) {
  const L = useL();
  const q = useAdminList(table);
  const upsert = useUpsert(table);
  const remove = useRemove(table);
  const [editing, setEditing] = useState<Partial<Row<T>> | null>(null);
  const rows = (q.data ?? []).filter(filter ?? (() => true)).sort(sort ?? (() => 0));

  return (
    <div>
      <AdminTitle title={L(titleMn, titleEn)}>
        <Button onClick={() => setEditing(defaults)}><Plus className="size-4" /> {L('Нэмэх', 'Add')}</Button>
      </AdminTitle>
      <Card className="overflow-hidden">
        {q.isError ? <ErrorState onRetry={() => q.refetch()} message={(q.error as Error).message} /> : q.isLoading ? <Spinner /> : rows.length === 0 ? <Empty text={L('Мэдээлэл алга', 'No records')} /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                {columns.map((c) => <th key={c.en} className="px-4 py-3">{L(c.mn, c.en)}</th>)}
                <th className="w-32" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  {columns.map((c) => <td key={c.en} className="px-4 py-3 align-top">{c.render(r)}</td>)}
                  <td className="px-2 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      {canDuplicate && (
                        <Button size="sm" variant="ghost" title={L('Хуулбарлах', 'Duplicate')} onClick={() => { const { id: _i, created_at: _c, updated_at: _u, ...rest } = r; setEditing(rest as Partial<Row<T>>); }}>
                          <Copy className="size-4" />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setEditing(r)}><Pencil className="size-4" /></Button>
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => confirmDelete(L) && remove.mutate(r.id)}><Trash2 className="size-4" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {editing && (
        <EditPanel<T>
          title={editing.id ? L('Засах', 'Edit') : L('Шинээр нэмэх', 'Create')}
          fields={fields}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(row) => upsert.mutateAsync(row)}
          saving={upsert.isPending}
          extra={extra}
        />
      )}
    </div>
  );
}

export function confirmDelete(L: (mn: string, en: string) => string) {
  return window.confirm(L('Устгахдаа итгэлтэй байна уу?', 'Delete this record?'));
}

export function StatusPill({ status }: { status: string }) {
  const tone = ({ published: 'green', active: 'green', draft: 'slate', archived: 'amber', closed: 'red' } as const)[status as 'draft'] ?? 'slate';
  return <Badge tone={tone} className="text-xs">{status}</Badge>;
}

export function DateCell({ iso }: { iso: string | null }) {
  const { lang } = useLang();
  return <span className="whitespace-nowrap text-slate-600">{formatDateTime(iso, lang)}</span>;
}
