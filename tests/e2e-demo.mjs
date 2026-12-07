// End-to-end walk-through of the MVP acceptance scenarios in DEV MODE.
// Usage: npm run dev (in another terminal), then: node tests/e2e-demo.mjs [baseUrl] [screenshotDir]
import { createRequire } from 'node:module';
// Uses a globally installed Playwright if the project does not depend on it
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = process.argv[2] ?? 'http://localhost:5173';
const SHOTS = process.argv[3] ?? null;
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, timezoneId: 'Europe/London' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let n = 0;
let admin;
const shot = async (name) => {
  if (!SHOTS) return;
  await page.waitForTimeout(400); // let the fade-in finish
  await page.screenshot({ path: `${SHOTS}/${String(++n).padStart(2, '0')}-${name}.png` });
};
const adminShot = async (name) => {
  if (!SHOTS) return;
  await admin.waitForTimeout(300);
  await admin.screenshot({ path: `${SHOTS}/${String(++n).padStart(2, '0')}-${name}.png` });
};
const step = (s) => console.log('✓', s);
const tap = (text) => page.getByRole('button', { name: text }).first().click();

await page.goto(BASE + '/');
await page.getByText('ISMD').first().waitFor();
await shot('home-mn');
step('1. Kiosk home (MN)');
await tap('English');
await page.getByText('Department Information').first().waitFor();
await shot('home-en');
step('1. Language switch to English');

await tap('Announcements & News');
await page.getByText('The Last Login ISMD').first().waitFor();
await shot('announcements');
await page.getByText('The Last Login ISMD').first().click();
await page.getByText('Catering').first().waitFor();
step('2. Announcements (real department events)');
await tap('Home');

await tap('Teachers & Courses');
await shot('teachers');
await page.getByPlaceholder('Search by instructor name').fill('Саранчимэг');
await page.getByText('Н.Саранчимэг').first().click();
await page.getByText('Request a meeting').waitFor();
await shot('teacher-profile');
step('3. Instructor search + profile');
await tap('Home');

await tap('Classrooms & Live Schedule');
await page.getByText('Status is calculated from the timetable').waitFor();
await shot('classrooms');
await tap("Today's schedule");
await shot('today');
step('4-5. Classroom status + today\'s timetable');
await tap('Home');

await tap('Opportunities & Events');
await page.getByText('Winter Internship Program (Demo)').click();
await page.getByText('Open PDF').waitFor();
await shot('opportunity');
step('6. Internship opportunity with guideline');
await tap('Home');

await tap('Department Information');
await page.getByRole('button', { name: 'Gallery' }).click();
await page.locator('img[src^="/events/"]').first().waitFor();
await shot('department-gallery');
step('Department info + gallery (ISM Digital Museum photos)');
await tap('Home');

// 7. leave request
await tap('Requests & Services');
await page.getByText('Leave Request').click();
await page.locator('#field-student_name').fill('Bat Bold');
await page.locator('#field-student_id').fill('B231940001');
await page.locator('#field-email').fill('bat@example.com');
await shot('leave-form-keyboard');
await page.locator('#field-course_class').fill('ISM201 A');
await page.locator('#field-start_date').fill('2026-12-10');
await page.locator('#field-end_date').fill('2026-12-11');
await page.getByRole('button', { name: 'Illness' }).click();
await page.locator('#field-consent button').click();
await page.getByRole('button', { name: 'Submit' }).click();
await page.getByText('Your request has been successfully submitted').waitFor();
const id1 = await page.locator('.tracking-wider').innerText();
await shot('leave-success');
step(`7,10,11. Leave request saved → ${id1} (dev mode email logged as not sent)`);
await tap('Finish');

// validation check
await tap('English');
await tap('Requests & Services');
await page.getByText('Instructor Meeting Request').click();
await page.getByRole('button', { name: 'Submit' }).click();
await page.getByText('This field is required').first().waitFor();
await shot('validation');
await page.locator('#field-student_name').fill('Saraa');
await page.locator('#field-student_id').fill('B221940002');
await page.locator('#field-email').fill('saraa@example.com');
await page.getByRole('button', { name: /Саранчимэг/ }).first().click();
await page.locator('#field-preferred_date').fill('2026-12-12');
await page.locator('#field-preferred_time').fill('14:00');
await page.getByRole('button', { name: 'Thesis' }).click();
await page.locator('#field-consent button').click();
await page.getByRole('button', { name: 'Submit' }).click();
await page.getByText('Your request has been successfully submitted').waitFor();
step('8. Meeting request');
await tap('Finish');

