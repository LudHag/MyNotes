const STORAGE_KEY = "podcast-search-seen-show-uuids";

export function getSeenShowUuids(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) return new Set();
    return new Set(
      list.filter(
        (id): id is string => typeof id === "string" && id.length > 0,
      ),
    );
  } catch {
    return new Set();
  }
}

function saveSeenShowUuids(set: Set<string>): Set<string> {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  return set;
}

export function markShowSeen(showUuid: string): Set<string> {
  return saveSeenShowUuids(getSeenShowUuids().add(showUuid));
}

export function unmarkShowSeen(showUuid: string): Set<string> {
  const set = getSeenShowUuids();
  set.delete(showUuid);
  return saveSeenShowUuids(set);
}
