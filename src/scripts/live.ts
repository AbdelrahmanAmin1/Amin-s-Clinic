/** Keeps parts of a page up to date by asking the server to draw them again. */

/**
 * Make `now` look like `then`, touching only what differs. Windows that change
 * state move their shutters, and whatever someone is typing stays put.
 */
export function morph(now: Element, then: Element): void {
  if (now.isEqualNode(then)) return;
  const a = [...now.childNodes];
  const b = [...then.childNodes];
  if (now.nodeName !== then.nodeName || a.length !== b.length || a.some((n, i) => n.nodeName !== b[i]!.nodeName)) {
    now.replaceWith(then);
    return;
  }
  for (const { name } of [...now.attributes]) if (!then.hasAttribute(name)) now.removeAttribute(name);
  for (const { name, value } of [...then.attributes]) if (now.getAttribute(name) !== value) now.setAttribute(name, value);
  a.forEach((n, i) => {
    const m = b[i]!;
    if (n instanceof Element) morph(n, m as Element);
    else if (n.nodeValue !== m.nodeValue) n.nodeValue = m.nodeValue;
  });
}

/** Fetch `url` and bring the parts with these ids up to date. */
export async function refresh(url: string, ids: string[]): Promise<boolean> {
  const res = await fetch(url);
  if (!res.ok) return false;
  const page = new DOMParser().parseFromString(await res.text(), 'text/html');
  const focused = document.activeElement?.id;
  for (const id of ids) {
    const now = document.getElementById(id);
    const then = page.getElementById(id);
    if (now && then) morph(now, then);
  }
  // Redrawing a list can drop the keyboard's place in it.
  if (focused && document.activeElement?.id !== focused) document.getElementById(focused)?.focus();
  return true;
}

/** Do something every so often while the page is on screen, and when it comes back. */
export function whileVisible(seconds: number, work: () => Promise<unknown>): void {
  let last = Date.now();
  const run = () => {
    if (document.hidden || Date.now() - last < 4000) return;
    last = Date.now();
    work().catch(() => {}); // Offline for a moment. The next round tries again.
  };
  setInterval(run, seconds * 1000);
  document.addEventListener('visibilitychange', run);
  window.addEventListener('pageshow', run);
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Send JSON to our own server. Resolves to null when it can't be reached. */
export async function send<T>(url: string, body: unknown): Promise<{ ok: boolean; status: number; data: T } | null> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { ok: res.ok, status: res.status, data: (await res.json()) as T };
  } catch {
    return null;
  }
}
