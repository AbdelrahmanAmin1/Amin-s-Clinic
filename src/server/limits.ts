/** Counts recent attempts per connection. Kept in memory: a restart forgives everyone. */

const hits = new Map<string, number[]>();

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

export function tooMany(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  return (hits.get(key) ?? []).filter((t) => now - t < windowMs).length >= max;
}

export function count(key: string, now = Date.now()): void {
  hits.set(key, [...(hits.get(key) ?? []), now].slice(-60));
  if (hits.size > 5000) {
    for (const [k, times] of hits) if (now - (times.at(-1) ?? 0) > HOUR) hits.delete(k);
  }
}

/** Start again from zero, for example after a correct password. */
export function forgive(key: string): void {
  hits.delete(key);
}

/** One phone or home usually holds a whole IPv6 /64, so count that as one visitor. */
export function network(ip: string): string {
  if (!ip.includes(':')) return ip;
  if (/^::ffff:[\d.]+$/i.test(ip)) return ip.slice(7);
  const [head = '', tail] = ip.split('::');
  const left = head.split(':').filter(Boolean);
  const right = tail ? tail.split(':').filter(Boolean) : [];
  const gap = Array<string>(Math.max(0, 8 - left.length - right.length)).fill('0');
  return [...left, ...gap, ...right].slice(0, 4).join(':');
}

/**
 * The visitor's address. Behind our own proxy every connection comes from the
 * proxy, so use the address it adds last, and only when told a proxy is there.
 */
export function visitor(request: Request, socket: string): string {
  const last = process.env.TRUST_PROXY === '1' && request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  return network(last || socket);
}
