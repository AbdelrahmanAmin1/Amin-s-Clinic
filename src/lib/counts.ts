/** Counted phrases. Arabic nouns change form with the number, so each has its own rule. */
import { digits, type Lang } from './cairo';

export function freeTurns(free: number, total: number, lang: Lang): string {
  if (lang === 'en') {
    if (free === 0) return 'No turns left';
    return `${free} of ${total} turns ${free === 1 ? 'is' : 'are'} free`;
  }
  const of = `من ${digits(total, 'ar')}`;
  if (free === 0) return 'اكتمل العدد';
  if (free === 1) return `دور واحد متاح ${of}`;
  if (free === 2) return `دوران متاحان ${of}`;
  if (free <= 10) return `${digits(free, 'ar')} أدوار متاحة ${of}`;
  return `${digits(free, 'ar')} دورًا متاحًا ${of}`;
}

/** The same without the total, for small spaces. */
export function freeShort(free: number, lang: Lang): string {
  if (lang === 'en') return free === 0 ? 'Full' : `${free} free`;
  if (free === 0) return 'اكتمل العدد';
  if (free === 1) return 'دور واحد متاح';
  if (free === 2) return 'دوران متاحان';
  if (free <= 10) return `${digits(free, 'ar')} أدوار متاحة`;
  return `${digits(free, 'ar')} دورًا متاحًا`;
}

export function peopleAhead(n: number, lang: Lang): string {
  if (lang === 'en') {
    if (n === 0) return 'You are next';
    return `${n} ${n === 1 ? 'person' : 'people'} ahead of you`;
  }
  if (n === 0) return 'أنت التالي';
  if (n === 1) return 'أمامك شخص واحد';
  if (n === 2) return 'أمامك شخصان';
  if (n <= 10) return `أمامك ${digits(n, 'ar')} أشخاص`;
  return `أمامك ${digits(n, 'ar')} شخصًا`;
}

export function patients(n: number, lang: Lang): string {
  if (lang === 'en') return n === 0 ? 'No patients' : `${n} ${n === 1 ? 'patient' : 'patients'}`;
  if (n === 0) return 'لا يوجد مرضى';
  if (n === 1) return 'مريض واحد';
  if (n === 2) return 'مريضان';
  if (n <= 10) return `${digits(n, 'ar')} مرضى`;
  return `${digits(n, 'ar')} مريضًا`;
}

export function papers(n: number, lang: Lang): string {
  if (lang === 'en') return `${n} ${n === 1 ? 'paper' : 'papers'}`;
  if (n === 1) return 'بحث واحد';
  if (n === 2) return 'بحثان';
  if (n <= 10) return `${digits(n, 'ar')} أبحاث`;
  return `${digits(n, 'ar')} بحثًا`;
}
