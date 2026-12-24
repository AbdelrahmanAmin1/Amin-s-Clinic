import { describe, expect, test } from 'vitest';
import { groupWeek, sayDays, sayGroup } from '../../src/lib/week';

const day = (weekday: number, open = true, opens = '18:00', closes = '21:00') => ({ weekday, open, opens, closes });
const usual = [0, 1, 2, 3, 4, 5, 6].map((n) => day(n, n !== 4 && n !== 5));

describe('the week as a patient reads it', () => {
  test('neighbouring days with the same hours become one line, from Saturday', () => {
    expect(groupWeek(usual).map((g) => g.days)).toEqual([[6, 0, 1, 2, 3], [4, 5]]);
  });

  test('a day with other hours gets its own line', () => {
    const week = usual.map((d) => (d.weekday === 1 ? day(1, true, '19:00', '22:00') : d));
    expect(groupWeek(week).map((g) => g.days)).toEqual([[6, 0], [1], [2, 3], [4, 5]]);
  });

  test('closed days stay together whatever hours they had', () => {
    const week = usual.map((d) => (d.weekday === 5 ? day(5, false, '10:00', '12:00') : d));
    expect(groupWeek(week)).toHaveLength(2);
  });

  test('reads naturally in both languages', () => {
    const [open, shut] = groupWeek(usual);
    expect(sayDays(open!.days, 'en')).toBe('Saturday to Wednesday');
    expect(sayDays(open!.days, 'ar')).toBe('من السبت إلى الأربعاء');
    expect(sayDays(shut!.days, 'en')).toBe('Thursday and Friday');
    expect(sayDays(shut!.days, 'ar')).toBe('الخميس والجمعة');
    expect(sayDays([1], 'en')).toBe('Monday');
    expect(sayGroup(open!, 'en')).toBe('6 to 9 PM');
    expect(sayGroup(shut!, 'ar')).toBe('مغلق');
  });
});
