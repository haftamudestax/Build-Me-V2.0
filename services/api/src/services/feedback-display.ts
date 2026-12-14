const MAX_FIRST_NAME_LENGTH = 40;

/** "Amara Bekele" becomes "Amara B.", so a full name never goes on the public site. */
export function toDisplayName(name: string | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "Anonymous visitor";

  const first = words[0].slice(0, MAX_FIRST_NAME_LENGTH);

  if (words.length === 1) return first;

  const lastInitial = words[words.length - 1].charAt(0).toUpperCase();

  return `${first} ${lastInitial}.`;
}