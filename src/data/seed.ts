/**
 * DEMO SEED DATA — clearly fictional. Names, rooms and texts are placeholders
 * to be replaced with official department data before production use.
 * Used by dev mode (in-browser DB) and by `npm run seed:sql` (supabase/seed.sql).
 */
import type { FormField } from '@shared/forms';
import type { Tables } from '@/lib/types';

type SeedRow<T extends keyof Tables> = Omit<Tables[T], 'created_at' | 'updated_at'>;
export type Seed = { [K in keyof Tables]?: SeedRow<K>[] };

const id = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const ID = {
  instructor: (n: number) => id('10000000', n),
  course: (n: number) => id('20000000', n),
  room: (n: number) => id('30000000', n),
  sched: (n: number) => id('40000000', n),
  ann: (n: number) => id('50000000', n),
  opp: (n: number) => id('60000000', n),
  file: (n: number) => id('70000000', n),
  form: (n: number) => id('80000000', n),
  field: (n: number) => id('90000000', n),
  dept: (n: number) => id('a0000000', n),
  exc: (n: number) => id('b0000000', n),
};

function iso(d: Date) {
  return d.toISOString();
}
function addDays(base: Date, days: number) {
  return new Date(base.getTime() + days * 86_400_000);
}

export function buildSeed(now = new Date()): Seed {
  const instructors: SeedRow<'instructors'>[] = [
    ['Б. Болд (Демо)', 'B. Bold (Demo)', 'Тэнхимийн эрхлэгч, доктор (Ph.D)', 'Head of Department, Ph.D', 'head', 'Мэдээллийн систем', 'Information Systems', 'b.bold.demo@example.com', true],
    ['Д. Сарнай (Демо)', 'D. Sarnai (Demo)', 'Дэд профессор', 'Associate Professor', 'academic', 'Өгөгдлийн сан, BI', 'Databases, BI', 'sarnai.demo@example.com', true],
    ['Г. Тэмүүлэн (Демо)', 'G. Temuulen (Demo)', 'Ахлах багш', 'Senior Lecturer', 'academic', 'Програм хангамжийн инженерчлэл', 'Software Engineering', 'temuulen.demo@example.com', false],
    ['Н. Номин (Демо)', null, 'Багш', 'Lecturer', 'academic', 'Кибер аюулгүй байдал', 'Cyber Security', 'nomin.demo@example.com', true],
    ['Э. Анар (Демо)', 'E. Anar (Demo)', 'Багш', 'Lecturer', 'academic', 'Бизнес процесс, ERP', 'Business Process, ERP', 'anar.demo@example.com', true],
    ['С. Отгон (Демо)', 'S. Otgon (Demo)', 'Тэнхимийн арга зүйч', 'Department Coordinator', 'administrative', null, null, 'otgon.demo@example.com', true],
  ].map(([mn, en, tmn, ten, st, smn, sen, email, pub], i) => ({
    id: ID.instructor(i + 1),
    full_name_mn: mn as string,
    full_name_en: en as string | null,
    title_mn: tmn as string,
    title_en: ten as string,
    staff_type: st as 'head' | 'academic' | 'administrative',
    specialization_mn: smn as string | null,
    specialization_en: sen as string | null,
    bio_mn: 'Энэ бол демо намтар. Тэнхимийн албан ёсны мэдээллээр солино.',
    bio_en: i === 3 ? null : 'This is a demo biography to be replaced with official information.',
    research_mn: smn as string | null,
    research_en: sen as string | null,
    office: `${300 + i + 10} тоот`,
    office_hours: i % 2 ? 'Мя, Ба 14:00–16:00' : 'Да, Лх 10:00–12:00',
    email: email as string,
    email_public: pub as boolean,
    photo_url: null,
    active: true,
  }));

  const courseDefs: [string, string, string, number][] = [
    ['ISM201', 'Өгөгдлийн сангийн систем', 'Database Systems', 2],
    ['ISM305', 'Мэдээллийн системийн шинжилгээ', 'Information Systems Analysis', 1],
    ['ISM310', 'Веб програмчлал', 'Web Programming', 3],
    ['ISM320', 'Мэдээллийн аюулгүй байдал', 'Information Security', 4],
    ['ISM330', 'ERP систем', 'ERP Systems', 5],
    ['ISM410', 'Бизнес оюун ухаан', 'Business Intelligence', 2],
    ['ISM215', 'Програмчлалын үндэс', 'Fundamentals of Programming', 3],
  ];
  const courses: SeedRow<'courses'>[] = courseDefs.map(([code, mn, en, ins], i) => ({
    id: ID.course(i + 1),
    code,
    name_mn: mn,
    name_en: en,
    description_mn: `${mn} хичээлийн демо тайлбар.`,
    description_en: `Demo description for ${en}.`,
    level: code[3] === '4' ? 'Бакалавр 4' : code[3] === '3' ? 'Бакалавр 3' : 'Бакалавр 2',
    semester: '2026 Намар',
    instructor_id: ID.instructor(ins),
    materials_url: null,
  }));

  const classrooms: SeedRow<'classrooms'>[] = ['301', '302', '303', '304', '305', '306'].map((code, i) => ({
    id: ID.room(i + 1),
    code,
    name_mn: i === 4 ? 'Компьютерийн лаборатори' : 'Лекцийн танхим',
    name_en: i === 4 ? 'Computer Lab' : 'Lecture Room',
    floor: 3,
    capacity: i === 4 ? 30 : 60,
    unavailable: i === 5,
    unavailable_reason: i === 5 ? 'Засвартай (демо)' : null,
  }));

  // Class periods used by the demo timetable
  const P = [
    ['08:00', '09:30'], ['09:40', '11:10'], ['11:20', '12:50'], ['13:30', '15:00'], ['15:10', '16:40'], ['16:50', '18:20'],
  ];
  // [course#, room#, day, period#]
  const plan: [number, number, number, number][] = [
    [1, 1, 1, 1], [2, 2, 1, 2], [3, 5, 1, 3], [4, 3, 1, 4], [5, 1, 1, 5], [6, 4, 1, 2],
    [1, 2, 2, 2], [7, 5, 2, 1], [3, 5, 2, 4], [4, 1, 2, 3], [6, 3, 2, 5],
    [2, 1, 3, 1], [5, 2, 3, 3], [7, 5, 3, 2], [6, 4, 3, 4], [3, 3, 3, 6],
    [1, 3, 4, 2], [4, 2, 4, 1], [7, 5, 4, 3], [2, 4, 4, 5], [5, 1, 4, 4],
    [6, 1, 5, 2], [3, 5, 5, 1], [1, 2, 5, 3], [4, 4, 5, 4], [7, 3, 5, 5],
    [2, 1, 6, 2], [7, 5, 6, 3],
  ];
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  // current semester window around "now" so the demo timetable is always valid
  const validFrom = month >= 8 ? `${year}-09-01` : month <= 0 ? `${year - 1}-09-01` : `${year}-02-01`;
  const validTo = month >= 8 ? `${year + 1}-01-31` : month <= 0 ? `${year}-01-31` : `${year}-06-30`;
  const class_schedules: SeedRow<'class_schedules'>[] = plan.map(([c, r, d, p], i) => ({
    id: ID.sched(i + 1),
    course_id: ID.course(c),
    instructor_id: courses[c - 1].instructor_id,
    classroom_id: ID.room(r),
    day_of_week: d,
    start_time: P[p - 1][0],
    end_time: P[p - 1][1],
    valid_from: validFrom,
    valid_to: validTo,
  }));

  const media_files: SeedRow<'media_files'>[] = [
    { id: ID.file(1), title_mn: 'Мэргэжлийн дадлагын удирдамж (Демо)', title_en: 'Professional Internship Guideline (Demo)', category: 'guideline_internship', url: '/demo-docs/internship-guideline-demo.pdf' },
    { id: ID.file(2), title_mn: 'Үйлдвэрлэлийн дадлагын удирдамж (Демо)', title_en: 'Industrial Internship Guideline (Demo)', category: 'guideline_internship', url: '/demo-docs/internship-guideline-demo.pdf' },
    { id: ID.file(3), title_mn: 'ISMD Hackathon 2026 удирдамж (Демо)', title_en: 'ISMD Hackathon 2026 Guideline (Demo)', category: 'guideline_competition', url: '/demo-docs/competition-guideline-demo.pdf' },
    { id: ID.file(4), title_mn: 'Өгөгдлийн шинжилгээний олимпиад (Демо)', title_en: 'Data Analytics Olympiad (Demo)', category: 'guideline_competition', url: '/demo-docs/competition-guideline-demo.pdf' },
    { id: ID.file(5), title_mn: 'Батлагдаагүй ноорог баримт', title_en: 'Unapproved draft', category: 'guideline_competition', url: '/demo-docs/competition-guideline-demo.pdf', public_approved: false },
  ].map((f) => ({
    description: null, storage_path: null, mime_type: 'application/pdf', public_approved: true, status: 'active' as const, ...f,
  })) as SeedRow<'media_files'>[];

  const ann = (n: number, category: SeedRow<'announcements'>['category'], title_mn: string, title_en: string | null, summary_mn: string, summary_en: string | null, extra: Partial<SeedRow<'announcements'>> = {}): SeedRow<'announcements'> => ({
    id: ID.ann(n), category, title_mn, title_en, summary_mn, summary_en,
    body_mn: `${summary_mn}\n\nЭнэ бол демо зарлал. Тэнхимийн албан ёсны мэдээллээр солино уу.`,
    body_en: title_en ? `${summary_en}\n\nThis is a demo announcement.` : null,
    cover_url: null, attachment_file_id: null, registration_url: null,
    publish_at: iso(addDays(now, -n)), expires_at: iso(addDays(now, 30)), status: 'published', important: false, ...extra,
  });
  const announcements: SeedRow<'announcements'>[] = [
    ann(1, 'deadline', 'Улирлын шалгалтын хуваарь гарлаа', 'Final exam schedule released', 'Намрын улирлын шалгалт 12-р сарын 22-нд эхэлнэ.', 'Fall final exams start on December 22.', { important: true }),
    ann(2, 'competition', 'ISMD Hackathon 2026 бүртгэл эхэллээ', 'ISMD Hackathon 2026 registration open', '3 хүртэлх гишүүнтэй баг бүртгүүлнэ.', 'Teams of up to 3 members can register.', { attachment_file_id: ID.file(3) }),
    ann(3, 'internship', 'Мэргэжлийн дадлагын байгууллагын жагсаалт', null, '2026 оны дадлагын байгууллагын жагсаалт шинэчлэгдлээ.', null),
    ann(4, 'event', 'Салбарын мэргэжилтнүүдтэй уулзалт', 'Industry meetup', 'Баасан гарагт 16:00 цагт 301 тоотод.', 'Friday 16:00 in room 301.'),
    ann(5, 'department', 'Хуучирсан зарлал (архивлагдах ёстой)', 'Expired notice', 'Энэ зарлалын хугацаа дууссан.', 'This one is expired.', { expires_at: iso(addDays(now, -1)) }),
  ];

  const opportunities: SeedRow<'opportunities'>[] = [
    {
      id: ID.opp(1), type: 'internship', scope: 'domestic', title_mn: 'Өвлийн дадлагын хөтөлбөр (Демо)', title_en: 'Winter Internship Program (Demo)',
      organization: 'Демо Технологи ХХК', description_mn: 'Мэдээллийн системийн чиглэлээр 6 долоо хоногийн дадлага.', description_en: '6-week internship in information systems.',
      eligibility_mn: '3-4-р курсын оюутан', eligibility_en: '3rd-4th year students', funding_mn: 'Цалинтай', funding_en: 'Paid',
      required_docs_mn: 'CV, дүнгийн хуудас', required_docs_en: 'CV, transcript', deadline: iso(addDays(now, 5)), start_date: null, end_date: null,
      location: 'Улаанбаатар', guideline_file_id: ID.file(1), application_url: null, form_id: null, contact: 'otgon.demo@example.com', status: 'published',
    },
    {
      id: ID.opp(2), type: 'hackathon', scope: 'domestic', title_mn: 'ISMD Hackathon 2026', title_en: 'ISMD Hackathon 2026',
      organization: 'ISMD', description_mn: '48 цагийн хакатон.', description_en: '48-hour hackathon.', eligibility_mn: 'Бүх курс', eligibility_en: 'All years',
      funding_mn: 'Шагналын сан (демо)', funding_en: 'Prize pool (demo)', required_docs_mn: null, required_docs_en: null, deadline: iso(addDays(now, 14)),
      start_date: null, end_date: null, location: 'ISMD, 3 давхар', guideline_file_id: ID.file(3), application_url: null, form_id: ID.form(6), contact: null, status: 'published',
    },
    {
      id: ID.opp(3), type: 'scholarship', scope: 'international', title_mn: 'Солилцооны хөтөлбөрийн тэтгэлэг (Демо)', title_en: 'Exchange Scholarship (Demo)',
      organization: 'Демо их сургууль', description_mn: 'Бүрэн тэтгэлэгт нэг улирлын солилцоо.', description_en: 'Fully funded one-semester exchange.',
      eligibility_mn: 'GPA 3.2+', eligibility_en: 'GPA 3.2+', funding_mn: 'Бүрэн', funding_en: 'Fully funded', required_docs_mn: 'Англи хэлний оноо', required_docs_en: 'English score',
      deadline: iso(addDays(now, 40)), start_date: null, end_date: null, location: 'Гадаад', guideline_file_id: null, application_url: 'https://example.com', form_id: null, contact: null, status: 'published',
    },
    {
      id: ID.opp(4), type: 'competition', scope: 'domestic', title_mn: 'Өгөгдлийн шинжилгээний олимпиад (Демо)', title_en: 'Data Analytics Olympiad (Demo)',
      organization: 'Демо холбоо', description_mn: 'Оюутны багийн тэмцээн.', description_en: 'Student team competition.', eligibility_mn: null, eligibility_en: null,
      funding_mn: null, funding_en: null, required_docs_mn: null, required_docs_en: null, deadline: iso(addDays(now, -3)), start_date: null, end_date: null,
      location: null, guideline_file_id: ID.file(4), application_url: null, form_id: null, contact: null, status: 'published',
    },
  ];

  const dept: [SeedRow<'department_content'>['section'], string, string, string, string][] = [
    ['about', 'Тэнхимийн танилцуулга', 'About the Department', 'Мэдээллийн системийн менежментийн тэнхим (ISMD) нь СЭЗИС-ийн бүрэлдэхүүнд багтдаг. (Демо текст — албан ёсны мэдээллээр солино.)', 'The Information Systems Management Department (ISMD) is part of UFE. (Demo text — replace with official content.)'],
    ['vision', 'Алсын хараа, эрхэм зорилго', 'Vision & Mission', 'Демо: Бизнес ба технологийг холбосон мэргэжилтэн бэлтгэх.', 'Demo: Educating professionals who connect business and technology.'],
    ['programs', 'Хөтөлбөрүүд', 'Academic Programs', 'Демо: Бакалавр — Мэдээллийн систем; Магистр — Мэдээллийн системийн менежмент.', 'Demo: B.Sc. Information Systems; M.Sc. Information Systems Management.'],
    ['student_life', 'Оюутны амьдрал', 'Student Life', 'Демо: Оюутны клубууд, хакатон, төсөл.', 'Demo: Student clubs, hackathons, projects.'],
    ['contact', 'Холбоо барих', 'Contact', 'Демо: СЭЗИС, 3 давхар, 310 тоот. Утас: 7000-0000', 'Demo: UFE, 3rd floor, room 310. Phone: 7000-0000'],
    ['location', 'Байршил', 'Location', 'Демо: Тэнхимийн өрөө 3 давхарт, шатнаас баруун тийш.', 'Demo: Department office on the 3rd floor, right from the stairs.'],
  ];
  const department_content: SeedRow<'department_content'>[] = dept.map(([section, tmn, ten, bmn, ben], i) => ({
    id: ID.dept(i + 1), section, title_mn: tmn, title_en: ten, body_mn: bmn, body_en: ben, image_url: null, sort_order: i, published: true,
  }));

  // ---------- forms ----------
  let fieldN = 0;
  type F = Omit<FormField, 'id' | 'form_id' | 'sort_order' | 'help_mn' | 'help_en' | 'options' | 'max_length'> & Partial<FormField>;
  const fields = (formN: number, defs: F[]) =>
    defs.map((d, i) => ({
      help_mn: null, help_en: null, options: [], max_length: null, ...d,
      id: ID.field(++fieldN), form_id: ID.form(formN), sort_order: i,
    }));
  const common = (): F[] => [
    { key: 'student_name', type: 'short_text', label_mn: 'Овог, нэр', label_en: 'Full name', required: true },
    { key: 'student_id', type: 'student_id', label_mn: 'Оюутны код', label_en: 'Student ID', required: true },
    { key: 'email', type: 'email', label_mn: 'И-мэйл хаяг', label_en: 'Email address', required: true },
  ];
  const consent: F = { key: 'consent', type: 'consent', label_mn: 'Миний мэдээллийг энэ хүсэлтийг шийдвэрлэхэд ашиглахыг зөвшөөрч байна', label_en: 'I agree that my information is used to process this request', required: true };

  const form = (n: number, slug: string, kind: SeedRow<'forms'>['kind'], title_mn: string, title_en: string, icon: string, description_mn: string, description_en: string): SeedRow<'forms'> => ({
    id: ID.form(n), slug, kind, title_mn, title_en, description_mn, description_en, status: 'active', opens_at: null, closes_at: null,
    max_submissions: null, success_message_mn: null, success_message_en: null, send_confirmation: true, notify_emails: [],
    attachment_file_id: null, icon, show_on_home: kind === 'custom',
  });
  const forms: SeedRow<'forms'>[] = [
    form(1, 'leave-request', 'leave', 'Чөлөөний хүсэлт', 'Leave Request', 'CalendarOff', 'Хичээлээс чөлөө авах хүсэлт', 'Request leave from classes'),
    form(2, 'meeting-request', 'meeting', 'Багштай уулзах хүсэлт', 'Instructor Meeting Request', 'Users', 'Багштай уулзах цаг товлох', 'Request a meeting with an instructor'),
    form(3, 'internship-guideline', 'internship_guideline', 'Дадлагын удирдамж авах', 'Internship Guideline', 'Briefcase', 'Батлагдсан удирдамжийг и-мэйлээр авах', 'Receive the approved guideline by email'),
    form(4, 'competition-guideline', 'competition_guideline', 'Тэмцээн, арга хэмжээний удирдамж', 'Competition & Event Guideline', 'Trophy', 'Батлагдсан удирдамжийг и-мэйлээр авах', 'Receive the approved guideline by email'),
    form(5, 'general-request', 'general', 'Ерөнхий хүсэлт', 'General Request', 'MessageSquare', 'Тэнхимд хандах бусад хүсэлт', 'Any other request to the department'),
    form(6, 'hackathon-registration', 'custom', 'ISMD Hackathon бүртгэл (Демо)', 'ISMD Hackathon Registration (Demo)', 'Trophy', 'Админ форм бүтээгчээр үүсгэсэн жишээ форм', 'Example form created with the admin form builder'),
  ];
  const opt = (value: string, mn: string, en: string | null) => ({ value, label_mn: mn, label_en: en });
  const form_fields = [
    ...fields(1, [
      ...common(),
      { key: 'course_class', type: 'short_text', label_mn: 'Хичээл, анги', label_en: 'Course and class', required: true },
      { key: 'start_date', type: 'date', label_mn: 'Чөлөө эхлэх огноо', label_en: 'Leave start date', required: true },
      { key: 'end_date', type: 'date', label_mn: 'Чөлөө дуусах огноо', label_en: 'Leave end date', required: true },
      { key: 'reason', type: 'select', label_mn: 'Шалтгаан', label_en: 'Reason', required: true, options: [opt('illness', 'Өвчтэй', 'Illness'), opt('family', 'Гэр бүлийн шалтгаан', 'Family reasons'), opt('competition', 'Тэмцээн, арга хэмжээ', 'Competition / event'), opt('other', 'Бусад', 'Other')] },
      { key: 'explanation', type: 'long_text', label_mn: 'Нэмэлт тайлбар', label_en: 'Additional explanation', required: false },
      { key: 'document', type: 'file', label_mn: 'Нотлох баримт (заавал биш)', label_en: 'Supporting document (optional)', required: false },
      consent,
    ]),
    ...fields(2, [
      ...common(),
      { key: 'instructor', type: 'instructor_select', label_mn: 'Багш сонгох', label_en: 'Select instructor', required: true },
      { key: 'preferred_date', type: 'date', label_mn: 'Уулзах өдөр', label_en: 'Preferred date', required: true },
      { key: 'preferred_time', type: 'time', label_mn: 'Уулзах цаг', label_en: 'Preferred time', required: true },
      { key: 'purpose', type: 'select', label_mn: 'Уулзалтын зорилго', label_en: 'Purpose', required: true, options: [opt('consultation', 'Хичээлийн зөвлөгөө', 'Course consultation'), opt('thesis', 'Дипломын ажил', 'Thesis'), opt('grade', 'Дүнгийн асуудал', 'Grades'), opt('other', 'Бусад', 'Other')] },
      { key: 'message', type: 'long_text', label_mn: 'Нэмэлт мессеж', label_en: 'Additional message', required: false },
      consent,
    ]),
    ...fields(3, [
      ...common(),
      { key: 'guideline', type: 'guideline_select', label_mn: 'Дадлагын төрөл', label_en: 'Internship type', required: true, options: [opt('guideline_internship', '', null)] },
      { key: 'academic_year', type: 'select', label_mn: 'Курс', label_en: 'Academic year', required: true, options: [opt('2', '2-р курс', '2nd year'), opt('3', '3-р курс', '3rd year'), opt('4', '4-р курс', '4th year')] },
      { key: 'question', type: 'long_text', label_mn: 'Нэмэлт асуулт', label_en: 'Additional question', required: false },
      consent,
    ]),
    ...fields(4, [
      ...common(),
      { key: 'guideline', type: 'guideline_select', label_mn: 'Тэмцээн / арга хэмжээ', label_en: 'Competition or event', required: true, options: [opt('guideline_competition', '', null)] },
      { key: 'question', type: 'long_text', label_mn: 'Нэмэлт асуулт', label_en: 'Additional question', required: false },
      consent,
    ]),
    ...fields(5, [
      { key: 'student_name', type: 'short_text', label_mn: 'Овог, нэр', label_en: 'Full name', required: true },
      { key: 'email', type: 'email', label_mn: 'И-мэйл хаяг', label_en: 'Email address', required: true },
      { key: 'category', type: 'select', label_mn: 'Хүсэлтийн төрөл', label_en: 'Request category', required: true, options: [opt('reference', 'Тодорхойлолт', 'Reference letter'), opt('grade', 'Дүнгийн асуудал', 'Grades'), opt('schedule', 'Хуваарь', 'Schedule'), opt('other', 'Бусад', 'Other')] },
      { key: 'description', type: 'long_text', label_mn: 'Хүсэлтийн тайлбар', label_en: 'Request description', required: true },
      { key: 'attachment', type: 'file', label_mn: 'Хавсралт (заавал биш)', label_en: 'Attachment (optional)', required: false },
      consent,
    ]),
    ...fields(6, [
      { key: 'info', type: 'info', label_mn: 'Баг 3 хүртэл гишүүнтэй байна.', label_en: 'Teams have up to 3 members.', required: false },
      ...common(),
      { key: 'team_name', type: 'short_text', label_mn: 'Багийн нэр', label_en: 'Team name', required: true },
      { key: 'phone', type: 'phone', label_mn: 'Утас', label_en: 'Phone', required: true },
      { key: 'track', type: 'radio', label_mn: 'Чиглэл', label_en: 'Track', required: true, options: [opt('fintech', 'FinTech', 'FinTech'), opt('edtech', 'EdTech', 'EdTech'), opt('open', 'Чөлөөт', 'Open')] },
      { key: 'skills', type: 'checkboxes', label_mn: 'Ур чадвар', label_en: 'Skills', required: false, options: [opt('frontend', 'Frontend', 'Frontend'), opt('backend', 'Backend', 'Backend'), opt('design', 'Дизайн', 'Design'), opt('data', 'Өгөгдөл', 'Data')] },
      consent,
    ]),
  ] as SeedRow<'form_fields'>[];

  const today = new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);
  const schedule_exceptions: SeedRow<'schedule_exceptions'>[] = [
    { id: ID.exc(1), date: today, kind: 'one_time_class', classroom_id: ID.room(4), schedule_id: null, course_id: ID.course(6), instructor_id: ID.instructor(2), start_time: '17:00', end_time: '18:30', note_mn: 'Нөхөх хичээл (демо)', note_en: 'Make-up class (demo)' },
  ];

  return {
    instructors, courses, classrooms, class_schedules, schedule_exceptions, media_files, announcements, opportunities,
    department_content, forms, form_fields,
  };
}
