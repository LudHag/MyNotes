const STORAGE_KEY = 'podcast-search-seen-show-uuids'

export function getSeenShowUuids(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return new Set()
    const list = JSON.parse(raw) as unknown
    if (!Array.isArray(list)) return new Set()
    return new Set(list.filter((id): id is string => typeof id === 'string' && id.length > 0))
  } catch {
    return new Set()
  }
}

export function markShowSeen(showUuid: string): void {
  const set = getSeenShowUuids()
  set.add(showUuid)
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]))
}

export function isShowSeen(showUuid: string): boolean {
  return getSeenShowUuids().has(showUuid)
}