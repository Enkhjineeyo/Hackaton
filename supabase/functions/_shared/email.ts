// Bilingual email templates. Dependency-free (shared by Edge Functions and dev mode).

export interface EmailContent {
  subject: string;
  html: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function layout(inner: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#0b1f3a;color:#fff;padding:20px 24px;font-size:20px;font-weight:bold">ISMD CONNECT
<div style="font-size:12px;font-weight:normal;color:#67e8f9">Мэдээллийн системийн менежментийн тэнхим · СЭЗИС</div></td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.6">${inner}</td></tr>
<tr><td style="padding:16px 24px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0">
Энэ имэйлийг автоматаар илгээв. / This is an automated message.</td></tr>
</table></td></tr></table></body></html>`;
}

function rows(data: Record<string, string>): string {
  return `<table cellpadding="6" style="border-collapse:collapse;font-size:14px">${Object.entries(data)
    .map(([k, v]) => `<tr><td style="color:#64748b;vertical-align:top">${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join('')}</table>`;
}

export interface GuidelineLink {
  title: string;
  url: string;
}

export function confirmationEmail(p: {
  publicId: string;
  formTitleMn: string;
  formTitleEn: string | null;
  name: string | null;
  guideline?: GuidelineLink | null;
}): EmailContent {
  const g = p.guideline
    ? `<p style="background:#ecfeff;padding:12px;border-radius:8px">📄 <b>${esc(p.guideline.title)}</b><br>
<a href="${esc(p.guideline.url)}">${esc(p.guideline.url)}</a></p>`
    : '';
  return {
    subject: `[ISMD] Хүсэлт хүлээн авлаа / Request received — ${p.publicId}`,
    html: layout(`<p>Сайн байна уу${p.name ? ', ' + esc(p.name) : ''},</p>
<p>Таны <b>${esc(p.formTitleMn)}</b> амжилттай бүртгэгдлээ.<br>Хүсэлтийн дугаар: <b>${esc(p.publicId)}</b></p>
${g}
<hr style="border:none;border-top:1px solid #e2e8f0">
<p>Hello${p.name ? ' ' + esc(p.name) : ''},</p>
<p>Your <b>${esc(p.formTitleEn ?? p.formTitleMn)}</b> has been received.<br>Request ID: <b>${esc(p.publicId)}</b></p>`),
  };
}

export function adminNotificationEmail(p: {
  publicId: string;
  formTitleMn: string;
  summary: Record<string, string>;
  adminUrl?: string | null;
}): EmailContent {
  return {
    subject: `[ISMD] Шинэ хүсэлт: ${p.formTitleMn} — ${p.publicId}`,
    html: layout(`<p>Киоскоор шинэ хүсэлт ирлээ / New kiosk submission.</p>
<p><b>${esc(p.formTitleMn)}</b> · ${esc(p.publicId)}</p>${rows(p.summary)}
${p.adminUrl ? `<p><a href="${esc(p.adminUrl)}">Админ самбарт нээх / Open in admin</a></p>` : ''}`),
  };
}

export function meetingRequestEmail(p: {
  publicId: string;
  instructorName: string;
  summary: Record<string, string>;
}): EmailContent {
  return {
    subject: `[ISMD] Уулзалтын хүсэлт / Meeting request — ${p.publicId}`,
    html: layout(`<p>Эрхэм ${esc(p.instructorName)},</p>
<p>Оюутан тантай уулзах хүсэлт илгээлээ. / A student has requested a meeting with you.</p>${rows(p.summary)}
<p style="color:#64748b;font-size:13px">Хариу өгөхдөө оюутны и-мэйл рүү шууд бичнэ үү. / Please reply to the student's email directly.</p>`),
  };
}

export const STATUS_LABELS: Record<string, [string, string]> = {
  new: ['Шинэ', 'New'],
  under_review: ['Хянагдаж байна', 'Under review'],
  approved: ['Зөвшөөрсөн', 'Approved'],
  rejected: ['Татгалзсан', 'Rejected'],
  completed: ['Шийдвэрлэсэн', 'Completed'],
  cancelled: ['Цуцалсан', 'Cancelled'],
};

export function statusUpdateEmail(p: { publicId: string; status: string; message: string; name: string | null }): EmailContent {
  const [mn, en] = STATUS_LABELS[p.status] ?? [p.status, p.status];
  return {
    subject: `[ISMD] Хүсэлтийн төлөв: ${mn} / Status: ${en} — ${p.publicId}`,
    html: layout(`<p>Сайн байна уу${p.name ? ', ' + esc(p.name) : ''} / Hello,</p>
<p>Хүсэлт <b>${esc(p.publicId)}</b>-ийн төлөв: <b>${mn}</b> / Status of your request: <b>${en}</b></p>
${p.message ? `<p style="background:#f8fafc;padding:12px;border-radius:8px;white-space:pre-wrap">${esc(p.message)}</p>` : ''}`),
  };
}

export function lookupCodeEmail(p: { code: string; name: string | null; minutes: number }): EmailContent {
  return {
    subject: `[ISMD] Баталгаажуулах код / Verification code: ${p.code}`,
    html: layout(`<p>Сайн байна уу${p.name ? ', ' + esc(p.name) : ''},</p>
<p>ISMD Connect киоск дээр өөрийн мэдээллийг харах код:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#f1f5f9;padding:16px;text-align:center;border-radius:8px">${esc(p.code)}</p>
<p>Код ${p.minutes} минутын турш хүчинтэй. Хэрэв та өөрөө хүсээгүй бол энэ имэйлийг үл тоомсорлоно уу.</p>
<hr style="border:none;border-top:1px solid #e2e8f0">
<p>Your code to view your information on the ISMD Connect kiosk is <b>${esc(p.code)}</b>. It is valid for ${p.minutes} minutes. If you did not request it, ignore this email.</p>`),
  };
}
