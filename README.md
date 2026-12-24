# Dr. Amin Abdelbaki's clinic

![The site's opening screen: the doctor's portrait in a mashrabiya lattice](public/share.jpg)

The clinic's website, in Arabic and English. Patients see which turns are free on each evening and take one. Reception runs the evening's queue from a private screen at `/clinic`, and each patient's ticket follows it.

**To put it online, follow [DEPLOY.md](DEPLOY.md).**

## Run it on your computer

You need [Node.js 26](https://nodejs.org).

```sh
npm install
npm run dev
```

Open http://localhost:4321. Bookings go to a `data` folder that Git ignores. To use the clinic screen, open the site once and then run `npm run set-password`.

## Check a change

```sh
npm run check          # types
npm test               # booking rules, dates, wording
npm run build
npm run test:browser   # the built site in Chrome
```

GitHub runs all of these on every push, and books a turn as an iPhone too. It also starts the server set-up from DEPLOY.md and books a turn on it.

## Where things are

| Path | What it holds |
|---|---|
| `src/content/` | All wording in both languages, the papers and the doctor's career |
| `src/components/` | The sections of the pages |
| `src/lib/lattice.ts` | The hexagon pattern behind every drawing |
| `src/server/queue.ts` | Who gets which turn. The only code that writes bookings |
| `src/server/schedule.ts` | Which evenings are open, and their hours |
| `src/server/schema.sql` | The database |

The medical wording is in `care.ts` and `liver.ts` in `src/content/`, and the doctor should approve any change to it.

To use better photos, replace the two files in `src/assets/` and keep the same names and proportions. If the portrait changes, redraw the picture that shared links show: start the site, then run `node scripts/share-image.mjs http://localhost:4321`.
