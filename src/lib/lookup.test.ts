import { describe, expect, it } from 'vitest';
import { LOOKUP, maskEmail, requestLookupCode, verifyLookupCode, type LookupStore } from '@shared/lookup';

function memoryStore(known: Record<string, string>) {
  const codes: { id: string; student_code: string; email: string; code_hash: string; expires_at: string; attempts: number; used_at: string | null; created_at: string }[] = [];
  const sent: { to: string; subject: string }[] = [];
  let clock = new Date('2026-12-07T10:00:00Z');
  const store: LookupStore = {
    contactFor: async (c) => (known[c] ? { email: known[c], name: 'Test' } : null),
    countCodesSince: async (c, since) => codes.filter((x) => x.student_code === c && x.created_at >= since).length,
    saveCode: async (row) => { codes.unshift({ ...row, id: String(codes.length), attempts: 0, used_at: null, created_at: clock.toISOString() }); },
    latestCode: async (c) => codes.find((x) => x.student_code === c) ?? null,
    updateCode: async (id, patch) => { Object.assign(codes.find((x) => x.id === id)!, patch); },
    overview: async (c) => ({ student_code: c, student_name: 'Test', requests: [] }),
    sendEmail: async (to, content) => { sent.push({ to, subject: content.subject }); return 'sent'; },
  };
  return { store, codes, sent, setClock: (d: Date) => (clock = d), now: () => clock };
}
const codeFrom = (subject: string) => subject.match(/(\d{6})$/)![1];

describe('student lookup (My information)', () => {
  it('emails a code and accepts it once', async () => {
    const m = memoryStore({ B231940001: 'bat@example.com' });
    const r = await requestLookupCode(m.store, 'b231940001', m.now());
    expect(r).toMatchObject({ ok: true, masked_email: 'b••@example.com', delivery: 'sent' });
    expect(m.codes[0].code_hash).not.toContain(codeFrom(m.sent[0].subject)); // only a hash is stored
    const code = codeFrom(m.sent[0].subject);
    expect((await verifyLookupCode(m.store, 'B231940001', code, m.now())).ok).toBe(true);
    expect(await verifyLookupCode(m.store, 'B231940001', code, m.now())).toMatchObject({ ok: false, error: 'wrong_code' }); // single use
  });

  it('answers the same way for unknown student codes and sends nothing', async () => {
    const m = memoryStore({});
    expect(await requestLookupCode(m.store, 'B000000000', m.now())).toEqual({ ok: true, masked_email: null, delivery: null });
    expect(m.sent).toHaveLength(0);
  });

  it('locks after too many wrong attempts and expires codes', async () => {
    const m = memoryStore({ B231940001: 'bat@example.com' });
    await requestLookupCode(m.store, 'B231940001', m.now());
    const good = codeFrom(m.sent[0].subject);
    const bad = good === '000000' ? '111111' : '000000';
    for (let i = 0; i < LOOKUP.maxAttempts; i++) await verifyLookupCode(m.store, 'B231940001', bad, m.now());
    expect(await verifyLookupCode(m.store, 'B231940001', good, m.now())).toMatchObject({ ok: false, error: 'too_many_attempts' });

    await requestLookupCode(m.store, 'B231940001', m.now());
    const later = new Date(m.now().getTime() + (LOOKUP.codeMinutes + 1) * 60_000);
    expect(await verifyLookupCode(m.store, 'B231940001', codeFrom(m.sent[1].subject), later)).toMatchObject({ ok: false, error: 'expired' });
  });

  it('rate limits code requests and rejects bad input', async () => {
    const m = memoryStore({ B231940001: 'bat@example.com' });
    for (let i = 0; i < LOOKUP.maxCodesPerWindow; i++) await requestLookupCode(m.store, 'B231940001', m.now());
    expect(await requestLookupCode(m.store, 'B231940001', m.now())).toEqual({ ok: false, error: 'rate_limited' });
    expect(await requestLookupCode(m.store, "x' or 1=1", m.now())).toEqual({ ok: false, error: 'invalid_code_format' });
    expect(maskEmail('a@b.mn')).toBe('a••@b.mn');
  });
});
