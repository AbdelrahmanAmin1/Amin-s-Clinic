/** What the clinic does with patients' details. Must stay true to src/server. */
import { digits, type Lang } from '../lib/cairo';

interface Policy {
  title: string;
  description: string;
  heading: string;
  intro: string;
  sections: { heading: string; text: string[] }[];
  /** Written just before the phone number. */
  ask: string;
  updated: string;
}

/** `keep`: days a name stays after the visit. `copies`: days it can stay in backups after that. */
export function privacy(lang: Lang, keep: number, copies: number): Policy {
  const n = (v: number) => digits(v, lang);
  if (lang === 'en') {
    return {
      title: 'Your privacy | Dr. Amin Abdelbaki',
      description: 'What Dr. Amin Abdelbaki’s clinic keeps when you book a turn, who sees it, and when it is erased.',
      heading: 'Your privacy',
      intro: 'Booking a turn needs only your name and mobile number. Here is what we keep, why, and when we erase it.',
      sections: [
        {
          heading: 'What we keep',
          text: [
            'Your name, your mobile number, the evening and turn, whether it’s a first visit or a follow-up, the time you gave your consent, and whether you came. Booking by phone keeps the same details.',
            'We don’t ask about symptoms or diagnosis, so please don’t write them in the name box.',
          ],
        },
        {
          heading: 'Why',
          text: ['To run the queue, and to call you if the clinic’s evening changes. We don’t use your details for advertising, and we don’t sell or share them.'],
        },
        {
          heading: 'Who sees them',
          text: [
            'The doctor and reception.',
            'Anyone with the link to your ticket can see your turn and its time, and can cancel it. They can’t see your name or number. Send the link only to people you trust.',
          ],
        },
        {
          heading: 'Where, and for how long',
          text: [
            'On the clinic’s own server, which is outside Egypt.',
            `We erase your name and number ${n(keep)} days after the visit. They disappear from backup copies within ${n(copies)} days after that. Only the turn and its date remain, with nothing to say whose it was.`,
          ],
        },
        {
          heading: 'On your device',
          text: [
            'Your browser remembers the link to your ticket so you can find it again. There are no tracking cookies, no advertising and no visitor statistics.',
            'The Google map appears only if you ask for it. Google’s own rules apply from then on.',
            'To stop misuse, we count booking attempts from each internet connection for up to an hour. We don’t write that address down.',
          ],
        },
      ],
      ask: 'You can cancel a turn from its ticket page. To see, correct or erase your details, or to withdraw your consent, call the clinic on',
      updated: 'Last updated December 2026',
    };
  }
  return {
    title: 'بيانات المرضى | د. أمين عبد الباقي',
    description: 'ما تحفظه عيادة د. أمين عبد الباقي عند حجز دور، ومن يراه، ومتى يُمسح.',
    heading: 'بيانات المرضى',
    intro: 'حجز الدور يحتاج إلى اسمك ورقم موبايلك فقط. هنا نوضح ما نحفظه ولماذا ومتى نمسحه.',
    sections: [
      {
        heading: 'ما نحفظه',
        text: [
          'اسمك ورقم موبايلك، والمساء ورقم الدور، ونوع الزيارة: كشف جديد أو متابعة، ووقت موافقتك، وهل حضرت أم لا. الحجز بالتليفون يحفظ البيانات نفسها.',
          'لا نسأل عن الأعراض أو التشخيص، فلا تكتبها في خانة الاسم.',
        ],
      },
      {
        heading: 'لماذا',
        text: ['لتنظيم الأدوار، وللاتصال بك إذا تغير موعد العيادة. لا نستخدم بياناتك في الإعلانات، ولا نبيعها ولا نشاركها.'],
      },
      {
        heading: 'من يراها',
        text: [
          'الدكتور وموظف الاستقبال.',
          'من لديه رابط تذكرتك يرى رقم الدور وموعده ويستطيع إلغاءه، لكنه لا يرى اسمك أو رقمك. فلا ترسل الرابط إلا لمن تثق به.',
        ],
      },
      {
        heading: 'أين تُحفظ ومتى تُمسح',
        text: [
          'على خادم خاص بالعيادة خارج مصر.',
          `نمسح الاسم والرقم بعد ${n(keep)} يومًا من الزيارة، ويختفيان من النسخ الاحتياطية خلال ${n(copies)} يومًا بعد ذلك. يبقى رقم الدور وتاريخه فقط، دون ما يدل على صاحبه.`,
        ],
      },
      {
        heading: 'على جهازك',
        text: [
          'يتذكر المتصفح رابط تذكرتك حتى تجدها بسهولة. لا نستخدم ملفات تتبع ولا إعلانات ولا إحصاءات للزوار.',
          'تظهر خريطة جوجل إذا طلبتها فقط، ومن وقتها تسري عليها قواعد جوجل.',
          'لمنع إساءة الاستخدام نعد محاولات الحجز من كل اتصال بالإنترنت لمدة ساعة على الأكثر، ولا نسجل عنوان الاتصال.',
        ],
      },
    ],
    ask: 'يمكنك إلغاء الدور من صفحة التذكرة. ولتطلع على بياناتك أو تصححها أو تمسحها، أو لتسحب موافقتك، اتصل بالعيادة على',
    updated: 'آخر تحديث: ديسمبر ٢٠٢٦',
  };
}
