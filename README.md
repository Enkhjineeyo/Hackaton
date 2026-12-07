# ISMD CONNECT

**Ухаалаг мэдээллийн киоск ба өөрөө үйлчлэх систем** — СЭЗИС-ийн Мэдээллийн системийн менежментийн тэнхим (ISMD).
*Smart Interactive Department Information Kiosk & Self-Service Management System — UFE Information Systems Management Department.*

> **Өгөгдлийн эх сурвалж.** Багш нар (10), хичээл (7), тэнхимийн өдөрлөгүүд (6), зургийн цомог (10) болон тэнхимийн танилцуулга нь өмнөх **ISM Digital Museum** төслийн өгөгдлөөс авсан.
> Анги танхим, хичээлийн хуваарь, зарим боломж/маягт нь **ДЕМО** бөгөөд "(Демо)/(демо)" гэж тэмдэглэгдсэн — албан ёсны мэдээллээр админ самбараас солино. Багшийн албан тушаал, и-мэйл, зураг эх өгөгдөлд байгаагүй тул хоосон үлдээсэн (зохиож оруулаагүй).
> Instructors, courses, events, gallery and department texts come from the ISM Digital Museum project; classrooms and the timetable are labelled demo data.

Киоскийн дэлгэц **босоо (1080×1920)** загвартай. Хэвтээ дэлгэц дээр нээхэд голдоо босоо багана хэлбэрээр харагдана.

---

## 1. Архитектур / Architecture

```
┌──────────────────────┐      ┌──────────────────────────────┐
│  Kiosk UI  (/)       │      │  Supabase                    │
│  React + TS + Vite   │─────▶│  • PostgreSQL + RLS          │
│  touch-first, MN/EN  │ anon │  • Auth (admins only)        │
├──────────────────────┤ key  │  • Storage (public-docs,     │
│  Admin UI  (/admin)  │─────▶│    request-files)            │
│  code-split bundle   │ JWT  │  • Edge Functions (Deno/TS)  │
└──────────────────────┘      │    submit-request ──▶ Resend │
        Vercel                │    admin-email    ──▶ Resend │
                              └──────────────────────────────┘
```

| Давхарга | Технологи | Яагаад |
|---|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Lucide, shadcn-style компонентууд | Хурдан, төрөлжсөн (typed), том мэдрэгч дэлгэцэнд тохиромжтой |
| i18n | i18next (`src/i18n/mn.ts`, `en.ts`) | Бүх текст нэг газар; англи орчуулга байхгүй бол "Зөвхөн монгол хэлээр" гэж тэмдэглэнэ, автоматаар орчуулахгүй |
| Backend | Supabase: PostgreSQL + Row Level Security + Auth + Storage + Edge Functions | Эрхийн шалгалт өгөгдлийн сангийн түвшинд, тусдаа сервер ажиллуулах шаардлагагүй |
| Email | Resend (Edge Function-аас) | Түлхүүр зөвхөн серверт, илгээлтийн үр дүн `email_logs`-д бичигдэнэ |
| Validation | `supabase/functions/_shared/forms.ts` (frontend + backend нэг код), Zod (админ формууд), DB constraints | Серверт заавал дахин шалгана |
| Deploy | Vercel (frontend), Supabase (backend) | |

**TypeScript бүх давхаргад** — нэг хэл, нэг төрлийн тодорхойлолт (`src/lib/types.ts`), shared validation. Хожим их сургуулийн SSO эсвэл хуваарийн API нэмэхэд `src/data/api.ts` интерфейсийг хэрэгжүүлэх хангалттай.

