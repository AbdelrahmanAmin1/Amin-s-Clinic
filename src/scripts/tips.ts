/**
 * Shows what a mark on a drawing stands for, on hover or tap. Everything it
 * says is also written on the page, so nothing depends on it.
 */
const tip = document.createElement('div');
tip.className = 'tip';
tip.hidden = true;
document.body.append(tip);

let held: Element | null = null;

function show(mark: Element, hold: boolean) {
  const { tip: title, more, lang, href, open } = (mark as SVGElement).dataset;
  const head = document.createElement('strong');
  head.textContent = title ?? '';
  tip.replaceChildren(head);
  if (more) tip.append(Object.assign(document.createElement('span'), { textContent: more }));
  if (href && hold) tip.append(Object.assign(document.createElement('a'), { href, textContent: open, target: '_blank', rel: 'noopener' }));
  tip.lang = lang ?? document.documentElement.lang;
  tip.dir = tip.lang === 'ar' ? 'rtl' : 'ltr';
  tip.hidden = false;
  tip.classList.toggle('held', hold);

  const at = mark.getBoundingClientRect();
  const box = tip.getBoundingClientRect();
  const x = Math.min(Math.max(at.left + at.width / 2 - box.width / 2, 12), innerWidth - box.width - 12);
  const above = at.top - box.height - 10;
  tip.style.left = `${x + scrollX}px`;
  tip.style.top = `${(above > 8 ? above : at.bottom + 10) + scrollY}px`;
  held?.classList.remove('is-held');
  held = hold ? mark : null;
  held?.classList.add('is-held');
}

function hide() {
  held?.classList.remove('is-held');
  held = null;
  tip.hidden = true;
}

const markAt = (e: Event) => (e.target as Element).closest?.('[data-tip]') ?? null;

document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse' || held) return;
  const mark = markAt(e);
  if (mark) show(mark, false);
  else if (!tip.hidden) hide();
});
document.addEventListener('click', (e) => {
  if (tip.contains(e.target as Node)) return;
  const mark = markAt(e);
  if (mark && mark !== held) show(mark, true);
  else if (!tip.hidden) hide();
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && hide());
