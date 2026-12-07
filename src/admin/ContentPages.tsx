import { useState } from 'react';
import { Upload } from 'lucide-react';
import { api } from '@/data';
import { useAdminList } from '@/data/hooks';
import type { Row } from '@/lib/types';
import { Badge, Button } from '@/components/ui';
import { CrudPage, DateCell, StatusPill, type FieldDef } from './Crud';
import { useAdmin, useL } from './AdminLayout';

const bi = (key: string, mn: string, en: string, kind: 'text' | 'textarea' = 'text', required = true): FieldDef[] => [
  { key: `${key}_mn`, mn: `${mn} (МН)`, en: `${en} (MN)`, kind, required },
  { key: `${key}_en`, mn: `${mn} (EN)`, en: `${en} (EN)`, kind },
];
const opts = (values: string[]) => values.map((v) => ({ value: v, label: v }));
const nowIso = () => new Date().toISOString();

function useRefs() {
  const ins = useAdminList('instructors').data ?? [];
  const files = useAdminList('media_files').data ?? [];
  const forms = useAdminList('forms').data ?? [];
  return {
    instructors: ins.map((i) => ({ value: i.id, label: i.full_name_mn })),
    files: files.map((f) => ({ value: f.id, label: `${f.title_mn}${f.public_approved ? '' : ' (батлагдаагүй)'}` })),
    forms: forms.map((f) => ({ value: f.id, label: f.title_mn })),
  };
}

function EnMissing({ row, field }: { row: object; field: string }) {
  const r = row as Record<string, unknown>;
  return r[`${field}_en`] ? null : <Badge tone="amber" className="ml-1 text-[10px]">EN —</Badge>;
}

export function AnnouncementsAdmin() {
  const refs = useRefs();
  return (
    <CrudPage
      table="announcements"
      titleMn="Зарлал, мэдээ"
      titleEn="Announcements"
      canDuplicate
      defaults={{ category: 'department', status: 'draft', publish_at: nowIso(), important: false, title_mn: '', body_mn: '' }}
      sort={(a, b) => b.publish_at.localeCompare(a.publish_at)}
      fields={[
        { key: 'category', mn: 'Ангилал', en: 'Category', kind: 'select', required: true, options: opts(['department', 'academic', 'opportunity', 'scholarship', 'internship', 'competition', 'event', 'deadline', 'admin']) },
        { key: 'status', mn: 'Төлөв', en: 'Status', kind: 'select', required: true, options: opts(['draft', 'published', 'archived']) },
        ...bi('title', 'Гарчиг', 'Title'),
        ...bi('summary', 'Товч', 'Summary', 'text', false),
        ...bi('body', 'Агуулга', 'Content', 'textarea', true).map((f, i) => (i === 1 ? { ...f, required: false } : f)),
        { key: 'publish_at', mn: 'Нийтлэх огноо (УБ цаг)', en: 'Publish at (UB time)', kind: 'datetime', required: true },
        { key: 'expires_at', mn: 'Дуусах огноо', en: 'Expires at', kind: 'datetime' },
        { key: 'cover_url', mn: 'Нүүр зураг URL', en: 'Cover image URL', kind: 'url' },
        { key: 'attachment_file_id', mn: 'Хавсралт файл', en: 'Attachment', kind: 'ref', ref: { options: refs.files } },
        { key: 'registration_url', mn: 'Бүртгэлийн холбоос', en: 'Registration link', kind: 'url' },
        { key: 'important', mn: 'Чухал', en: 'Important', kind: 'bool', help: 'Нүүр хуудсанд дээр гаргах' },
      ]}
      columns={[
        { mn: 'Гарчиг', en: 'Title', render: (r) => <><b>{r.title_mn}</b><EnMissing row={r} field="title" /></> },
        { mn: 'Ангилал', en: 'Category', render: (r) => r.category },
        { mn: 'Төлөв', en: 'Status', render: (r) => <StatusPill status={r.expires_at && new Date(r.expires_at) < new Date() ? 'archived' : r.status} /> },
        { mn: 'Нийтлэх', en: 'Publish', render: (r) => <DateCell iso={r.publish_at} /> },
        { mn: 'Дуусах', en: 'Expires', render: (r) => <DateCell iso={r.expires_at} /> },
      ]}
    />
  );
}

