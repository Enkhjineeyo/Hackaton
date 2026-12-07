const mn = {
  app: { name: 'ISMD CONNECT', dept: 'Мэдээллийн системийн менежментийн тэнхим', uni: 'Санхүү, эдийн засгийн их сургууль', devMode: 'DEV ГОРИМ — демо өгөгдөл энэ хөтөч дээр хадгалагдана, имэйл илгээгдэхгүй', demoData: 'Демо өгөгдөл' },
  common: {
    home: 'Нүүр', back: 'Буцах', search: 'Хайх', close: 'Хаах', loading: 'Ачаалж байна…', retry: 'Дахин оруулах', all: 'Бүгд',
    noResults: 'Илэрц олдсонгүй', mnOnly: 'Зөвхөн монгол хэлээр', download: 'Татах', open: 'Нээх', minutes: 'мин', more: 'Дэлгэрэнгүй',
    networkError: 'Сүлжээний холболт тасарсан байна. Түр хүлээгээд дахин оролдоно уу.', offline: 'Офлайн', online: 'Онлайн',
    help: 'Тусламж', today: 'Өнөөдөр', deadline: 'Эцсийн хугацаа', daysLeft: '{{count}} хоног үлдсэн', closed: 'Хаагдсан', closingSoon: 'Удахгүй хаагдана', openStatus: 'Нээлттэй',
    updated: 'Сүүлд шинэчилсэн', email: 'И-мэйл', office: 'Өрөө', officeHours: 'Цагийн хуваарь', apply: 'Бүртгүүлэх', guideline: 'Удирдамж',
  },
  nav: {
    department: 'Тэнхимийн мэдээлэл', announcements: 'Зарлал, мэдээ', teachers: 'Багш, хичээл', classrooms: 'Анги танхим, хуваарь',
    opportunities: 'Боломж, арга хэмжээ', forms: 'Маягт, бүртгэл', requests: 'Хүсэлт, үйлчилгээ', contact: 'Холбоо барих, байршил',
  },
  navDesc: {
    department: 'Танилцуулга, хөтөлбөр, ажилтнууд', announcements: 'Шинэ зарлал, эцсийн хугацаа', teachers: 'Багш хайх, хичээлийн жагсаалт',
    classrooms: 'Одоо аль анги чөлөөтэй вэ?', opportunities: 'Тэтгэлэг, дадлага, тэмцээн', forms: 'Идэвхтэй бүртгэлүүд',
    requests: 'Чөлөө, уулзалт, удирдамж', contact: 'Хаяг, утас, байршил',
  },
  home: {
    searchPlaceholder: 'Та юу хайж байна вэ?', important: 'Чухал зарлал', upcoming: 'Удахгүй болох', roomPreview: 'Анги танхимын төлөв',
    activeForms: 'Идэвхтэй бүртгэл', touchToStart: 'Дэлгэцэнд хүрч эхлүүлнэ үү',
    helpText: 'Том товчлуур дээр дарж хэсгээ сонгоно. Дээд талын товчоор хэлээ солино. Доод талын "Нүүр" товч таныг эхлэл рүү буцаана. 90 секунд идэвхгүй байвал таны мэдээлэл автоматаар арилна.',
  },
  status: {
    in_progress: 'Хичээл явагдаж байна', starting_soon: 'Удахгүй эхэлнэ', available: 'Чөлөөтэй', unavailable: 'Ашиглах боломжгүй', holiday: 'Амралтын өдөр', unknown: 'Мэдээлэл шинэчлэгдээгүй',
    remaining: '{{count}} мин үлдсэн', startsIn: '{{count}} минутын дараа', next: 'Дараагийн хичээл', noMore: 'Өнөөдөр өөр хичээл алга',
    disclaimer: 'Төлөвийг хичээлийн хуваарьт үндэслэн тооцоолно. Бодит ашиглалтыг мэдрэгчээр хянадаггүй.',
    now: 'Одоо явагдаж буй', todaySchedule: 'Өнөөдрийн хуваарь', weekly: 'Долоо хоногийн хуваарь', byRoom: 'Анги тус бүрээр', byTeacher: 'Багш тус бүрээр', rooms: 'Танхимууд',
    lastUpdate: 'Хуваарь сүүлд шинэчлэгдсэн',
  },
  days: ['', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба', 'Ням'],
  dept: { about: 'Танилцуулга', history: 'Түүх', vision: 'Алсын хараа', programs: 'Хөтөлбөр', structure: 'Бүтэц', student_life: 'Оюутны амьдрал', achievements: 'Амжилт', contact: 'Холбоо барих', location: 'Байршил', staff: 'Ажилтнууд', gallery: 'Зургийн цомог' },
  staff: { head: 'Тэнхимийн эрхлэгч', academic: 'Багш нар', administrative: 'Захиргааны ажилтан' },
  teachers: { searchPlaceholder: 'Багшийн нэрээр хайх', courses: 'Заадаг хичээл', research: 'Судалгааны чиглэл', bio: 'Намтар', requestMeeting: 'Уулзах хүсэлт илгээх', instructors: 'Багш нар', courseList: 'Хичээлүүд', emailHidden: 'И-мэйл нийтэд нээлттэй биш', schedule: 'Хичээлийн хуваарь' },
  ann: { department: 'Тэнхим', academic: 'Сургалт', opportunity: 'Боломж', scholarship: 'Тэтгэлэг', internship: 'Дадлага', competition: 'Тэмцээн', event: 'Арга хэмжээ', deadline: 'Эцсийн хугацаа', admin: 'Захиргаа', register: 'Бүртгүүлэх', attachment: 'Хавсралт' },
  opp: {
    scholarship: 'Тэтгэлэг', internship: 'Дадлага', exchange: 'Солилцоо', job: 'Ажлын байр', competition: 'Тэмцээн', hackathon: 'Хакатон', conference: 'Хурал', seminar: 'Семинар', workshop: 'Сургалт', event: 'Арга хэмжээ',
    domestic: 'Дотоод', international: 'Гадаад', organization: 'Байгууллага', eligibility: 'Шалгуур', funding: 'Санхүүжилт', requiredDocs: 'Бүрдүүлэх материал', location: 'Байршил', contact: 'Холбоо барих', applyForm: 'Бүртгэлийн маягт бөглөх', applyLink: 'Бүртгүүлэх холбоос',
  },
  form: {
    submit: 'Илгээх', submitting: 'Илгээж байна…', required: 'заавал', choose: 'Сонгоно уу', selectFile: 'Файл сонгох', noFile: 'Файл сонгоогүй',
    successTitle: 'Таны хүсэлт амжилттай илгээгдлээ', requestId: 'Хүсэлтийн дугаар', emailSent: 'Баталгаажуулах имэйл таны хаяг руу илгээгдлээ.',
    emailFailed: 'Хүсэлт хадгалагдсан боловч имэйл илгээхэд алдаа гарлаа. Тэнхим дахин илгээх болно.', emailDev: 'DEV горим: имэйл илгээгдээгүй (имэйл үйлчилгээ тохируулаагүй).', emailNone: '',
    done: 'Дуусгах', writeDown: 'Дугаараа тэмдэглэж авна уу.', closedMsg: 'Энэ маягт одоогоор хаалттай байна.', limitMsg: 'Бүртгэлийн тоо дүүрсэн байна.', rateMsg: 'Хэт олон хүсэлт илгээсэн байна. Түр хүлээгээд дахин оролдоно уу.', serverMsg: 'Системийн алдаа гарлаа. Дахин оролдоно уу.',
    fixErrors: 'Алдаатай талбаруудыг засна уу.', noForms: 'Одоогоор идэвхтэй маягт алга.', deadline: 'Хүлээн авах хугацаа',
  },
  errors: { required: 'Энэ талбарыг бөглөнө үү', invalid_email: 'И-мэйл хаяг буруу байна', invalid_phone: 'Утасны дугаар буруу байна', invalid_student_id: 'Оюутны код буруу байна', invalid_date: 'Огноо буруу байна', invalid_time: 'Цаг буруу байна', invalid_option: 'Сонголт буруу байна', too_long: 'Хэт урт байна', consent_required: 'Зөвшөөрөл шаардлагатай' },
  requests: { title: 'Хүсэлт, үйлчилгээ', subtitle: 'Бүртгэл үүсгэх шаардлагагүй. Нэр, оюутны код, и-мэйлээ оруулахад хангалттай.' },
  search: { title: 'Хайлт', hint: 'Багш, хичээл, анги, зарлал, боломж, маягт…', instructors: 'Багш', courses: 'Хичээл', classrooms: 'Анги танхим', announcements: 'Зарлал', opportunities: 'Боломж', forms: 'Маягт', department: 'Тэнхим' },
  idle: { title: 'Та үргэлжлүүлэх үү?', body: 'Идэвхгүй байгаа тул {{count}} секундын дараа таны мэдээлэл арилж, нүүр хуудас руу шилжинэ.', continue: 'Үргэлжлүүлэх', reset: 'Одоо дуусгах' },
  keyboard: { space: 'Зай', done: 'Болсон', lang: 'EN', num: '123', abc: 'АБВ' },
};
export default mn;
export type Dict = typeof mn;
