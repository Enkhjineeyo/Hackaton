import { createContext, useContext, useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity, BookOpen, Building2, CalendarDays, ClipboardList, DoorOpen, FolderOpen, GraduationCap, Inbox, LayoutDashboard,
  LogOut, Mail, Megaphone, Monitor, Settings, Shield, Sparkles,
} from 'lucide-react';
import { api, isDevMode } from '@/data';
import { useLang } from '@/i18n';
import type { AdminUser } from '@/lib/types';
import { Button, Spinner, cn } from '@/components/ui';

const AdminCtx = createContext<AdminUser | null>(null);
export const useAdmin = () => useContext(AdminCtx)!;

/** Admin UI strings are bilingual too: L('Монгол', 'English') picks by the current language. */
export function useL() {
  const { lang } = useLang();
  return (mn: string, en: string) => (lang === 'en' ? en : mn);
}

const NAV = [
  { to: '/admin', icon: LayoutDashboard, mn: 'Хянах самбар', en: 'Dashboard', end: true },
  { to: '/admin/requests', icon: Inbox, mn: 'Оюутны хүсэлт', en: 'Student Requests' },
  { to: '/admin/forms', icon: ClipboardList, mn: 'Форм бүтээгч', en: 'Form Builder' },
  { to: '/admin/timetable', icon: CalendarDays, mn: 'Хичээлийн хуваарь', en: 'Timetable' },
  { to: '/admin/classrooms', icon: DoorOpen, mn: 'Анги танхим', en: 'Classrooms' },
  { to: '/admin/announcements', icon: Megaphone, mn: 'Зарлал', en: 'Announcements' },
  { to: '/admin/opportunities', icon: Sparkles, mn: 'Боломж, арга хэмжээ', en: 'Opportunities & Events' },
  { to: '/admin/instructors', icon: GraduationCap, mn: 'Багш нар', en: 'Instructors' },
  { to: '/admin/courses', icon: BookOpen, mn: 'Хичээлүүд', en: 'Courses' },
  { to: '/admin/department', icon: Building2, mn: 'Тэнхимийн мэдээлэл', en: 'Department Info' },
  { to: '/admin/files', icon: FolderOpen, mn: 'Файлын сан', en: 'File Manager' },
  { to: '/admin/emails', icon: Mail, mn: 'Имэйлийн бүртгэл', en: 'Email Log' },
  { to: '/admin/users', icon: Shield, mn: 'Хэрэглэгчид', en: 'User Management', superOnly: true },
  { to: '/admin/settings', icon: Settings, mn: 'Системийн тохиргоо', en: 'System Settings' },
  { to: '/admin/logs', icon: Activity, mn: 'Үйлдлийн бүртгэл', en: 'Activity Logs' },
];

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const L = useL();
  const { lang, setLang } = useLang();
  const me = useQuery({ queryKey: ['me'], queryFn: () => api.currentAdmin(), staleTime: 60_000 });

  if (me.isLoading) return <Spinner />;
  if (!me.data) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  const admin = me.data;

  const logout = async () => {
    await api.signOut();
    qc.clear();
    navigate('/admin/login');
  };

  return (
    <AdminCtx.Provider value={admin}>
      <div className="flex min-h-screen bg-slate-100">
        <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-navy-900 text-white">
          <div className="border-b border-white/10 p-5">
            <div className="text-lg font-black">ISMD <span className="text-accent">CONNECT</span></div>
            <div className="text-xs text-cyan-100/70">{L('Админ самбар', 'Admin dashboard')}</div>
          </div>
          <nav className="flex-1 overflow-y-auto p-2">
            {NAV.filter((n) => !n.superOnly || admin.role === 'super_admin').map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm', isActive ? 'bg-white/15 font-semibold text-white' : 'text-cyan-50/80 hover:bg-white/5')}
              >
                <n.icon className="size-4" /> {L(n.mn, n.en)}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-2 border-t border-white/10 p-3 text-sm">
            <a href="/" target="_blank" className="flex items-center gap-2 text-cyan-100/80 hover:text-white"><Monitor className="size-4" /> {L('Киоск нээх', 'Open kiosk')}</a>
            <div className="flex gap-1">
              {(['mn', 'en'] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} className={cn('rounded px-2 py-1 text-xs', lang === l ? 'bg-white text-navy-900' : 'text-white/70')}>{l.toUpperCase()}</button>
              ))}
            </div>
            <div className="truncate text-cyan-100/80">{admin.email}</div>
            <div className="text-xs text-accent">{admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}</div>
            <Button size="sm" variant="ghost" className="w-full justify-start text-white hover:bg-white/10" onClick={logout}>
              <LogOut className="size-4" /> {L('Гарах', 'Sign out')}
            </Button>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          {isDevMode && <div className="bg-amber-400 py-1 text-center text-xs font-bold text-amber-950">{L('DEV ГОРИМ — өгөгдөл энэ хөтөчид хадгалагдана, имэйл илгээгдэхгүй', 'DEV MODE — data stays in this browser, emails are not sent')}</div>}
          <main className="p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminCtx.Provider>
  );
}

export function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const L = useL();
  const [email, setEmail] = useState(isDevMode ? 'admin@demo.local' : '');
  const [password, setPassword] = useState(isDevMode ? 'demo1234' : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.currentAdmin().then((a) => a && navigate('/admin', { replace: true }));
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.signIn(email, password);
      await qc.invalidateQueries();
      navigate((location.state as { from?: string })?.from ?? '/admin', { replace: true });
    } catch (err) {
      setError((err as Error).message === 'not_admin' ? L('Энэ хэрэглэгч админ эрхгүй байна.', 'This account is not an administrator.') : L('Нэвтрэх нэр эсвэл нууц үг буруу.', 'Invalid email or password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-navy-900 p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <div className="text-2xl font-black text-navy-900">ISMD <span className="text-accent">CONNECT</span></div>
        <p className="mb-6 text-sm text-slate-500">{L('Админ нэвтрэх', 'Administrator sign in')}</p>
        <label className="text-sm font-semibold">{L('И-мэйл', 'Email')}</label>
        <input className="mb-3 mt-1 h-10 w-full rounded-lg border border-slate-300 px-3" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label className="text-sm font-semibold">{L('Нууц үг', 'Password')}</label>
        <input className="mb-4 mt-1 h-10 w-full rounded-lg border border-slate-300 px-3" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="mb-3 text-sm font-semibold text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{L('Нэвтрэх', 'Sign in')}</Button>
        {isDevMode && (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            DEV: admin@demo.local / demo1234 · superadmin@demo.local / demo1234
          </p>
        )}
      </form>
    </div>
  );
}

export function AdminTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <h1 className="text-2xl font-bold text-navy-900">{title}</h1>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
