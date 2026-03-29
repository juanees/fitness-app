const DEMO_PARAM = "demo";
const KEY_NORMAL = "fitness-app-sqlite-v1";
const KEY_DEMO = "fitness-app-sqlite-v1-demo";

/** True when URL has `?demo=1`, `?demo=true`, or `?demo` (empty value). */
export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  const raw = new URLSearchParams(window.location.search).get(DEMO_PARAM);
  if (raw === null) return false;
  const v = raw.toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "";
}

export function getStorageKey(): string {
  return isDemoMode() ? KEY_DEMO : KEY_NORMAL;
}

/** Suffix to append to in-app links so demo DB and banner stay active. */
export function demoSearchSuffix(): string {
  return isDemoMode() ? `?${DEMO_PARAM}=1` : "";
}

/** Use with `<Link to={demoLink('/log')}>` so demo query is preserved. */
export function demoLink(pathname: string): { pathname: string; search: string } {
  return { pathname, search: demoSearchSuffix() };
}
