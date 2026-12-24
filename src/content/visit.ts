/** Wording for the address and hours, the footer, and the page that isn't there. */
import type { Lang } from '../lib/cairo';

export const visit = {
  ar: {
    heading: 'في عين شمس',
    address: 'العنوان',
    maps: 'افتح الموقع على خرائط جوجل',
    hours: 'المواعيد',
    closed: 'مغلق',
    range: (name: string, from: string, to: string) => `${name}، من ${from} إلى ${to}`,
    phone: 'التليفون',
    showMap: 'اعرض الخريطة',
    mapNote: 'الخريطة من جوجل، ولا تظهر إلا إذا طلبتها.',
    mapTitle: 'خريطة موقع العيادة',
    emergency: ['في الطوارئ اتصل بالإسعاف على', 'أو توجه إلى أقرب مستشفى.'],
    disclaimer: 'هذا الموقع للتعريف بالعيادة وحجز الأدوار، ولا يغني عن استشارة الطبيب.',
    privacy: 'خصوصية بياناتك',
    clinic: 'عيادة د. أمين عبد الباقي',
    lost: { title: 'لا توجد صفحة هنا', more: 'ربما تغير الرابط أو كُتب خطأ.', home: 'الصفحة الرئيسية' },
  },
  en: {
    heading: 'Visit the clinic',
    address: 'Address',
    maps: 'Open in Google Maps',
    hours: 'Hours',
    closed: 'Closed',
    range: (name: string, from: string, to: string) => `${name}, ${from} to ${to}`,
    phone: 'Phone',
    showMap: 'Show the map',
    mapNote: 'The map comes from Google and loads only if you ask for it.',
    mapTitle: 'Map of the clinic',
    emergency: ['In an emergency, call an ambulance on', 'or go to the nearest hospital.'],
    disclaimer: 'This site introduces the clinic and books turns. It doesn’t replace seeing a doctor.',
    privacy: 'Your privacy',
    clinic: 'Dr. Amin Abdelbaki Clinic',
    lost: { title: 'There’s no page here', more: 'The link may have changed or been mistyped.', home: 'Home page' },
  },
} as const satisfies Record<Lang, unknown>;
