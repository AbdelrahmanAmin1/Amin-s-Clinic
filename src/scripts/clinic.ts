/** The clinic screen: sends each action, then shows the queue as it really is. */
import type { ClinicError } from '../server/clinic';
import type { Change } from '../server/queue';
import { refresh, send, whileVisible } from './live';

type Answer = { ok: boolean; changes?: Change[]; turn?: number; error?: ClinicError | 'login' };
type Words = Record<'next' | 'status' | 'undo' | 'added' | 'saved', string> & { errors: Record<string, string> };

const toast = document.getElementById('toast')!;
const [text, back] = [toast.querySelector('span')!, toast.querySelector('button')!];
const words = JSON.parse(toast.dataset.words!) as Words;
let undoable: Change[] = [];
let hide: ReturnType<typeof setTimeout> | undefined;

/** A short message, with a way back when the last step can be undone. */
function say(message: string, changes: Change[] = []): void {
  undoable = changes;
  text.textContent = message;
  back.hidden = !changes.length;
  toast.hidden = false;
  clearTimeout(hide);
  hide = setTimeout(() => { toast.hidden = true; }, changes.length ? 15_000 : 7000);
}

const redraw = () => refresh(location.href, ['clinic']);

async function act(body: Record<string, unknown>): Promise<boolean> {
  const answer = await send<Answer>('/api/clinic', body);
  if (!answer) {
    say(words.errors.network!);
    return false;
  }
  const { ok, changes = [], turn, error } = answer.data;
  if (error === 'login') {
    location.reload();
    return false;
  }
  await redraw().catch(() => false);
  if (!ok) say(words.errors[error!] ?? words.errors.request!);
  else if (turn) say(`${words.added} ${turn.toLocaleString('ar-EG')}.`);
  else if (body.do === 'next' || body.do === 'status' || body.do === 'undo') say(words[body.do], changes);
  else say(words.saved);
  return ok;
}

let busy = false;
/** One thing at a time, so a double tap can't act twice. */
async function once(button: HTMLButtonElement | null, work: () => Promise<unknown>): Promise<void> {
  if (busy) return;
  busy = true;
  button?.setAttribute('aria-busy', 'true');
  try {
    await work();
  } finally {
    busy = false;
    button?.removeAttribute('aria-busy');
  }
}

document.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button[data-act]');
  if (button) void once(button, () => act(JSON.parse(button.dataset.act!)));
});

back.addEventListener('click', () => void once(back, () => act({ do: 'undo', changes: undoable })));

document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement;
  if (!form.dataset.act) return;
  e.preventDefault();
  const body: Record<string, unknown> = { do: form.dataset.act };
  for (const field of form.elements) {
    if (!(field instanceof HTMLInputElement) || !field.name) continue;
    if (field.type === 'checkbox') body[field.name] = field.checked;
    else if (field.type === 'radio') { if (field.checked) body[field.name] = field.value; }
    else body[field.name] = field.type === 'number' || 'number' in field.dataset ? Number(field.value) : field.value;
  }
  void once(form.querySelector('button'), async () => {
    if ((await act(body)) && (body.do === 'add' || body.do === 'season')) form.reset();
  });
});

whileVisible(15, redraw);