await tap('English');
await tap('Requests & Services');
await page.getByText('Competition & Event Guideline').click();
await page.locator('#field-student_name').fill('Temuulen');
await page.locator('#field-student_id').fill('B241940003');
await page.locator('#field-email').fill('temuulen@example.com');
await page.getByRole('button', { name: 'ISMD Hackathon 2026 Guideline (Demo)' }).click();
if (await page.getByText('Unapproved draft').count()) throw new Error('unapproved file visible');
await page.locator('#field-consent button').click();
await page.getByRole('button', { name: 'Submit' }).click();
await page.getByText('Your request has been successfully submitted').waitFor();
step('9. Competition guideline request (only approved files offered)');
await tap('Finish');

// 12-13 admin
admin = await ctx.newPage();
await admin.goto(BASE + '/admin/login');
await admin.getByRole('button', { name: 'Нэвтрэх' }).click();
await admin.getByText('Хянах самбар').first().waitFor();
await adminShot('admin-dashboard');
await admin.getByRole('link', { name: 'Оюутны хүсэлт' }).click();
await admin.getByText(id1).click();
await admin.getByRole('button', { name: 'Хянагдаж байна' }).click();
await admin.getByText('new →').waitFor();
await adminShot('admin-request');
step('12-13. Admin sees request and changes status (history recorded)');

// My information: student ID -> one-time code -> own requests with status history
await page.bringToFront();
await page.goto(BASE + '/');
await tap('Миний мэдээлэл');
await page.locator('#me-student-code').fill('b231940001');
await tap('Код авах');
await page.locator('#me-code').waitFor();
const devCode = (await page.locator('.font-mono.text-2xl').innerText()).trim();
await page.locator('#me-code').fill(devCode);
await tap('Харах');
await page.getByText(id1).waitFor();
await page.getByText('Хянагдаж байна').first().waitFor();
await shot('my-information');
await tap('Гарах');
await page.locator('#me-student-code').waitFor();
if (await page.getByText(id1).count()) throw new Error('student data still visible after sign out');
step('My information: code check, own requests + status history, sign out clears data');

// 14-15 create form
await admin.getByRole('link', { name: 'Форм бүтээгч' }).click();
await admin.getByRole('button', { name: 'Шинэ форм' }).click();
const meta = admin.locator('.col-span-2').first();
await meta.locator('input').nth(0).fill('Семинарын бүртгэл');
await meta.locator('input').nth(1).fill('Seminar Registration');
await meta.locator('input').nth(4).fill('seminar-registration');
await meta.locator('select').first().selectOption('active');
await admin.getByRole('button', { name: 'Богино текст' }).click();
await admin.getByRole('button', { name: 'И-мэйл' }).click();
await admin.getByRole('button', { name: 'Зөвшөөрөл' }).click();
await adminShot('form-builder');
await admin.getByRole('button', { name: 'Хадгалах' }).click();
await admin.getByText('seminar-registration').waitFor();
step('14. Admin created and published a form');

await page.bringToFront();
await page.goto(BASE + '/');
await page.getByText('Семинарын бүртгэл').first().waitFor();
await shot('kiosk-new-form');
step('15. New form appears on kiosk home');

// 16-17 schedule update: mark room 303 unavailable
await admin.bringToFront();
await admin.getByRole('link', { name: 'Анги танхим' }).click();
await admin.getByRole('row', { name: /303/ }).getByRole('button').nth(0).click();
await admin.getByText('Ашиглах боломжгүй').locator('..').locator('input[type=checkbox]').check();
await admin.getByRole('button', { name: 'Хадгалах' }).click();
await admin.waitForTimeout(300);
await page.bringToFront();
await page.goto(BASE + '/classrooms');
await page.getByText('Ашиглах боломжгүй').first().waitFor();
step('16-17. Admin schedule/room change visible on kiosk');

// 18 idle reset (set short timeout as super admin)
await admin.bringToFront();
await admin.getByRole('button', { name: 'Гарах' }).click();
await admin.locator('input[type=email]').fill('superadmin@demo.local');
await admin.getByRole('button', { name: 'Нэвтрэх' }).click();
await admin.getByRole('link', { name: 'Системийн тохиргоо' }).click();
const nums = admin.locator('input[type=number]');
await nums.nth(0).fill('10');
await nums.nth(1).fill('20');
await admin.getByRole('button', { name: 'Хадгалах' }).click();
await admin.getByText('Хадгаллаа').waitFor();
await page.bringToFront();
await page.goto(BASE + '/');
await tap('English');
await tap('Requests & Services');
await page.getByText('Leave Request').click();
await page.locator('#field-student_name').fill('Private Person');
await page.getByText('Are you still there?').waitFor({ timeout: 15000 });
await shot('idle-warning');
await page.waitForURL(BASE + '/', { timeout: 15000 });
await page.getByText('Тэнхимийн мэдээлэл').first().waitFor();
if (await page.getByText('Private Person').count()) throw new Error('personal data still visible');
step('18. Idle warning, then session cleared and back to home (language reset to MN)');

console.log(errors.length ? `console errors:\n${errors.join('\n')}` : 'no console errors');
await browser.close();
