/** Tickets opened on this device, so a patient who loses the link can find it again. */

export interface SavedTurn {
  path: string;
  day: string;
  text: string;
}

const KEY = 'turns';

export function savedTurns(): SavedTurn[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as SavedTurn[];
    // The path becomes a link, so accept nothing but our own ticket addresses.
    return list.filter((t) => /^(\/en)?\/t\/[a-z0-9]{12}$/.test(t.path)).sort((a, b) => a.day.localeCompare(b.day));
  } catch {
    return [];
  }
}

function write(list: SavedTurn[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(-6)));
  } catch {
    // Private browsing can refuse storage. The ticket link still works.
  }
}

export function saveTurn(turn: SavedTurn): void {
  write([...savedTurns().filter((t) => t.path !== turn.path), turn]);
}

export function forgetTurn(path: string): void {
  write(savedTurns().filter((t) => t.path !== path));
}