### Аюулгүй байдлын загвар / Security model
- Киоск нь **зөвхөн anon (public) түлхүүр** ашиглана. RLS нь зөвхөн нийтлэгдсэн мэдээллийг харуулна.
- Оюутны хүсэлтийн хүснэгтэд anon **ямар ч эрхгүй** (унших, бичих аль аль нь). Илгээлт зөвхөн `submit-request` Edge Function-аар (service role) дамжина: серверт validation → давхардал (idempotency key) → rate limit (10 минутад нэг и-мэйлээс 5) → хадгалах → `ISMD-2026-0001` ID → имэйл → илгээлтийн статус.
- Багшийн хувийн и-мэйл: `instructors_public` view нь `email_public = true` үед л и-мэйлийг харуулна.
- Удирдамж: зөвхөн `public_approved = true` файлыг киоскт харуулж, имэйлээр илгээнэ.
- Эрх: `super_admin` (бүх эрх + хэрэглэгч, тохиргоо), `admin` (агуулга, форм, хүсэлт, хуваарь). Эрхийг **RLS бодлогоор** шалгана, зөвхөн товч нуух биш.
- Хүсэлтийн төлөвийн түүх, админ үйлдэл бүр DB trigger-ээр `request_status_history`, `audit_logs`-д бичигдэнэ.
- Киоск дээр хувийн мэдээлэл localStorage-д хадгалагдахгүй; идэвхгүй 60 сек-д анхааруулга, 90 сек-д бүх формын төлөв, хэл, фокус цэвэрлэгдэж нүүр рүү буцна (админ тохируулна).
- CSV экспорт нь Excel formula injection-оос хамгаалагдсан.
- **Миний мэдээлэл:** оюутны код нууц биш тул дангаараа мэдээлэл нээхгүй. `student-lookup` Edge Function нь оюутны өөрийн хүсэлтэд ашигласан и-мэйл рүү 6 оронтой нэг удаагийн код илгээнэ (10 минут хүчинтэй, 5 буруу оролдлого, 15 минутад 3 код). Кодын зөвхөн hash хадгалагдана, `email_logs`-д ч код бичигдэхгүй. Мэдэгдэггүй оюутны кодод ижил хариу өгнө (хэн хүсэлт илгээснийг тандах боломжгүй). Харуулах зүйл: хүсэлтийн дугаар, төрөл, төлөв, төлөвийн түүх; формын хариулт, админы тэмдэглэл харагдахгүй.

---

## 2. Локалд ажиллуулах / Run locally

```bash
npm install
npm run dev          # http://localhost:5173  (kiosk)   http://localhost:5173/admin  (admin)
```

`.env` файлгүй бол **DEV ГОРИМ** асна (дээд талд шар туузаар тэмдэглэгдэнэ):
- Демо өгөгдлийн сан энэ хөтчийн localStorage-д хадгалагдана (зөвхөн хөгжүүлэлтэд).
- Имэйл **илгээгдэхгүй** — `not_sent_dev_mode` гэж бүртгэгдэнэ, "илгээсэн" гэж хэзээ ч хэлэхгүй.
- Админ: `admin@demo.local` / `demo1234`, `superadmin@demo.local` / `demo1234`.
- Оюутны хавсралт файл хадгалагдахгүй (Supabase Storage хэрэгтэй).

Киоск горимоор (full screen): `http://localhost:5173/?kiosk=1`, эсвэл бодит киоск дээр
`chrome --kiosk --incognito https://<your-domain>/`.

---

## 3. Production тохиргоо / Production setup

### 3.1 Шаардлагатай түлхүүрүүд / Credentials needed

| Хувьсагч | Хаана | Хаанаас авах |
|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Vercel env (public) | Supabase → Project Settings → API |
| `RESEND_API_KEY` | `supabase secrets set` (зөвхөн сервер) | resend.com → API Keys |
| `EMAIL_FROM` | `supabase secrets set` | Resend дээр баталгаажуулсан домэйн, ж: `ISMD Connect <noreply@ismd.ufe.edu.mn>` |
| `ADMIN_NOTIFY_EMAIL` | `supabase secrets set` | Тэнхимийн мэдэгдэл авах хаяг |
| `PUBLIC_SITE_URL` | `supabase secrets set` | Vercel домэйн (имэйл дэх холбоосуудад) |
| `ALLOWED_ORIGIN` (сонголттой) | `supabase secrets set` | CORS-ийг зөвхөн өөрийн домэйнд хязгаарлах |

> Service-role түлхүүрийг **хэзээ ч** `VITE_` угтвартай болгож frontend-д оруулахгүй. Edge Function дотор автоматаар байдаг.

### 3.2 Supabase