export function OpportunitiesAdmin() {
  const refs = useRefs();
  return (
    <CrudPage
      table="opportunities"
      titleMn="Боломж, арга хэмжээ"
      titleEn="Opportunities & Events"
      canDuplicate
      defaults={{ type: 'internship', scope: 'domestic', status: 'draft', title_mn: '', description_mn: '' }}
      fields={[
        { key: 'type', mn: 'Төрөл', en: 'Type', kind: 'select', required: true, options: opts(['scholarship', 'internship', 'exchange', 'job', 'competition', 'hackathon', 'conference', 'seminar', 'workshop', 'event']) },
        { key: 'scope', mn: 'Хамрах хүрээ', en: 'Scope', kind: 'select', required: true, options: opts(['domestic', 'international']) },
        { key: 'status', mn: 'Төлөв', en: 'Status', kind: 'select', required: true, options: opts(['draft', 'published', 'archived']) },
        { key: 'organization', mn: 'Байгууллага', en: 'Organization', kind: 'text' },
        ...bi('title', 'Нэр', 'Title'),
        ...bi('description', 'Тайлбар', 'Description', 'textarea').map((f, i) => (i === 1 ? { ...f, required: false } : f)),
        ...bi('eligibility', 'Шалгуур', 'Eligibility', 'text', false),
        ...bi('funding', 'Санхүүжилт', 'Funding', 'text', false),
        ...bi('required_docs', 'Материал', 'Required docs', 'text', false),
        { key: 'deadline', mn: 'Эцсийн хугацаа', en: 'Deadline', kind: 'datetime' },
        { key: 'location', mn: 'Байршил', en: 'Location', kind: 'text' },
        { key: 'start_date', mn: 'Эхлэх', en: 'Start date', kind: 'date' },
        { key: 'end_date', mn: 'Дуусах', en: 'End date', kind: 'date' },
        { key: 'guideline_file_id', mn: 'Удирдамж (PDF)', en: 'Guideline PDF', kind: 'ref', ref: { options: refs.files } },
        { key: 'form_id', mn: 'Бүртгэлийн маягт', en: 'Application form', kind: 'ref', ref: { options: refs.forms } },
        { key: 'application_url', mn: 'Гадаад холбоос', en: 'Application link', kind: 'url' },
        { key: 'contact', mn: 'Холбоо барих', en: 'Contact', kind: 'text' },
      ]}
      columns={[
        { mn: 'Нэр', en: 'Title', render: (r) => <><b>{r.title_mn}</b><EnMissing row={r} field="title" /></> },
        { mn: 'Төрөл', en: 'Type', render: (r) => `${r.type} · ${r.scope}` },
        { mn: 'Төлөв', en: 'Status', render: (r) => <StatusPill status={r.status} /> },
        { mn: 'Эцсийн хугацаа', en: 'Deadline', render: (r) => <DateCell iso={r.deadline} /> },
      ]}
    />
  );
}

