/** Hides the phone bar while the booking desk is on screen, and shows a saved ticket. */
import { savedTurns } from './saved';

const bar = document.getElementById('callbar');
const desk = document.getElementById('book');
if (bar && desk) {
  new IntersectionObserver(([entry]) => bar.classList.toggle('away', entry!.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(desk);
}

const note = document.getElementById('saved');
const next = note && savedTurns().filter((t) => t.day >= note.dataset.today!)[0];
if (note && next) {
  const link = note.querySelector('a')!;
  link.href = next.path;
  link.textContent = next.text;
  note.hidden = false;
}
