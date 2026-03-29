const DEMO_PARAM = "demo";

/** Legacy key — Bear Mode data stays here. */
export const KEY_BEAR = "fitness-app-sqlite-v1";
export const KEY_GENERIC = "fitness-app-sqlite-v1-generic";
export const KEY_DEMO_BEAR = "fitness-app-sqlite-v1-demo";
export const KEY_DEMO_GENERIC = "fitness-app-sqlite-v1-demo-generic";

export type TrackerScope = "bear" | "generic";

/** True when URL has `?demo=1`, `?demo=true`, or `?demo` (empty value). */
export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  const raw = new URLSearchParams(window.location.search).get(DEMO_PARAM);
  if (raw === null) return false;
  const v = raw.toLowerCase();
  return v === "1" || v === "true" || v === "yes" || v === "";
}

export function getStorageKeyForScope(scope: TrackerScope): string {
  if (isDemoMode()) {
    return scope === "bear" ? KEY_DEMO_BEAR : KEY_DEMO_GENERIC;
  }
  return scope === "bear" ? KEY_BEAR : KEY_GENERIC;
}

/** @deprecated Use getStorageKeyForScope with route scope. */
export function getStorageKey(): string {
  return KEY_BEAR;
}

/** Suffix to append to in-app links so demo DB and banner stay active. */
export function demoSearchSuffix(): string {
  return isDemoMode() ? `?${DEMO_PARAM}=1` : "";
}

/** Path under current tracker: `/`, `/log`, `/bear`, `/bear/log`, etc. */
export function trackerPath(scope: TrackerScope, segment: string): string {
  const s = segment.replace(/^\//, "");
  if (s === "") {
    return scope === "bear" ? "/bear" : "/";
  }
  return scope === "bear" ? `/bear/${s}` : `/${s}`;
}

/** Use with `<Link to={trackerDemoLink(scope, 'log')}>` so demo query is preserved. */
export function trackerDemoLink(
  scope: TrackerScope,
  segment: string
): { pathname: string; search: string } {
  return { pathname: trackerPath(scope, segment), search: demoSearchSuffix() };
}

/** Use with `<Link to={demoLink('/log')}>` so demo query is preserved (Bear paths only). */
export function demoLink(pathname: string): { pathname: string; search: string } {
  return { pathname, search: demoSearchSuffix() };
}
