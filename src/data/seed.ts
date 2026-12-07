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
  // Instructors: verified data from the ISM Digital Museum project (source: ufe.edu.mn/employee/ID).
  // Positions, emails, offices and photos were not in that source — fill them in from Admin.
  const T: [string, string | null, string | null, string | null, string][] = [
    ['Н.Саранчимэг', 'СЭЗДС (2007–2011) Мэдээллийн системийн менежмент, бакалавр; МУИС (2011–2013) Мэдээллийн систем, магистр', 'Бизнес процесс загварчлал, өгөгдлийн шинжилгээ, бизнес шинжилгээ', null, 'https://ufe.edu.mn/employee/95'],
    ['Ш.Ганболд', 'МУБИС (1997–2000) Мэдээлэл зүйн багш, бакалавр; МУБИС (2000–2002) Компьютерийн шинжлэх ухааны магистр', 'Боловсролын хүртээмж, насанд хүрэгсдийн боловсрол, жижиг дунд бизнесийн санхүүжилт', null, 'https://ufe.edu.mn/employee/97'],
    ['Д.Анхтуяа', 'МУИС (1994) математикч; СЭЗДС (1998) бизнесийн удирдлага; Хандонг глобаль их сургууль (2002) бизнесийн удирдлагын магистр', 'Боловсрол судлал, мэдээллийн технологийг сургалтад ашиглах боломжууд', '2018 MNCEA-ийн шинжээч; 2025 ACQUIN-ийн шинжээч', 'https://ufe.edu.mn/employee/18'],
    ['Ц.Гүндэгмаа', 'МУБИС (2000–2004) Мэдээлэл зүйн багш, бакалавр; СЭЗИС (2008–2010) Бизнесийн удирдлага, магистр', 'Өгөгдөл олборлолт, өгөгдөл боловсруулах технологи, дээд боловсролын өгөгдлийн шинжилгээ', '2014 онд Монгол улсын мэргэшсэн инженерийн зэрэг', 'https://ufe.edu.mn/employee/98'],
    ['Л.Эрдэнэсайхан', 'МУБИС (2002–2006) бакалавр; МУБИС (2006–2008) магистр; Токүшима их сургууль (2011–2016) Doctor of Engineering', 'Өгөгдөл олборлолт, өгөгдлийн шинжилгээ, хүн ба компьютерийн харилцаа, UX дизайн', null, 'https://ufe.edu.mn/employee/100'],
    ['Г.Эрдэнэцэцэг', 'СЭЗДС (2008–2012) бакалавр; СЭЗДС (2012–2014) Бизнесийн удирдлага, магистр', 'Өгөгдлийн шинжилгээ, дата аналитик, дижитал шилжилт', 'Мэдээллийн технологийн инженерийн паспорт сертификат, 2014, ITPEC', 'https://ufe.edu.mn/employee/101'],
    ['Б.Бат-Оргил', null, null, null, 'https://ufe.edu.mn/employee/96'],
    ['Д.Хулан', 'СЭЗДС (2009–2013) бакалавр; ШУТИС (2014–2016) магистр', 'Хиймэл оюун, өгөгдлийн шинжилгээ, машин сургалт', 'Omdena: Жуниор машин сургалтын инженерийн сургалт', 'https://ufe.edu.mn/employee/454'],
    ['Н.Хөгжилт', 'БНХАУ-ын Үндэсний их сургууль Электроникийн инженерийн бакалавр (2003); ХААИС магистр (2025)', 'Машин сургалт, өгөгдлийн шинжилгээ, хиймэл оюун', null, 'https://ufe.edu.mn/employee/411'],
    ['Б.Гэрэлтцолмон', 'СЭЗДС (2008–2012) бакалавр; МУИС (2014–2016) Банк санхүү, магистр', 'Бизнес шинжилгээ, системийн шинжилгээ, өгөгдлийн шинжилгээ', 'IIBA байгууллагын гишүүн', 'https://ufe.edu.mn/employee/526'],
  ];
  const instructors: SeedRow<'instructors'>[] = T.map(([name, edu, research, cert], i) => ({
    id: ID.instructor(i + 1),
    full_name_mn: name,
    full_name_en: null,
    title_mn: '',
    title_en: null,
    staff_type: 'academic',
    specialization_mn: research ? research.split(',')[0].trim() : null,
    specialization_en: null,
    bio_mn: [edu && `Боловсрол: ${edu}`, cert && `Сертификат: ${cert}`].filter(Boolean).join('\n') || null,
    bio_en: null,
    research_mn: research,
    research_en: null,
    office: null,
    office_hours: null,
    email: null,
    email_public: false,
    photo_url: null,
    active: true,
  }));

  // Courses: from online.ufe.edu.mn (via the ISM Digital Museum project). Instructor links unknown.
  const courseDefs: [string, string, string | null][] = [ // [code, name_mn, unused]
    ['SWM231', 'Мобайл программчлал', 'Mobile Programming'],
    ['WEB231', 'Веб дизайн', 'Web Design'],
    ['CGR220', 'Хэрэглэгчийн туршлагын дизайны үндэс', null],
    ['CGR221', 'График дизайн', 'Graphic Design'],
    ['DBM221', 'Өгөгдлийн сангийн удирдлага', null],
    ['ISA231', 'IT Infrastructure', 'IT Infrastructure'],
    ['ISM435', 'Мэдээллийн системийн аудит', null],
  ];
  const courses: SeedRow<'courses'>[] = courseDefs.map(([code, mn], i) => ({
    id: ID.course(i + 1),
    code,
    name_mn: mn,
    // English names are not invented: only names that are already English are set
    name_en: /^[A-Za-z ]+$/.test(mn) ? mn : null,
    description_mn: null,
    description_en: null,
    level: null,
    semester: null,
    instructor_id: null,
    materials_url: 'https://online.ufe.edu.mn/course/index.php?categoryid=20&lang=mn',
  }));

  const classrooms: SeedRow<'classrooms'>[] = ['301', '302', '303', '304', '305', '306'].map((code, i) => ({
    id: ID.room(i + 1),
    code,
    name_mn: i === 4 ? 'Компьютерийн лаборатори (демо)' : 'Лекцийн танхим (демо)',
    name_en: i === 4 ? 'Computer Lab (demo)' : 'Lecture Room (demo)',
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
    ...[
      ['Нөхөрлөл өдөрлөг 2022', 'nohorlol-2022'], ['All of us ISM Workshop 2023', 'workshop-2023'], ['Friendship Sports Day', 'sports-day'],
      ['ISMD Networking Day 2024', 'networking-day-2024'], ['ISM Alumni Network', 'alumni-network'], ['Halloween өдөрлөг', 'halloween'],
      ['Тэнхимийн оюутнууд', 'img4'], ['Өдөрлөгийн дурсамж', 'welcome-night'], ['Нөхөрлөл спорт өдөрлөг 2026', 'sports-2026'], ['The Last Login 2026', 'last-login-2026'],
    ].map(([title, f], i) => ({ id: ID.file(20 + i), title_mn: title, title_en: null, category: 'gallery', url: `/events/${f}.jpg`, mime_type: 'image/jpeg' })),
  ].map((f) => ({
    description: null, storage_path: null, mime_type: 'application/pdf', public_approved: true, status: 'active' as const, ...f,
  })) as SeedRow<'media_files'>[];

  // Department news: real ISMD department events (source: ISM Digital Museum project / instagram.com/ufe_ismd)
  type Ev = [string, string | null, string | null, string, string | null, string];
  const EV: Ev[] = [
    ['The Last Login ISMD — Networking Event', '2026-10-30', '4C, СЭЗИС', '2026.10.30, 14:00–17:00. Хөтөлбөр: Lecture, Communication, Catering, Games. Оролцооны төлбөр 5K.', '/events/last-login-2026.jpg', 'https://www.instagram.com/ism_last_login/'],
    ['Нөхөрлөл спорт өдөрлөг — 2026 хавар', '2026-04-18', 'СЭЗИС-ийн спорт заал', 'Мэдээллийн систем хөтөлбөрийн спорт өдөрлөг. Тэмцээний төрлүүд: гар бөмбөг, буухиа тэмцээн. Үе үеийн багш нар, одоогийн болон төгсөгч оюутнууд оролцов.', '/events/sports-2026.jpg', 'https://www.instagram.com/ufe_ismd/'],
    ['ISM Alumni Network Event', null, 'Зүүн 4 зам, Батхаан центр 1 давхар, Maximus Irish Caupona', 'ISM төгсөгчдийн сүлжээг бэхжүүлэх уулзалт. 4-р сарын 06, 20:00 цагт.', '/events/alumni-network.jpg', 'https://www.instagram.com/ufe_ismd/'],
    ['ISMD Networking Day — 2024 намар', '2024-11-09', 'Goo Terelj Resort', 'Unite, Learn, and Grow together! Багт хуваагдах, илтгэл хэлэлцүүлэг, icebreaking тоглоом, 1 болон 2-р курсын урлагийн мэндчилгээ, галын наадам.', '/events/networking-day-2024.jpg', 'https://www.instagram.com/ufe_ismd/'],
    ['Намрын өдөрлөг — 2023 (All of us ISM Workshop)', '2023-11-11', null, '2023 оны намрын өдөрлөг. "All of us ISM Workshop" нэртэй бүлгийн үйл ажиллагаа явагдсан.', '/events/workshop-2023.jpg', 'https://www.instagram.com/ufe_ismd/'],
    ['Нөхөрлөл өдөрлөг — 2022 намар', '2022-10-09', 'Mon Resort', 'Тэнхимийн анхны жилийн өдөрлөг. Тэнхимийн оюутан, багш нарыг нэгтгэх зорилготой.', '/events/nohorlol-2022.jpg', 'https://www.instagram.com/ufe_ismd/'],
  ];
  const announcements: SeedRow<'announcements'>[] = EV.map(([title, date, place, body, cover, src], i) => ({
    id: ID.ann(i + 1),
    category: 'event',
    title_mn: title,
    title_en: null,
    summary_mn: [date, place].filter(Boolean).join(' · ') || null,
    summary_en: null,
    body_mn: `${body}${place ? `\n\nБайршил: ${place}` : ''}\nЭх сурвалж: ${src}`,
    body_en: null,
    cover_url: cover,
    attachment_file_id: null,
    registration_url: null,
    publish_at: date ? `${date}T00:00:00+08:00` : iso(addDays(now, -400)),
    expires_at: null,
    status: 'published',
    important: i === 0,
  }));
  // one unpublished draft, so RLS / filtering can be verified
  announcements.push({ ...announcements[0], id: ID.ann(99), title_mn: 'Ноорог мэдээ (нийтлэгдээгүй)', status: 'draft', important: false, cover_url: null });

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
      organization: 'Демо холбоо', description_mn: 'Оюутны багийн тэмцээн. Өгөгдөл цэвэрлэх, дүрслэх, дүгнэлт танилцуулах даалгавартай. Бүртгүүлэхээс өмнө удирдамжтай танилцана уу.', description_en: 'Student team competition.', eligibility_mn: null, eligibility_en: null,
      funding_mn: null, funding_en: null, required_docs_mn: null, required_docs_en: null, deadline: iso(addDays(now, 10)), start_date: null, end_date: null,
      location: null, guideline_file_id: ID.file(4), application_url: null, form_id: null, contact: null, status: 'published',
    },
    ...([
      ['Data Analysis: Power BI, Excel сургалт', '2026-04-12', 'UFE Training-д бүртгэгдсэн сургалт. Хугацаа: 2026 оны 4-р сарын 12–26.'],
      ['Өгөгдөлд суурилсан шийдвэр гаргалт + AI', '2026-06-18', 'UFE Training-д бүртгэгдсэн сургалт. Хугацаа: 2026 оны 6-р сарын 18–19.'],
      ['Бизнес процесс загварчлал (BPMN 2.0)', null, 'BPMN 2.0, процесс шинжилгээ, автоматжуулалтын сургалт.'],
    ] as [string, string | null, string][]).map(([title, date, d], i): SeedRow<'opportunities'> => ({
      id: ID.opp(10 + i), type: 'workshop', scope: 'domestic', title_mn: title, title_en: null,
      organization: 'Мэдээллийн системийн менежментийн тэнхим', description_mn: d, description_en: null,
      eligibility_mn: null, eligibility_en: null, funding_mn: null, funding_en: null, required_docs_mn: null, required_docs_en: null,
      deadline: date ? `${date}T09:00:00+08:00` : null, start_date: date, end_date: null, location: null, guideline_file_id: null,
      application_url: 'https://training.ufe.edu.mn/', form_id: null, contact: null, status: 'published',
    })),
  ];

  const dept: [SeedRow<'department_content'>['section'], string, string | null, string, string | null][] = [
    ['about', 'Мэргэжлийн танилцуулга', 'About the Major', 'Мэдээллийн систем мэргэжил нь бизнесийн үйл ажиллагаа болон мэдээллийн технологийг уялдуулан, байгууллагын мэдээллийг үр ашигтай боловсруулах, удирдах, систем хөгжүүлэх мэдлэг, ур чадвар эзэмшүүлэхэд чиглэнэ.', null],
    ['programs', 'Хөтөлбөр', 'Program', 'Мэдээллийн систем (бакалавр). Мэргэжлийн индекс: 061303.\nСудлах чиглэлүүд: программчлал, өгөгдлийн сангийн удирдлага, веб ба мобайл хөгжүүлэлт, мэдээллийн технологийн дэд бүтэц, мэдээллийн системийн удирдлага ба аудит, UI/UX дизайн, өгөгдлийн шинжилгээ, хиймэл оюун ухаан.', null],
    ['student_life', 'White Hats клуб', 'White Hats Club', 'Тэнхимийн оюутнуудын клуб. 2022 онд үүсгэн байгуулагдсан. Одоогийн тэргүүн: Б.Оюу.\nInstagram: instagram.com/ufe_whitehats', null],
    ['history', 'Тэнхимийн өдөрлөгүүд', 'Department Days', 'Тэнхим 2022 оноос хойш жилд хоёр удаа (хавар, намар) өдөрлөг зохион байгуулдаг: Нөхөрлөл өдөрлөг (2022), All of us ISM Workshop (2023), Friendship Sports Day (2024), ISMD Networking Day (2024), IT Power Play (2025), Нөхөрлөл спорт өдөрлөг (2026), The Last Login ISMD (2026).', null],
    ['achievements', 'Оюутны бүтээлүүд', 'Student Works', 'СЭЗИС-ийн бүтээлийн санд (repository.ufe.edu.mn) бүртгэгдсэн бүтээлүүд:\n• Хиймэл оюунт чатбот агент хөгжүүлэх (2025)\n• Мэргэжил сургалт үйлдвэрлэлийн төвийн дадлага удирдагч багшийн систем (2024)\n• Ногоон технологи: Цахим хог хаягдлын менежментийн өнөөгийн байдал, сайжруулах арга зам (2025)', null],
    ['contact', 'Холбоо барих', 'Contact', 'СЭЗИС — Мэдээллийн системийн менежментийн тэнхим\nТэнхимийн хуудас: ufe.edu.mn/c/76\nInstagram: instagram.com/ufe_ismd\nFacebook: ISMD хуудас', null],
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
    { id: ID.exc(1), date: today, kind: 'one_time_class', classroom_id: ID.room(4), schedule_id: null, course_id: ID.course(6), instructor_id: null, start_time: '17:00', end_time: '18:30', note_mn: 'Нөхөх хичээл (демо)', note_en: 'Make-up class (demo)' },
  ];

  return {
    instructors, courses, classrooms, class_schedules, schedule_exceptions, media_files, announcements, opportunities,
    department_content, forms, form_fields,
  };
}
