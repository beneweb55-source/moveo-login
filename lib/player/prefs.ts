/** Small per-device viewing preferences. Storage may be blocked; never throw. */
export const readPref = <T>(key: string, fallback: T): T => {
  try {
    const raw = window.localStorage.getItem(`moveo_player_${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
};

export const writePref = (key: string, value: unknown): void => {
  try {
    window.localStorage.setItem(`moveo_player_${key}`, JSON.stringify(value));
  } catch {
    /* the choice still applies to this session */
  }
};
