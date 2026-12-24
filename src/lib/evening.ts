import type { Clock, Day } from './cairo';

/**
 * How one window of a screen looks. On the clinic's screens: free, the turn a
 * new booking gets, or shuttered. On a ticket: the holder's own window.
 */
export type WindowState = 'free' | 'next' | 'taken' | 'mine';

/** What the public may know about one clinic evening. Never a name or a number. */
export interface Evening {
  day: Day;
  state: 'free' | 'full' | 'closed' | 'over';
  opens: Clock;
  closes: Clock;
  /** Turns this evening offers. */
  capacity: number;
  /** One entry per turn, in order. */
  turns: WindowState[];
  free: number;
  /** The turn a new booking would get. */
  next: number | null;
  /** Roughly when that turn is seen, if the clinic shows times. */
  around: Clock | null;
}
