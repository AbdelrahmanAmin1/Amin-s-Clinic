/** Loads Google's map only when a visitor asks for it. */
const button = document.querySelector<HTMLButtonElement>('[data-map]');
button?.addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.src = button.dataset.map!;
  frame.title = button.dataset.title!;
  frame.referrerPolicy = 'no-referrer-when-downgrade';
  button.parentElement!.replaceChildren(frame);
  frame.focus();
});
