import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { addDays, cairoInstant, cairoNow, clinicNow, isClock, isDay, sayDay, sayHours, sayTime, span, toClock, weekday } from '../../src/lib/cairo';
import { calendarFile } from '../../src/lib/ics';

describe('Cairo time', () => {
  it('is two hours ahead of UTC in winter and three in summer', () => {
    expect(cairoNow(new Date('2026-12-24T16:00:00Z'))).toEqual({ day: '2026-12-24', clock: '18:00' });
    expect(cairoNow(new Date('2026-07-01T15:00:00Z'))).toEqual({ day: '2026-07-01', clock: '18:00' });
  });

  it('changes day at midnight in Cairo, not in UTC', () => {
    expect(cairoNow(new Date('2026-12-24T21:59:00Z')).day).toBe('2026-12-24');
    expect(cairoNow(new Date('2026-12-24T22:00:00Z'))).toEqual({ day: '2026-12-25', clock: '00:00' });
  });

  it('turns a Cairo time back into the right moment on both sides of the clock change', () => {
    expect(cairoInstant('2026-12-26', '18:00').toISOString()).toBe('2026-12-26T16:00:00.000Z');
    expect(cairoInstant('2027-06-05', '18:00').toISOString()).toBe('2027-06-05T15:00:00.000Z');
    // Egypt moves its clocks on the last Friday of April and the last Thursday of October.
    for (const day of ['2027-04-29', '2027-04-30', '2027-05-01', '2027-10-27', '2027-10-28', '2027-10-29']) {
      expect(cairoNow(cairoInstant(day, '18:30'))).toEqual({ day, clock: '18:30' });
    }
  });

  it('keeps a late evening on the same clinic day until 4 AM', () => {
    expect(clinicNow(new Date('2026-12-24T21:30:00Z'))).toEqual({ day: '2026-12-24', minutes: 23 * 60 + 30 });
    expect(clinicNow(new Date('2026-12-24T22:30:00Z'))).toEqual({ day: '2026-12-24', minutes: 24 * 60 + 30 });
    expect(clinicNow(new Date('2026-12-25T02:00:00Z'))).toEqual({ day: '2026-12-25', minutes: 4 * 60 });
  });

  it('counts on past midnight', () => {
    expect(span({ opens: '18:00', closes: '21:00' })).toEqual({ start: 1080, end: 1260 });
    expect(span({ opens: '20:30', closes: '00:30' })).toEqual({ start: 1230, end: 1470 });
    expect(toClock(1470)).toBe('00:30');
  });

  it('knows its weekdays and month ends', () => {
    expect(weekday('2026-12-26')).toBe(6);
    expect(weekday('2026-12-27')).toBe(0);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('refuses dates and times that do not exist', () => {
    expect(isDay('2026-02-30')).toBe(false);
    expect(isDay('2026-2-3')).toBe(false);
    expect(isDay('2026-12-26')).toBe(true);
    expect(isClock('24:00')).toBe(false);
    expect(isClock('6:00')).toBe(false);
    expect(isClock('18:00')).toBe(true);
  });
});

describe.each(['UTC', 'America/Los_Angeles', 'Pacific/Auckland'])('on a server set to %s', (zone) => {
  const before = process.env.TZ;
  beforeAll(() => { process.env.TZ = zone; });
  afterAll(() => { if (before === undefined) delete process.env.TZ; else process.env.TZ = before; });

  it('is still Cairo that decides the day', () => {
    // First make sure the zone really changed, or this would prove nothing.
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
    expect(new Date('2026-12-24T12:00:00Z').getHours()).toBe({ UTC: 12, 'America/Los_Angeles': 4, 'Pacific/Auckland': 1 }[zone]);

    expect(cairoNow(new Date('2026-12-24T22:00:00Z'))).toEqual({ day: '2026-12-25', clock: '00:00' });
    expect(cairoInstant('2027-06-05', '18:00').toISOString()).toBe('2027-06-05T15:00:00.000Z');
    expect(weekday('2026-12-26')).toBe(6);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(sayDay('2026-12-26', 'en')).toBe('Saturday 26 December');
  });
});

describe('writing times out', () => {
  it('says hours the way people do', () => {
    expect(sayHours('18:00', '21:00', 'en')).toBe('6 to 9 PM');
    expect(sayHours('18:00', '21:00', 'ar')).toBe('من ٦ إلى ٩ مساءً');
    expect(sayHours('20:30', '00:00', 'en')).toBe('8:30 PM to 12 AM');
    expect(sayHours('20:30', '00:00', 'ar')).toBe('من ٨:٣٠ مساءً إلى ١٢ منتصف الليل');
    expect(sayTime('00:30', 'ar')).toBe('١٢:٣٠ بعد منتصف الليل');
  });

  it('writes days in both languages', () => {
    expect(sayDay('2026-12-26', 'en')).toBe('Saturday 26 December');
    expect(sayDay('2026-12-26', 'ar')).toBe('السبت ٢٦ ديسمبر');
    expect(sayDay('2026-12-26', 'en', 'month')).toBe('Dec');
    expect(sayDay('2026-12-26', 'ar', 'month')).toBe('ديسمبر');
  });
});

describe('calendar file', () => {
  const file = calendarFile(
    {
      id: 'abc', start: new Date('2026-12-26T17:00:00Z'), end: new Date('2026-12-26T17:30:00Z'),
      title: 'الدور ٥ · د. أمين عبد الباقي', place: '٢أ عين شمس، حلمية الزيتون, القاهرة',
      notes: 'الوقت تقريبي، وقد يتقدم الدور أو يتأخر.\nاتصل بالعيادة', url: 'https://example.com/t/abc', remind: 120,
    },
    new Date('2026-12-24T08:00:00Z'),
  );

  it('holds the right moment', () => {
    expect(file).toContain('DTSTART:20261226T170000Z');
    expect(file).toContain('DTEND:20261226T173000Z');
  });

  it('folds long lines without breaking letters', () => {
    const lines = file.split('\r\n');
    for (const line of lines) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    const whole = file.replaceAll('\r\n ', '');
    expect(whole).toContain('DESCRIPTION:الوقت تقريبي، وقد يتقدم الدور أو يتأخر.\\nاتصل بالعيادة');
    expect(whole).toContain('حلمية الزيتون\\, القاهرة');
  });
});
