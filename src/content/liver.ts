/** What scarring does to the liver. Written for patients. Needs the doctor's approval. */
import type { Lang } from '../lib/cairo';

export const STAGES = ['F0', 'F1', 'F2', 'F3', 'F4'] as const;

export const liver: Record<Lang, {
  heading: string;
  lead: string;
  legend: string;
  stages: { name: string; text: string }[];
  note: string;
  papers: string;
}> = {
  ar: {
    heading: 'داخل الكبد',
    lead: 'يتكون الكبد من وحدات صغيرة سداسية، مثل هذه المشربية. ومع التليف ينكسر هذا النسق مرحلة بعد مرحلة. اختر درجة من F0 إلى F4، كما تُكتب في تقرير الفيبروسكان، لترى ما يتغير.',
    legend: 'درجة التليف',
    stages: [
      { name: 'كبد سليم', text: 'لا يوجد تليف. الوحدات متساوية، في وسط كل منها وريد، وعند أركانها أوعية صغيرة.' },
      { name: 'تليف بسيط', text: 'يظهر نسيج ليفي حول الأوعية عند الأركان، وتحتفظ الوحدات بشكلها.' },
      { name: 'تليف متوسط', text: 'تمتد خيوط قليلة من النسيج الليفي وتصل بين بعض الأركان.' },
      { name: 'تليف متقدم', text: 'تكثر الخيوط وتتصل ببعضها ويبدأ النسق في الاختلال، لكنه ليس تليفًا كاملًا بعد.' },
      { name: 'تليف كامل', text: 'يحيط النسيج الليفي بجزر من الخلايا ويختفي النسق الأصلي. يسمى أيضًا تشمع الكبد.' },
    ],
    note: 'قد يتوقف التليف، وقد تتراجع مراحله المبكرة، إذا عولج سببه. يحدد الطبيب الدرجة بالفحص والأشعة وتحاليل الدم، وأحيانًا بعينة من الكبد. هذا رسم للتوضيح وليس تشخيصًا.',
    papers: 'أبحاث الدكتور عن التليف وسرطان الكبد',
  },
  en: {
    heading: 'Inside the liver',
    lead: 'The liver is built from small six-sided units, like the windows of this screen. Scarring, or fibrosis, breaks the pattern stage by stage. Choose a stage from F0 to F4, as written on a liver scan report, to see what changes.',
    legend: 'Stage of scarring',
    stages: [
      { name: 'Healthy liver', text: 'No scarring. The units are even, each with a vein at its centre and small vessels at its corners.' },
      { name: 'Mild scarring', text: 'Scar tissue appears around the vessels at the corners. The units keep their shape.' },
      { name: 'Moderate scarring', text: 'A few thin bands of scar reach out and join some of the corners.' },
      { name: 'Advanced scarring', text: 'Many bands join up and the pattern starts to distort, but this isn’t cirrhosis yet.' },
      { name: 'Cirrhosis', text: 'Scar tissue surrounds islands of cells, and the original pattern is gone.' },
    ],
    note: 'Scarring can stop, and its early stages can reverse, when the cause is treated. Doctors judge the stage from an examination, scans and blood tests, and sometimes a biopsy. This is a drawing, not a diagnosis.',
    papers: 'The doctor’s papers on scarring and liver cancer',
  },
};