**Хамгийн хялбар арга (CLI шаардлагагүй):** шинэ, хоосон Supabase project үүсгээд
**SQL Editor → New query** дээр [`supabase/setup.sql`](supabase/setup.sql) файлын бүх агуулгыг хуулж **Run** дарна.
Энэ нь хүснэгт, RLS, storage bucket болон бүх өгөгдлийг нэг дор үүсгэнэ. Дараа нь Project Settings → API-аас
`Project URL`, `anon public` түлхүүрийг `.env` (эсвэл Vercel env)-д `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` болгон хийнэ.
(`setup.sql`-г `npm run seed:sql` дахин үүсгэдэг; `npm run check:db` хоосон өгөгдлийн сан дээр ажиллаж байгааг шалгадаг.)

CLI-аар:
```bash
npm i -g supabase
supabase login
supabase link --project-ref <project-ref>
supabase db push                       # migrations: schema + RLS + storage buckets
npm run seed:sql                       # supabase/seed.sql-ийг огноонд тааруулж үүсгэнэ
psql "$DATABASE_URL" -f supabase/seed.sql   # эсвэл SQL Editor-т хуулж ажиллуулна (демо өгөгдөл)
supabase secrets set RESEND_API_KEY=... EMAIL_FROM="ISMD Connect <noreply@...>" ADMIN_NOTIFY_EMAIL=... PUBLIC_SITE_URL=https://...
supabase functions deploy submit-request --no-verify-jwt
supabase functions deploy admin-email
supabase functions deploy student-lookup --no-verify-jwt
```

**Эхний Super Admin үүсгэх:** Supabase → Authentication → Users → *Invite user*. Дараа нь SQL Editor-т:
```sql
insert into public.admin_users (id, email, full_name, role)
select id, email, 'Super Admin', 'super_admin' from auth.users where email = 'you@ufe.edu.mn';
```
Үлдсэн админуудыг Admin → Хэрэглэгчид хэсгээс нэмнэ.

Хугацаа дууссан зарлалыг автоматаар архивлах (сонголттой, `pg_cron` идэвхжүүлсэн бол):
```sql
select cron.schedule('archive-announcements', '*/15 * * * *', 'select public.archive_expired_announcements()');
```
(Киоск хугацаа дууссан зарлалыг ямар ч үед харуулахгүй.)

### 3.3 Vercel
1. Repo-г Vercel-д import хийнэ (Framework: Vite).
2. Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. Deploy. `vercel.json` SPA routing болон аюулгүй байдлын header-уудыг тохируулна.

---

## 4. Тест / Testing

```bash
npm run typecheck    # TypeScript
npm test             # unit: classroom status logic (Asia/Ulaanbaatar), form validation, request ID
npm run check:db     # migrations + seed + RLS rules on in-memory Postgres (PGlite)
npm run dev & npm run e2e   # MVP 18 scenarios end-to-end in dev mode (needs Playwright)
```

`npm run e2e` нь 22-р хэсгийн 18 хүлээн авах сценарийг (хэл солих → зарлал → багш хайх → анги танхимын төлөв → өнөөдрийн хуваарь → дадлагын удирдамж → чөлөөний хүсэлт → уулзалтын хүсэлт → тэмцээний удирдамж → хүсэлтийн ID → имэйлийн бүртгэл → админ нэвтрэх → төлөв өөрчлөх → форм үүсгэх → киоскт гарах → анги/хуваарь шинэчлэх → киоскт харагдах → идэвхгүй үед цэвэрлэх) автоматаар шалгана.

---

## 5. Төслийн бүтэц / Project structure

```
src/
  kiosk/        Киоскийн дэлгэцүүд, idle session, дэлгэцийн гар (MN/EN/123)
  admin/        Админ самбар (code-split), форм бүтээгч, хүсэлт, хуваарь, CRUD
  components/   UI, DynamicForm (админ тодорхойлсон формыг зурна)
  data/         DataApi интерфейс: supabaseApi (production) | devApi (DEV ГОРИМ), seed
  i18n/         mn.ts, en.ts
  lib/          types, schedule (статус тооцоолол), time (Asia/Ulaanbaatar), csv
supabase/
  migrations/   schema, RLS, triggers, storage
  functions/    submit-request, admin-email, _shared (validation, email templates, submission pipeline)
scripts/        seed.sql generator, migration/RLS checker
tests/          e2e demo walk-through
```

