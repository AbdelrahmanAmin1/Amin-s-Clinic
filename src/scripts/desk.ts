/** The booking desk: shows the picked evening's turn and sends the form. */
import type { BookingError } from '../content/ui';
import { egyptianMobile, personName } from '../lib/phone';
import { calm, refresh, send, whileVisible } from './live';

const form = document.querySelector<HTMLFormElement>('#desk');
const root = document.documentElement;

// Shutters open one by one on arrival. After that they move at once.
setTimeout(() => root.classList.add('settled'), 2600);

if (form) {
  const errors = JSON.parse(form.dataset.errors!) as Record<BookingError, string>;
  const pane = form.querySelector('.yours .win')!;
  const number = pane.querySelector('.n')!;
  const button = form.querySelector<HTMLButtonElement>('.submit')!;
  const picked = () => form.querySelector<HTMLInputElement>('input[name=day]:checked:enabled');

  let shown = picked() ? `${picked()!.value} ${picked()!.dataset.turn}` : '';
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Put the picked evening in the large window. */
  function show(): void {
    const day = picked();
    const key = day ? `${day.value} ${day.dataset.turn}` : '';
    if (key === shown) return;
    shown = key;
    for (const el of form!.querySelectorAll<HTMLElement>('[data-fill]')) el.textContent = day?.dataset[el.dataset.fill!] ?? '';
    if (day) button.textContent = day.dataset.take!;
    button.disabled = !day;

    const open = () => {
      number.textContent = day?.dataset.turn ?? '';
      pane.setAttribute('class', `win is-${day ? 'next' : 'taken'}`);
    };
    clearTimeout(timer);
    if (calm) return open();
    pane.setAttribute('class', 'win is-taken');
    timer = setTimeout(open, 480);
  }

  /** Show a message by its field, or clear it. */
  function complain(where: 'form' | 'name' | 'phone' | 'consent', message: string): void {
    form!.querySelector(`[data-err=${where}]`)!.textContent = message;
    const field = form!.querySelector(`[name=${where}]`);
    if (message) field?.setAttribute('aria-invalid', 'true');
    else field?.removeAttribute('aria-invalid');
  }

  const days = () => [...form!.querySelectorAll<HTMLInputElement>('input[name=day]')];
  // From here on only people pick an evening. Without this, redrawing the
  // calendar could move the choice, because the page itself marks a default.
  for (const day of days()) day.checked = day.checked;

  /** Fetch the queue again and keep the patient's choice if it still has room. */
  const update = async () => {
    const had = picked()?.value;
    await refresh(form!.dataset.live!, ['opening-next', 'opening-screen', 'evenings']);
    const same = days().find((d) => d.value === had);
    if (same?.disabled) complain('form', errors.full);
    const keep = had ? same : days().find((d) => !d.disabled);
    if (keep && !keep.disabled) keep.checked = true;
    show();
  };
  whileVisible(60, update);

  let keyboard = false;
  form.addEventListener('keydown', () => { keyboard = true; });
  form.addEventListener('pointerdown', () => { keyboard = false; });
  form.addEventListener('change', (e) => {
    if ((e.target as HTMLInputElement).name !== 'day') return;
    complain('form', '');
    show();
    // On a phone the chosen window is further down, so go there. Arrow keys stay put.
    if (!keyboard && matchMedia('(max-width: 860px)').matches) {
      document.getElementById('yours')!.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    }
  });

  // One id per form, so a second press or a retry after a lost answer can't book twice.
  const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  let requestId = newId();
  let busy = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const day = picked();
    if (busy || !day) return;
    const f = new FormData(form);
    const problems = {
      name: personName(String(f.get('name'))) ? '' : errors.name,
      phone: egyptianMobile(String(f.get('phone'))) ? '' : errors.phone,
      consent: f.has('consent') ? '' : errors.consent,
    };
    complain('form', '');
    for (const [where, message] of Object.entries(problems)) complain(where as keyof typeof problems, message);
    const first = Object.entries(problems).find(([, message]) => message);
    if (first) {
      form.querySelector<HTMLInputElement>(`[name=${first[0]}]`)!.focus();
      return;
    }

    busy = true;
    const label = button.textContent!;
    button.textContent = form.dataset.sending!;
    button.setAttribute('aria-busy', 'true');
    const answer = await send<{ code?: string; error?: BookingError }>('/api/bookings', {
      day: day.value,
      name: f.get('name'),
      phone: f.get('phone'),
      visit: f.get('visit'),
      consent: true,
      website: f.get('website'),
      lang: form.dataset.lang,
      requestId,
    });

    if (answer?.data.code) {
      // Your window closes, and the ticket opens.
      pane.setAttribute('class', 'win is-taken');
      setTimeout(() => location.assign(form.dataset.ticket + answer.data.code!), calm ? 0 : 620);
      return;
    }

    busy = false;
    button.removeAttribute('aria-busy');
    button.textContent = label;
    const error = answer?.data.error ?? 'network';
    if (answer) requestId = newId();
    const own = error === 'name' || error === 'phone' || error === 'consent';
    complain(own ? error : 'form', errors[error] ?? errors.network);
    if (error === 'full' || error === 'closed' || error === 'off') {
      await update().catch(() => {});
    }
  });

  // Coming back from the ticket with the Back button starts a fresh form.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    busy = false;
    requestId = newId();
    button.removeAttribute('aria-busy');
    shown = '';
    void update().catch(() => {});
  });
}
