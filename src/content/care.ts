/** What the doctor treats. Each line of record comes from his CV. Needs his approval. */
import type { Lang } from '../lib/cairo';

export const CARE = ['liver', 'gut', 'hepatitis', 'infection', 'fever', 'recovery', 'opinion'] as const;
export type CareKind = (typeof CARE)[number];

interface CareText { title: string; text: string; record: string }

export const care: Record<Lang, { heading: string; items: Record<CareKind, CareText> }> = {
  ar: {
    heading: 'ماذا يعالج',
    items: {
      liver: {
        title: 'أمراض الكبد',
        text: 'تشخيص ومتابعة أمراض الكبد المزمنة والتليف ومضاعفاته.',
        record: 'ترأس قسم الكبد والجهاز الهضمي والأمراض المعدية بالمعهد القومي للكبد والأمراض المتوطنة من ٢٠٢٠ إلى ٢٠٢٣.',
      },
      gut: {
        title: 'الجهاز الهضمي',
        text: 'رعاية اضطرابات المعدة والأمعاء.',
        record: 'عضو الجمعية المصرية للكبد والجهاز الهضمي والأمراض المعدية.',
      },
      hepatitis: {
        title: 'فيروسات الكبد بي وسي',
        text: 'علاج الالتهاب الكبدي الفيروسي ومتابعته.',
        record: 'عشرة أبحاث منشورة عن فيروس سي.',
      },
      infection: {
        title: 'الأمراض المعدية',
        text: 'تشخيص وعلاج العدوى البكتيرية والفيروسية.',
        record: 'عضو اللجان العلمية بوزارة الصحة للأمراض المعدية وكوفيد والبرنامج الوطني للإيدز.',
      },
      fever: {
        title: 'الأمراض المتوطنة والحميات',
        text: 'تقييم حالات الحمى المعقدة وتشخيصها وعلاجها.',
        record: 'أربعة عشر عامًا في مستشفى حميات العباسية، من ١٩٨٨ إلى ٢٠٠٢.',
      },
      recovery: {
        title: 'المتابعة بعد العدوى',
        text: 'متابعة منتظمة بعد التعافي للاطمئنان على استقرار الحالة.',
        record: 'باحث رئيسي في تجارب سريرية على فيروسات الكبد ونقص المناعة وكوفيد.',
      },
      opinion: {
        title: 'استشارة متخصصة',
        text: 'رأي استشاري في الحالات الصعبة.',
        record: 'محاضر ومدرب وممتحن في البورد المصري.',
      },
    },
  },
  en: {
    heading: 'What he treats',
    items: {
      liver: {
        title: 'Liver disease',
        text: 'Diagnosis and follow-up of chronic liver disease, scarring and its complications.',
        record: 'Headed the department at the National Hepatology and Tropical Medicine Research Institute from 2020 to 2023.',
      },
      gut: {
        title: 'Digestive disease',
        text: 'Care for conditions of the stomach and bowel.',
        record: 'Member of the Egyptian Society of Hepatology, Gastroenterology and Infectious Diseases.',
      },
      hepatitis: {
        title: 'Hepatitis B and C',
        text: 'Treatment and monitoring of viral hepatitis.',
        record: 'Ten published papers on hepatitis C.',
      },
      infection: {
        title: 'Infectious disease',
        text: 'Diagnosis and treatment of bacterial and viral infections.',
        record: 'Sits on Ministry of Health scientific committees for infectious diseases, COVID-19 and HIV.',
      },
      fever: {
        title: 'Tropical medicine and fever',
        text: 'Assessment, diagnosis and treatment of complicated fevers.',
        record: 'Fourteen years at Abbassia Fever Hospital, 1988 to 2002.',
      },
      recovery: {
        title: 'Follow-up after infection',
        text: 'Regular checks after recovery, to make sure you stay well.',
        record: 'Principal investigator in clinical trials for viral hepatitis, HIV and COVID-19.',
      },
      opinion: {
        title: 'Specialist opinion',
        text: 'A consultant’s view on a difficult case.',
        record: 'Lecturer, trainer and examiner for the Egyptian Board.',
      },
    },
  },
};
