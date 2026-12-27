const STORAGE_KEY = "podcast-search-blocked-shows";

// Shows that are always blocked. Taddy can only exclude by UUID, so each one is
// matched by name the first time it shows up and then stored with its UUID.
export const SPAM_SHOW_NAMES = [
  "Captured in Words: Fantasy and Sci-Fi Lore",
  "Bookborn: Fantasy and Sci-Fi Books",
];

export interface BlockedShow {
  uuid: string;
  name: string;
}

function isBlockedShow(value: unknown): value is BlockedShow {
  if (!value || typeof value !== "object") return false;
  const { uuid, name } = value as Partial<BlockedShow>;
  return (
    typeof uuid === "string" && uuid.length > 0 && typeof name === "string"
  );
}

export function isSpamShowName(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return SPAM_SHOW_NAMES.some(
    (spamName) => spamName.toLowerCase() === normalized,
  );
}

export function loadBlockedShows(): BlockedShow[] {
  try {
    const list = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    ) as unknown;
    return Array.isArray(list) ? list.filter(isBlockedShow) : [];
  } catch {
    return [];
  }
}

function saveBlockedShows(shows: BlockedShow[]): BlockedShow[] {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(shows));
  return shows;
}

export function blockShow(show: BlockedShow): BlockedShow[] {
  const others = loadBlockedShows().filter(
    (blocked) => blocked.uuid !== show.uuid,
  );
  return saveBlockedShows([...others, { uuid: show.uuid, name: show.name }]);
}

export function unblockShow(uuid: string): BlockedShow[] {
  return saveBlockedShows(
    loadBlockedShows().filter((blocked) => blocked.uuid !== uuid),
  );
}
