/** The ticket page: follows the queue, remembers the ticket, and cancels it. */
import { refresh, whileVisible } from './live';
import { forgetTurn, saveTurn } from './saved';

const page = () => document.getElementById('ticket');

function remember(): void {
  const { path, day, text, active } = page()!.dataset;
  if (active === undefined) forgetTurn(path!);
  else saveTurn({ path: path!, day: day!, text: text! });
}

if (page()) {
  setTimeout(() => document.documentElement.classList.add('settled'), 2600);
  remember();
  const update = async () => {
    await refresh(location.pathname, ['ticket']);
    remember();
  };
  // Every 20 seconds is quick enough to see the queue move.
  whileVisible(20, update);

  document.addEventListener('click', async (e) => {
    const pressed = (e.target as Element).closest<HTMLButtonElement>('[data-cancel], [data-keep]');
    if (!pressed) return;
    const box = pressed.closest('details')!;
    if (pressed.hasAttribute('data-keep')) {
      box.open = false;
      return;
    }
    const message = box.querySelector<HTMLElement>('.err')!;
    pressed.disabled = true;
    try {
      const res = await fetch(`/api/tickets/${page()!.dataset.code}`, { method: 'DELETE' });
      await update();
      if (!res.ok) message.textContent = message.dataset.late!;
    } catch {
      message.textContent = message.dataset.network!;
    }
    pressed.disabled = false;
  });
}
