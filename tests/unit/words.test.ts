import { describe, expect, it } from 'vitest';
import { freeTurns, patients, peopleAhead } from '../../src/lib/counts';
import { anyPhone, egyptianMobile, international, personName } from '../../src/lib/phone';
import { OPENING, field, ring, windows } from '../../src/lib/lattice';
import { network, visitor } from '../../src/server/limits';

describe('phone numbers', () => {
  it.each([
    '01012345678', '0101 234 5678', '010-1234-5678', '+201012345678', '00201012345678', '201012345678', '1012345678',
    '٠١٠١٢٣٤٥٦٧٨', '+٢٠١٠١٢٣٤٥٦٧٨', '۰۱۰۱۲۳۴۵۶۷۸', ' (010) 1234 5678 ',
  ])('reads %s as one mobile', (typed) => {
    expect(egyptianMobile(typed)).toBe('01012345678');
  });

  it.each(['', '0101234567', '010123456789', '01312345678', '0227788541', '+441012345678', 'hello', '010+12345678'])(
    'refuses %s as a mobile',
    (typed) => expect(egyptianMobile(typed)).toBeNull(),
  );

  it('lets the clinic type a landline or a foreign number', () => {
    expect(anyPhone('02 2778 8541')).toBe('0227788541');
    expect(anyPhone('+966 50 123 4567')).toBe('+966501234567');
    expect(anyPhone('12')).toBeNull();
  });

  it('writes numbers for WhatsApp', () => {
    expect(international('01012345678')).toBe('+201012345678');
    expect(international('0227788541')).toBe('+20227788541');
    expect(international('+966501234567')).toBe('+966501234567');
  });
});

describe('names', () => {
  it('tidies spaces and hidden characters', () => {
    expect(personName('  منى \u202e  أحمد ')).toBe('منى أحمد');
    expect(personName("Mona O'Neil-Ahmed")).toBe("Mona O'Neil-Ahmed");
  });
  it('refuses what is not a name', () => {
    for (const bad of ['', ' ', 'a', '123', '...', 'x'.repeat(61)]) expect(personName(bad)).toBeNull();
  });
});

describe('Arabic counts', () => {
  it('uses the right form for each number', () => {
    expect(freeTurns(1, 12, 'ar')).toBe('دور واحد متاح من ١٢');
    expect(freeTurns(2, 12, 'ar')).toBe('دوران متاحان من ١٢');
    expect(freeTurns(8, 12, 'ar')).toBe('٨ أدوار متاحة من ١٢');
    expect(freeTurns(11, 12, 'ar')).toBe('١١ دورًا متاحًا من ١٢');
    expect(peopleAhead(0, 'ar')).toBe('أنت التالي');
    expect(peopleAhead(2, 'ar')).toBe('أمامك شخصان');
    expect(patients(3, 'ar')).toBe('٣ مرضى');
    expect(patients(12, 'ar')).toBe('١٢ مريضًا');
  });
  it('and in English', () => {
    expect(freeTurns(1, 12, 'en')).toBe('1 of 12 turns is free');
    expect(freeTurns(8, 12, 'en')).toBe('8 of 12 turns are free');
    expect(peopleAhead(1, 'en')).toBe('1 person ahead of you');
  });
});

describe('the lattice', () => {
  it('gives twelve turns one ring around the portrait and thirty turns two', () => {
    expect(ring(2)).toHaveLength(12);
    expect(windows(12).every((c) => c.ring === 2)).toBe(true);
    expect(windows(30)).toHaveLength(30);
    expect(windows(99)).toHaveLength(30);
    expect(OPENING).toHaveLength(7);
  });
  it('never puts two turns in one window', () => {
    const at = new Set(windows(30).map((c) => `${c.q},${c.r}`));
    expect(at.size).toBe(30);
    for (const c of OPENING) expect(at.has(`${c.q},${c.r}`)).toBe(false);
    expect(field(3)).toHaveLength(37);
  });
  it('starts at the top and goes clockwise', () => {
    const [first, second] = windows(12);
    expect(Math.abs(first!.x)).toBeLessThan(1e-9);
    expect(first!.y).toBeLessThan(0);
    expect(second!.x).toBeGreaterThan(0);
  });
});

describe('telling visitors apart', () => {
  it('counts one IPv6 home as one visitor', () => {
    expect(network('2a02:aa8:1:2:3:4:5:6')).toBe('2a02:aa8:1:2');
    expect(network('2a02:aa8:1:2::9')).toBe('2a02:aa8:1:2');
    expect(network('::1')).toBe('0:0:0:0');
    expect(network('::ffff:41.32.1.9')).toBe('41.32.1.9');
    expect(network('41.32.1.9')).toBe('41.32.1.9');
  });
  it('believes a forwarded address only behind our own proxy, and only the last one', () => {
    const request = new Request('http://x/', { headers: { 'x-forwarded-for': '6.6.6.6, 41.32.1.9' } });
    delete process.env.TRUST_PROXY;
    expect(visitor(request, '10.0.0.2')).toBe('10.0.0.2');
    process.env.TRUST_PROXY = '1';
    expect(visitor(request, '10.0.0.2')).toBe('41.32.1.9');
    delete process.env.TRUST_PROXY;
  });
});