export function InstructorsAdmin() {
  return (
    <CrudPage
      table="instructors"
      titleMn="Багш, ажилтнууд"
      titleEn="Instructors & Staff"
      defaults={{ staff_type: 'academic', active: true, email_public: false, full_name_mn: '', title_mn: '' }}
      sort={(a, b) => a.full_name_mn.localeCompare(b.full_name_mn)}
      fields={[
        ...bi('full_name', 'Овог нэр', 'Full name'),
        ...bi('title', 'Албан тушаал, зэрэг', 'Position / title'),
        { key: 'staff_type', mn: 'Төрөл', en: 'Staff type', kind: 'select', required: true, options: opts(['head', 'academic', 'administrative']) },
        { key: 'active', mn: 'Идэвхтэй', en: 'Active', kind: 'bool' },
        ...bi('specialization', 'Мэргэшил', 'Specialization', 'text', false),
        ...bi('research', 'Судалгааны чиглэл', 'Research', 'text', false),
        ...bi('bio', 'Намтар', 'Biography', 'textarea', false),
        { key: 'office', mn: 'Өрөө', en: 'Office', kind: 'text' },
        { key: 'office_hours', mn: 'Цагийн хуваарь', en: 'Office hours', kind: 'text' },
        { key: 'email', mn: 'И-мэйл', en: 'Email', kind: 'email' },
        { key: 'email_public', mn: 'И-мэйлийг нийтэд харуулах', en: 'Show email publicly', kind: 'bool', help: 'Зөвшөөрөл авсан бол л чагтлана' },
        { key: 'photo_url', mn: 'Зургийн URL', en: 'Photo URL', kind: 'url', wide: true },
      ]}
      columns={[
        { mn: 'Нэр', en: 'Name', render: (r) => <><b>{r.full_name_mn}</b><EnMissing row={r} field="full_name" /></> },
        { mn: 'Албан тушаал', en: 'Title', render: (r) => r.title_mn },
        { mn: 'И-мэйл', en: 'Email', render: (r) => <>{r.email} {r.email && (r.email_public ? <Badge tone="green" className="text-[10px]">public</Badge> : <Badge className="text-[10px]">private</Badge>)}</> },
        { mn: 'Төлөв', en: 'Status', render: (r) => <StatusPill status={r.active ? 'active' : 'archived'} /> },
      ]}
    />
  );
}

export function CoursesAdmin() {
  const refs = useRefs();
  return (
    <CrudPage
      table="courses"
      titleMn="Хичээлүүд"
      titleEn="Courses"
      defaults={{ code: '', name_mn: '' }}
      sort={(a, b) => a.code.localeCompare(b.code)}
      fields={[
        { key: 'code', mn: 'Код', en: 'Code', kind: 'text', required: true },
        { key: 'instructor_id', mn: 'Багш', en: 'Instructor', kind: 'ref', ref: { options: refs.instructors } },
        ...bi('name', 'Нэр', 'Name'),
        ...bi('description', 'Тайлбар', 'Description', 'textarea', false),
        { key: 'level', mn: 'Түвшин', en: 'Level', kind: 'text' },
        { key: 'semester', mn: 'Улирал', en: 'Semester', kind: 'text' },
        { key: 'materials_url', mn: 'Материалын холбоос', en: 'Materials link', kind: 'url', wide: true },
      ]}
      columns={[
        { mn: 'Код', en: 'Code', render: (r) => <b>{r.code}</b> },
        { mn: 'Нэр', en: 'Name', render: (r) => <>{r.name_mn}<EnMissing row={r} field="name" /></> },
        { mn: 'Багш', en: 'Instructor', render: (r) => refs.instructors.find((i) => i.value === r.instructor_id)?.label ?? '—' },
      ]}
    />
  );
}

