/** What the home page shows from the clinic's queue and hours. */
import { addDays, clinicNow } from '../lib/cairo';
import { getSettings } from './db';
import { clinicDb } from './live';
import { listEvenings } from './queue';
import { getSeasons, getWeek } from './schedule';

export function homeData() {
  const db = clinicDb();
  return { today: clinicNow().day, online: getSettings(db).online, evenings: listEvenings(db) };
}

/** The normal week, and any other hours that apply now or within six weeks. */
export function hoursData() {
  const db = clinicDb();
  const { day } = clinicNow();
  return { week: getWeek(db), seasons: getSeasons(db).filter((s) => s.to_day >= day && s.from_day <= addDays(day, 42)) };
}
