/** The doctor's career, from his CV. Needs his approval, above all which roles are current. */
import type { Lang } from '../lib/cairo';

/** A month as a point on a scale of years. */
const at = (year: number, month = 1) => year + (month - 1) / 12;

type Both = Record<Lang, string>;

export interface Post {
  title: Both;
  /** The whole story in words: the drawing beside it only shows it to scale. */
  text: Both;
  from: number;
  /** null while it goes on. */
  to: number | null;
  /** Where the role changed. */
  turns: { at: number; what: Both }[];
}

export const DEGREES: { year: number; what: Both }[] = [
  { year: 1986, what: { ar: 'بكالوريوس الطب والجراحة', en: 'Medical degree' } },
  { year: 1991, what: { ar: 'دبلوم طب الأطفال', en: 'Diploma in pediatrics' } },
  { year: 1993, what: { ar: 'ماجستير الطب المداري', en: 'Master’s in tropical medicine' } },
  { year: 2001, what: { ar: 'دكتوراه الطب المداري', en: 'Doctorate in tropical medicine' } },
];

export const POSTS: Post[] = [
  {
    title: { ar: 'مستشفى حميات العباسية', en: 'Abbassia Fever Hospital' },
    text: { ar: 'من طبيب مقيم إلى استشاري الأمراض المعدية.', en: 'From resident to consultant in infectious diseases.' },
    from: at(1988, 6),
    to: at(2002, 5),
    turns: [
      { at: at(1993, 2), what: { ar: 'أخصائي مساعد', en: 'Associate specialist' } },
      { at: at(1995, 2), what: { ar: 'أخصائي', en: 'Specialist' } },
      { at: at(2001, 9), what: { ar: 'استشاري', en: 'Consultant' } },
    ],
  },
  {
    title: { ar: 'المعهد القومي للكبد والأمراض المتوطنة', en: 'National Hepatology and Tropical Medicine Research Institute' },
    text: {
      ar: 'استشاري، ومدير الأقسام الداخلية من ٢٠٠٦ إلى ٢٠٢٠، ثم رئيس القسم حتى ٢٠٢٣، وأستاذ متفرغ منذ ذلك الوقت.',
      en: 'Consultant, manager of the in-patient units from 2006 to 2020, head of department until 2023, and professor emeritus since.',
    },
    from: at(2002, 5),
    to: null,
    turns: [
      { at: at(2006), what: { ar: 'مدير الأقسام الداخلية', en: 'Manager of the in-patient units' } },
      { at: at(2020, 8), what: { ar: 'رئيس القسم', en: 'Head of department' } },
      { at: at(2023, 10), what: { ar: 'أستاذ متفرغ', en: 'Professor emeritus' } },
    ],
  },
  {
    title: { ar: 'لجنة أخلاقيات البحث العلمي بالمعهد', en: 'The institute’s research ethics board' },
    text: { ar: 'عضو، ثم رئيس اللجنة منذ ٢٠١٨.', en: 'Member, then chair since 2018.' },
    from: at(2007),
    to: null,
    turns: [{ at: at(2018), what: { ar: 'رئيس اللجنة', en: 'Chair' } }],
  },
  {
    title: { ar: 'لجنة الموافقة على التبرع بالأعضاء', en: 'Organ donation approval committee' },
    text: { ar: 'رئيس اللجنة، وزارة الصحة والسكان.', en: 'Chair, Ministry of Health and Population.' },
    from: at(2024, 3),
    to: null,
    turns: [],
  },
];

export const doctor = {
  ar: {
    /** The year is set apart because the Kufic face has no clear numerals. */
    heading: ['في الطب منذ', '١٩٨٦'],
    bio: [
      'قضى د. أمين أربعة عقود بين المرضى والبحث والتدريس، أولًا في مستشفى حميات العباسية ثم في المعهد القومي للكبد والأمراض المتوطنة.',
      'يحرص على تشخيص دقيق ومتابعة مستمرة، وتعامل إنساني ومهني مع كل مريض.',
    ],
    photo: 'د. أمين عبد الباقي يلقي كلمة في مؤتمر علمي',
    also: 'وهو أيضًا',
    roles: [
      'عضو مجلس إدارة معهد تيودور بلهارس للأبحاث',
      'عضو مجلس إدارة الجمعية المصرية للحميات والأمراض المعدية',
      'عضو اللجنة القومية للاستخدام الرشيد لمضادات الميكروبات بهيئة الدواء المصرية',
      'محاضر وممتحن في البورد المصري',
      'صاحب خبرة في الموجات الصوتية على البطن',
    ],
    study: 'جامعة عين شمس',
    now: 'الآن',
    years: (from: string, to: string | null) => (to ? `${from} إلى ${to}` : `${from} حتى الآن`),
  },
  en: {
    heading: ['In medicine since', '1986'],
    bio: [
      'Dr. Amin has spent four decades between patients, research and teaching, first at Abbassia Fever Hospital and then at the National Hepatology and Tropical Medicine Research Institute.',
      'He is committed to accurate diagnosis and continuous follow-up, with a professional and compassionate approach to every patient.',
    ],
    photo: 'Dr. Amin Abdelbaki speaking at a medical conference',
    also: 'He is also',
    roles: [
      'Board member, Theodor Bilharz Research Institute',
      'Board member, Egyptian Society of Fever and Infectious Diseases',
      'Member, National Rational Antimicrobial Use Committee, Egyptian Drug Authority',
      'Lecturer and examiner, Egyptian Board',
      'Experienced in abdominal ultrasound',
    ],
    study: 'Ain Shams University',
    now: 'Now',
    years: (from: string, to: string | null) => `${from} to ${to ?? 'now'}`,
  },
} as const satisfies Record<Lang, unknown>;
