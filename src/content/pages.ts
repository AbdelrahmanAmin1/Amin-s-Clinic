/** Wording of the public pages. Medical text here needs the doctor's approval. */
import type { Lang } from '../lib/cairo';

export const pages = {
  ar: {
    dir: 'rtl',
    home: '/',
    other: { lang: 'en', label: 'English', home: '/en/' },
    name: 'د. أمين عبد الباقي',
    /** Two lines of the Kufic lockup. */
    lockup: ['د. أمين', 'عبد الباقي'],
    role: 'أستاذ واستشاري أمراض الكبد والجهاز الهضمي والأمراض المعدية',
    title: 'د. أمين عبد الباقي | استشاري أمراض الكبد والجهاز الهضمي والأمراض المعدية',
    description:
      'د. أمين عبد الباقي، أستاذ واستشاري متخصص في أمراض الكبد والجهاز الهضمي والأمراض المعدية. عيادة عين شمس، القاهرة.',
    /** Follows the description, depending on how patients can book right now. */
    booking: { online: 'اعرف الأدوار المتاحة واحجز دورك من الموقع.', phone: 'المواعيد والعنوان ورقم الحجز.' },
    skip: 'انتقل إلى المحتوى',
    menu: 'أقسام الموقع',
    nav: { book: 'الحجز', care: 'التخصصات', doctor: 'الدكتور', research: 'الأبحاث', visit: 'العنوان' },
  },
  en: {
    dir: 'ltr',
    home: '/en/',
    other: { lang: 'ar', label: 'العربية', home: '/' },
    name: 'Dr. Amin Abdelbaki',
    lockup: ['Dr. Amin', 'Abdelbaki'],
    role: 'Professor and consultant in liver, digestive and infectious diseases',
    title: 'Dr. Amin Abdelbaki | Hepatology, Gastroenterology & Infectious Diseases',
    description:
      'Dr. Amin Abdelbaki, professor and consultant in liver, gastrointestinal and infectious diseases. Clinic in Ain Shams, Cairo.',
    booking: { online: 'See which turns are free and book yours online.', phone: 'Hours, address and phone booking.' },
    skip: 'Skip to content',
    menu: 'Sections',
    nav: { book: 'Booking', care: 'Care', doctor: 'The doctor', research: 'Research', visit: 'Visit' },
  },
} as const satisfies Record<Lang, unknown>;