---

## 6. Анги танхимын төлөв / Classroom status

Төлөвийг **хуваарьт үндэслэн** тооцоолно (`src/lib/schedule.ts`): одоогийн Улаанбаатарын цаг, гараг, хуваарь, өөрчлөлт (цуцлалт, нэг удаагийн хичээл, амралт, анги хаалттай).
`in_progress` · `starting_soon` (15 мин, тохируулна) · `available` · `unavailable` · `holiday` · `unknown` (хуваарь хуучирсан).
Бодит ашиглалтыг мэдрэгчээр **хянадаггүй** — киоск дээр энэ тухай тодорхой бичсэн. Хуваарийн давхцлыг админ дээр илрүүлж, зөвхөн тодорхой "давхцлыг зөвшөөрөх" үйлдлээр хадгална.

---

## 7. Албан ёсны мэдээлэл / зөвшөөрөл шаардлагатай зүйлс

- Багш нарын бодит мэдээлэл, зураг, **и-мэйлийг нийтэд харуулах зөвшөөрөл**.
- Албан ёсны хичээлийн хуваарь (одоогоор гараар эсвэл админаар оруулна). Их сургуулийн хуваарийн API байгаа эсэх тодорхойгүй — **API зохиож оруулаагүй**; `DataApi` интерфейсээр нэмэх боломжтой.
- Батлагдсан удирдамж PDF-үүд, тэнхимийн лого, давхрын зураг.
- Имэйл илгээх домэйн (ж: `ismd.ufe.edu.mn`)-ийг Resend дээр баталгаажуулах (IT хэлтсийн DNS зөвшөөрөл).
- Оюутны хувийн мэдээллийг хадгалах хугацааны бодлого.

## 8. Дараагийн алхмууд / Not in this version

- 5-р үе шат: CSV/Excel хуваарь импорт, QR код, аналитик, их сургуулийн API.
- Content Editor / Request Manager эрх (одоо Super Admin + Admin гэж хялбарчилсан; `admin_users.role` болон RLS-д нэмэхэд бэлэн).
- CAPTCHA (одоо: idempotency + rate limit). Олон нийтэд нээлттэй URL болгох бол Cloudflare Turnstile нэмэхийг зөвлөнө.
- Галерейн тусгай харагдац (файлын сан `gallery` ангилалтай бэлэн).
- Тусгай форм дээр `student_name`, `student_id`, `email` гэсэн түлхүүртэй талбар ашиглавал хүсэлтийн жагсаалтад нэр/и-мэйл автоматаар гарч, баталгаажуулах имэйл илгээгдэнэ.

## Киоскийн UI зарчим / Kiosk UI guidelines
Frank Mayer / Acquire Digital-ийн киоскийн UI зөвлөмжийг баримталсан:
- **Алхам бүрт заавар:** хуудас бүрийн гарчгийн доор "юу хийх вэ" гэсэн нэг мөр (ж: "Үйлчилгээгээ сонгоно уу").
- **Гол навигаци баруун талд:** "Нүүр" (тодруулсан), "Буцах", "Хайх" нь доод мөрийн баруун талд; "Хүртээмж", "Тусламж" зүүн талд.
- **Шууд хариу үйлдэл:** дарахад товч агшина; маягтад заавал бөглөх талбарын явцын мөр (2 / 8), бөглөсөн талбар бүрт ногоон тэмдэг.
- **Хүртээмжтэй горим:** өндөр контраст (хар/цагаан/шар), том бичиг, агуулга дэлгэцийн доод хэсгээс эхэлнэ (тэргэнцэртэй хүнд хүрэхэд хялбар). Сесс дуусахад автоматаар унтарна.
- **Фонт:** англи горимд Lexend (киоскт уншигдах чадвар сайн). Lexend кирилл үсэггүй тул монгол горимд Inter хэвээр.
- Хөдөлгөөнт эффект богино (150–380 мс), `prefers-reduced-motion` үед унтарна.
