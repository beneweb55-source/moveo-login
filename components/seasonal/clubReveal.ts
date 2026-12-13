/**
 * December Movie Club — persistance de la surprise « une visite, une porte ».
 *
 * - localStorage `moveo.club.state` : progression durable {next, history}.
 *   Survit à la fermeture du navigateur, partagée par tous les onglets.
 * - sessionStorage `moveo.club.session` : marque la session de visite en cours
 *   {v, door}. Tant que la session existe, aucun déblocage supplémentaire —
 *   un refresh (même onglet) ne révèle jamais de porte en plus.
 * - Une « visite » = une session sans marqueur : la première charge qui crée
 *   le marqueur débloque exactement UNE porte (door0 = état final, calendrier
 *   achevé). Une navigation interne ne recharge pas la session → rien ne s'ouvre.
 *
 * Le plan est calculé UNE fois par contexte JS (garde module) : effet double
 * de React StrictMode et remontages internes sans effet.
 */

export type ClubHistory = { d: number; id: number }[];
export type ClubState = { next: number; history: ClubHistory };
export type ClubSession = { v: string; door: number };
export type ClubPlan = {
  door: number; // 0 = finale (calendrier achevé ou épuisé)
  fresh: boolean; // true → cette session vient de débloquer la porte
};

const STATE_KEY = "moveo.club.state";
const SESSION_KEY = "moveo.club.session";
const MAX_DOORS = 24;

let memState: ClubState | null = null;
let memSession: ClubSession | null = null;
let planned: ClubPlan | null = null;

function lsGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return key === STATE_KEY ? (memState && JSON.stringify(memState)) : memSession && JSON.stringify(memSession);
  }
}
function lsSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    if (key === STATE_KEY) memState = JSON.parse(value);
    else memSession = JSON.parse(value);
  }
}
function ssGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return memSession && JSON.stringify(memSession);
  }
}
function ssSet(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    memSession = JSON.parse(value);
  }
}

export function readState(): ClubState {
  const raw = lsGet(STATE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.next === "number" && Array.isArray(parsed.history)) {
        return {
          next: Math.min(MAX_DOORS + 1, Math.max(1, Math.round(parsed.next))),
          history: parsed.history.filter(
            (h: any) => h && typeof h.d === "number" && typeof h.id === "number"
          ),
        };
      }
    } catch {
      /* état corrompu → on repart proprement */
    }
  }
  return memState ?? { next: 1, history: [] };
}

function writeState(state: ClubState) {
  memState = state;
  lsSet(STATE_KEY, JSON.stringify(state));
}

function readSession(): ClubSession | null {
  const raw = ssGet(SESSION_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.v === "string" && typeof parsed.door === "number") return parsed;
    } catch {
      /* session corrompu → nouvelle visite */
    }
  }
  return memSession;
}

function writeSession(session: ClubSession) {
  memSession = session;
  ssSet(SESSION_KEY, JSON.stringify(session));
}

/** Films réellement éligibles : affiche présente, identifiant réel, uniques. */
export function eligiblePool(items: any[]): { id: number }[] {
  const seen = new Set<number>();
  const pool: { id: number }[] = [];
  for (const m of items) {
    if (m && typeof m.id === "number" && m.poster_path && !seen.has(m.id)) {
      seen.add(m.id);
      pool.push({ id: m.id });
    }
  }
  return pool;
}

/**
 * Plan de la visite courante (une seule fois par contexte JS).
 * Nouvelle session → débloque UNE porte et tire UN film jamais révélé.
 * Sinon → rejoue la porte de la session (refresh sans effet).
 */
export function planVisit(pool: { id: number }[]): ClubPlan {
  if (planned) {
    // Chaque appel suivant reçoit la porte, mais plus jamais `fresh` :
    // les effets de remontage ne rejouent ni l'ouverture ni le son.
    const p = { door: planned.door, fresh: false };
    planned = p;
    return p;
  }

  const existing = readSession();
  if (existing) {
    planned = { door: existing.door, fresh: false };
    return planned;
  }

  const state = readState();
  const seen = new Set(state.history.map((h) => h.id));
  const unseen = pool.filter((f) => !seen.has(f.id));

  if (state.next <= MAX_DOORS && unseen.length > 0) {
    const film = unseen[Math.floor(Math.random() * unseen.length)];
    const door = state.next;
    state.history.push({ d: door, id: film.id });
    state.next = door + 1;
    writeState(state);
    writeSession({ v: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, door });
    planned = { door, fresh: true };
    return planned;
  }

  // Calendrier achevé (porte 24 passée) ou catalogue épuisé : état final.
  writeSession({ v: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, door: 0 });
  planned = { door: 0, fresh: true };
  return planned;
}

/**
 * Film de la porte : celui enregistré à l'ouverture. Si le catalogue a changé
 * entre-temps (film disparu), on rebind sur un film non révélé SANS compter de
 * porte nouvelle ; si plus rien n'est disponible, null (aucun film fabriqué).
 */
export function resolveFilmId(door: number, pool: { id: number }[]): number | null {
  if (door <= 0) return null;
  const state = readState();
  const entry = state.history.filter((h) => h.d === door).pop();
  if (entry && pool.some((f) => f.id === entry.id)) return entry.id;

  const seenElsewhere = new Set(state.history.filter((h) => h.d !== door).map((h) => h.id));
  const replacement = pool.filter((f) => !seenElsewhere.has(f.id));
  if (replacement.length === 0) return null;
  const pick = replacement[Math.floor(Math.random() * replacement.length)];
  if (entry) entry.id = pick.id;
  else state.history.push({ d: door, id: pick.id });
  writeState(state);
  return pick.id;
}