export function ClassroomsAdmin() {
  return (
    <CrudPage
      table="classrooms"
      titleMn="Анги танхим"
      titleEn="Classrooms"
      defaults={{ code: '', unavailable: false }}
      sort={(a, b) => a.code.localeCompare(b.code)}
      fields={[
        { key: 'code', mn: 'Дугаар', en: 'Room number', kind: 'text', required: true },
        { key: 'floor', mn: 'Давхар', en: 'Floor', kind: 'number' },
        ...bi('name', 'Нэр', 'Name', 'text', false),
        { key: 'capacity', mn: 'Суудал', en: 'Capacity', kind: 'number' },
        { key: 'unavailable', mn: 'Ашиглах боломжгүй', en: 'Mark unavailable', kind: 'bool', help: 'Засвар гэх мэт' },
        { key: 'unavailable_reason', mn: 'Шалтгаан', en: 'Reason', kind: 'text', wide: true },
      ]}
      columns={[
        { mn: 'Дугаар', en: 'Room', render: (r) => <b className="text-lg">{r.code}</b> },
        { mn: 'Нэр', en: 'Name', render: (r) => r.name_mn },
        { mn: 'Суудал', en: 'Capacity', render: (r) => r.capacity },
        { mn: 'Төлөв', en: 'Status', render: (r) => (r.unavailable ? <Badge tone="red">{r.unavailable_reason ?? 'unavailable'}</Badge> : <Badge tone="green">OK</Badge>) },
      ]}
    />
  );
}

export function DepartmentAdmin() {
  return (
    <CrudPage
      table="department_content"
      titleMn="Тэнхимийн мэдээлэл"
      titleEn="Department Information"
      defaults={{ section: 'about', published: false, sort_order: 0, title_mn: '', body_mn: '' }}
      sort={(a, b) => a.sort_order - b.sort_order}
      fields={[
        { key: 'section', mn: 'Хэсэг', en: 'Section', kind: 'select', required: true, options: opts(['about', 'history', 'vision', 'programs', 'structure', 'student_life', 'achievements', 'contact', 'location']) },
        { key: 'sort_order', mn: 'Дараалал', en: 'Order', kind: 'number' },
        ...bi('title', 'Гарчиг', 'Title'),
        ...bi('body', 'Агуулга', 'Content', 'textarea').map((f, i) => (i === 1 ? { ...f, required: false } : f)),
        { key: 'image_url', mn: 'Зургийн URL', en: 'Image URL', kind: 'url' },
        { key: 'published', mn: 'Нийтлэх', en: 'Published', kind: 'bool' },
      ]}
      columns={[
        { mn: 'Хэсэг', en: 'Section', render: (r) => r.section },
        { mn: 'Гарчиг', en: 'Title', render: (r) => <><b>{r.title_mn}</b><EnMissing row={r} field="title" /></> },
        { mn: 'Төлөв', en: 'Status', render: (r) => <StatusPill status={r.published ? 'published' : 'draft'} /> },
      ]}
    />
  );
}

function UploadBox({ set }: { set: (k: string, v: unknown) => void }) {
  const L = useL();
  const [state, setState] = useState('');
  return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-slate-300 p-4">
      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy-900">
        <Upload className="size-4" /> {L('Файл хуулах (PDF, Word, зураг)', 'Upload file (PDF, Word, image)')}
        <input
          type="file"
          className="hidden"
          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setState(L('Хуулж байна…', 'Uploading…'));
            try {
              const r = await api.uploadPublicFile(file);
              set('storage_path', r.storage_path || null);
              set('url', r.url);
              set('mime_type', file.type);
              setState(`✓ ${file.name}`);
            } catch (err) {
              setState(`✗ ${(err as Error).message}`);
            }
          }}
        />
      </label>
      {state && <p className="mt-2 text-sm text-slate-600">{state}</p>}
      <p className="mt-1 text-xs text-slate-500">{L('Файлыг солих бол шинээр хуулна. Зөвхөн "Нийтэд батлагдсан" файл киоск дээр харагдаж, имэйлээр илгээгдэнэ.', 'Upload again to replace. Only "publicly approved" files are shown on the kiosk and emailed.')}</p>
    </div>
  );
}

