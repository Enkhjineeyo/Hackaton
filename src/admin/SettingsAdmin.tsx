import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, isDevMode } from '@/data';
import { resetDevDb } from '@/data/devApi';
import { useAdminList } from '@/data/hooks';
import type { SystemSettings } from '@/lib/types';
import { Badge, Button, Card, Spinner } from '@/components/ui';
import { formatDateTime } from '@/lib/time';
import { useLang } from '@/i18n';
import { AdminTitle, useAdmin, useL } from './AdminLayout';

export default function SettingsAdmin() {
  const L = useL();
  const { lang } = useLang();
  const me = useAdmin();
  const qc = useQueryClient();
  const q = useAdminList('system_settings');
  const [draft, setDraft] = useState<Partial<SystemSettings> | null>(null);
  const [msg, setMsg] = useState('');
  const s = q.data?.[0];
  if (!s) return <Spinner />;
  const d = draft ?? s;
  const canEdit = me.role === 'super_admin';

  const save = async () => {
    const w = Number(d.idle_warning_seconds);
    const r = Number(d.idle_reset_seconds);
    if (!(w >= 10 && r > w && r <= 900)) return setMsg(L('Анхааруулга ≥ 10 сек, reset > анхааруулга байх ёстой', 'Warning ≥ 10s and reset > warning'));
    try {
      await api.upsert('system_settings', { id: s.id, idle_warning_seconds: w, idle_reset_seconds: r, starting_soon_minutes: Number(d.starting_soon_minutes) });
      await qc.invalidateQueries();
      setDraft(null);
      setMsg(L('Хадгаллаа', 'Saved'));
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  const num = (k: keyof SystemSettings, mn: string, en: string) => (
    <label className="block">
      <span className="text-xs font-semibold uppercase text-slate-500">{L(mn, en)}</span>
      <input type="number" disabled={!canEdit} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3" value={String(d[k] ?? '')} onChange={(e) => setDraft({ ...d, [k]: e.target.value })} />
    </label>
  );
  return (
    <div className="max-w-3xl space-y-6">
      <AdminTitle title={L('Системийн тохиргоо', 'System Settings')} />
      <Card className="space-y-4 p-6">
        <h2 className="font-bold">{L('Киоскийн идэвхгүй хугацаа', 'Kiosk idle timeout')}</h2>
        <div className="grid grid-cols-3 gap-4">
          {num('idle_warning_seconds', 'Анхааруулга (сек)', 'Warning after (s)')}
          {num('idle_reset_seconds', 'Цэвэрлэх (сек)', 'Reset after (s)')}
          {num('starting_soon_minutes', '"Удахгүй эхэлнэ" (мин)', '"Starting soon" (min)')}
        </div>
        {canEdit ? <Button onClick={save}>{L('Хадгалах', 'Save')}</Button> : <p className="text-sm text-slate-500">{L('Зөвхөн Super Admin өөрчилнө', 'Only Super Admin can change these')}</p>}
        {msg && <p className="text-sm">{msg}</p>}
      </Card>
      <Card className="space-y-2 p-6 text-sm">
        <h2 className="font-bold">{L('Холболтын төлөв', 'Integrations')}</h2>
        <div>Backend: {isDevMode ? <Badge tone="amber">DEV (browser)</Badge> : <Badge tone="green">Supabase</Badge>}</div>
        <div>{L('Хуваарь сүүлд шинэчилсэн', 'Timetable last updated')}: {formatDateTime(s.schedule_updated_at, lang)}</div>
        <div>{L('Их сургуулийн хуваарийн API', 'University timetable API')}: <Badge>{L('Холбогдоогүй — албан ёсны зөвшөөрөл шаардлагатай', 'Not connected — needs official approval')}</Badge></div>
      </Card>
      {isDevMode && (
        <Card className="p-6">
          <h2 className="font-bold">DEV</h2>
          <p className="mb-3 text-sm text-slate-600">{L('Демо өгөгдлийг анхны байдалд нь оруулах', 'Reset demo data to the seed')}</p>
          <Button variant="danger" onClick={() => { resetDevDb(); location.reload(); }}>{L('Демо өгөгдлийг сэргээх', 'Reset demo data')}</Button>
        </Card>
      )}
    </div>
  );
}

export function LogsAdmin() {
  const L = useL();
  const { lang } = useLang();
  const q = useAdminList('audit_logs');
  const rows = [...(q.data ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 300);
  return (
    <div>
      <AdminTitle title={L('Үйлдлийн бүртгэл', 'Activity Logs')} />
      <Card className="overflow-hidden">
        {q.isLoading ? <Spinner /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-3">{L('Огноо', 'Time')}</th><th>{L('Хэрэглэгч', 'Actor')}</th><th>{L('Үйлдэл', 'Action')}</th><th>{L('Хүснэгт', 'Table')}</th><th>{L('Дэлгэрэнгүй', 'Details')}</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-4 py-2 text-slate-600">{formatDateTime(l.created_at, lang)}</td>
                  <td>{l.actor_email ?? L('Систем / киоск', 'System / kiosk')}</td>
                  <td><Badge className="text-xs">{l.action}</Badge></td>
                  <td>{l.table_name}</td>
                  <td className="font-mono text-xs text-slate-500">{l.details ? JSON.stringify(l.details) : l.record_id?.slice(0, 8)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
