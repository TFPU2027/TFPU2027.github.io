import { describe, it, expect } from 'vitest';
import { canSubmit, contentSchema, profileInput, isVisible } from '../../functions/src/domain';
import { validateRoster, parseTable } from '../../src/lib/roster';
import { toICS, googleCalendarUrl } from '../../src/lib/calendar';
import { fromZonedTime } from 'date-fns-tz';
describe('trusted domain validation', () => {
  it('rejects self-assigned privileges in registration', () => {
    expect(
      profileInput.safeParse({
        firstName: 'Ana',
        lastName: 'Anić',
        studentId: '',
        program: '',
        role: 'administrator',
      }).success,
    ).toBe(false);
  });
  it('requires a real assignment deadline', () => {
    expect(contentSchema.safeParse({ kind: 'assignment', title: 'Rad' }).success).toBe(false);
  });
  it('rejects executable links', () => {
    expect(
      contentSchema.safeParse({ kind: 'material', title: 'Rad', url: 'javascript:alert(1)' })
        .success,
    ).toBe(false);
  });
  it('does not accept a backwards calendar interval', () => {
    expect(
      contentSchema.safeParse({
        kind: 'event',
        title: 'Nastava',
        startsAt: '2026-11-01T12:00Z',
        endsAt: '2026-11-01T11:00Z',
      }).success,
    ).toBe(false);
  });
  it('checks publication and deadlines with supplied server time', () => {
    const a = contentSchema.parse({
      kind: 'assignment',
      title: 'Rad',
      published: true,
      publishAt: 100,
      deadline: 200,
    });
    expect(canSubmit(a, 150)).toBe(true);
    expect(canSubmit(a, 201)).toBe(false);
    expect(canSubmit({ ...a, allowLate: true }, 201)).toBe(true);
    expect(canSubmit({ ...a, published: false }, 150)).toBe(false);
    expect(canSubmit(a, 99)).toBe(false);
    expect(isVisible({ ...a, expiresAt: 140 }, 150)).toBe(false);
  });
});
describe('roster import', () => {
  it('handles quoted CSV, private addresses, duplicates and invalid rows', () => {
    const rows = parseTable(
      'name,email\n"Anić, Ana",ana@gmail.com\nAna,ANA@gmail.com\nIvo,invalid',
    );
    const result = validateRoster(rows.slice(1), {
      name: 0,
      email: 1,
      privateEmail: -1,
      studentId: -1,
      group: -1,
    });
    expect(result.valid).toHaveLength(1);
    expect(result.valid[0].name).toBe('Anić, Ana');
    expect(result.errors).toHaveLength(2);
  });
  it('preserves leading zeroes in student identifiers', () => {
    const result = validateRoster([['Ana', 'ana@example.com', '001234']], {
      name: 0,
      email: 1,
      privateEmail: -1,
      studentId: 2,
      group: -1,
    });
    expect(result.valid[0].studentId).toBe('001234');
  });
});
describe('calendar export', () => {
  it('exports absolute dates across Zagreb daylight saving boundaries', () => {
    const winter = fromZonedTime('2026-11-27T16:00', 'Europe/Zagreb').toISOString();
    const summer = fromZonedTime('2026-10-23T16:00', 'Europe/Zagreb').toISOString();
    expect(winter).toBe('2026-11-27T15:00:00.000Z');
    expect(summer).toBe('2026-10-23T14:00:00.000Z');
    const event = {
      ...contentSchema.parse({
        kind: 'event',
        title: 'Tema, 1; 2',
        body: 'Prvi\nDrugi',
        startsAt: winter,
        endsAt: '2026-11-27T17:00:00Z',
      }),
      id: 'event-1',
    };
    const ics = toICS([event]);
    expect(ics).toContain('DTSTART:20261127T150000Z');
    expect(ics).toContain('SUMMARY:Tema\\, 1\\; 2');
    expect(ics).toContain('DESCRIPTION:Prvi\\nDrugi');
    expect(googleCalendarUrl(event)).toContain('ctz=Europe%2FZagreb');
  });
});