export function FilesAdmin() {
  return (
    <CrudPage
      table="media_files"
      titleMn="Файлын сан"
      titleEn="File Manager"
      defaults={{ category: 'other', status: 'active', public_approved: false, title_mn: '' }}
      fields={[
        ...bi('title', 'Гарчиг', 'Title'),
        { key: 'category', mn: 'Ангилал', en: 'Category', kind: 'select', required: true, options: opts(['guideline_internship', 'guideline_competition', 'guideline_event', 'poster', 'gallery', 'report', 'other']) },
        { key: 'status', mn: 'Төлөв', en: 'Status', kind: 'select', required: true, options: opts(['active', 'archived']) },
        { key: 'description', mn: 'Тайлбар', en: 'Description', kind: 'textarea' },
        { key: 'url', mn: 'Гадаад холбоос (эсвэл доор хуулна)', en: 'External link (or upload below)', kind: 'url', wide: true },
        { key: 'public_approved', mn: 'Нийтэд батлагдсан', en: 'Publicly approved', kind: 'bool', help: 'Киоск, имэйлд ашиглахыг зөвшөөрөх' },
      ]}
      extra={(_row, set) => <UploadBox set={set} />}
      columns={[
        { mn: 'Гарчиг', en: 'Title', render: (r: Row<'media_files'>) => <><b>{r.title_mn}</b><EnMissing row={r} field="title" /></> },
        { mn: 'Ангилал', en: 'Category', render: (r) => r.category },
        { mn: 'Батлагдсан', en: 'Approved', render: (r) => (r.public_approved ? <Badge tone="green">✓</Badge> : <Badge tone="amber">—</Badge>) },
        { mn: 'Төлөв', en: 'Status', render: (r) => <StatusPill status={r.status} /> },
        { mn: 'Огноо', en: 'Uploaded', render: (r) => <DateCell iso={r.created_at} /> },
        { mn: 'Файл', en: 'File', render: (r) => { const u = api.fileUrl(r); return u ? <a className="text-accent-dark underline" href={u} target="_blank" rel="noreferrer">open</a> : '—'; } },
      ]}
    />
  );
}

export function UsersAdmin() {
  const me = useAdmin();
  const L = useL();
  if (me.role !== 'super_admin') return <p>{L('Зөвхөн Super Admin', 'Super Admin only')}</p>;
  return (
    <div>
      <p className="mb-4 rounded-lg bg-cyan-50 p-3 text-sm text-cyan-900">
        {L(
          'Шинэ админ нэмэх: Supabase → Authentication → Users хэсэгт хэрэглэгч урьж, дараа нь энд тухайн хэрэглэгчийн ID-аар мөр нэмнэ (README-г үзнэ үү).',
          'To add an admin: invite the user in Supabase → Authentication → Users, then add a row here with their user ID (see README).',
        )}
      </p>
      <CrudPage
        table="admin_users"
        titleMn="Хэрэглэгчийн удирдлага"
        titleEn="User Management"
        defaults={{ role: 'admin', active: true, email: '', full_name: '' }}
        fields={[
          { key: 'id', mn: 'Auth хэрэглэгчийн ID', en: 'Auth user ID', kind: 'text', required: true, wide: true },
          { key: 'email', mn: 'И-мэйл', en: 'Email', kind: 'email', required: true },
          { key: 'full_name', mn: 'Нэр', en: 'Name', kind: 'text' },
          { key: 'role', mn: 'Эрх', en: 'Role', kind: 'select', required: true, options: opts(['super_admin', 'admin']) },
          { key: 'active', mn: 'Идэвхтэй', en: 'Active', kind: 'bool' },
        ]}
        columns={[
          { mn: 'И-мэйл', en: 'Email', render: (r) => <b>{r.email}</b> },
          { mn: 'Нэр', en: 'Name', render: (r) => r.full_name },
          { mn: 'Эрх', en: 'Role', render: (r) => <Badge tone={r.role === 'super_admin' ? 'navy' : 'cyan'}>{r.role}</Badge> },
          { mn: 'Төлөв', en: 'Status', render: (r) => <StatusPill status={r.active ? 'active' : 'archived'} /> },
        ]}
      />
    </div>
  );
}

export { Button };
