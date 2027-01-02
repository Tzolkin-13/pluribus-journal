const DEFAULT_LIBRARY_REF = "main";

export function getLibraryRef(value = process.env.LIBRARY_GITHUB_REF): string {
  const ref = value?.trim() || DEFAULT_LIBRARY_REF;
  // Git refs must not contain URL/query delimiters or path traversal segments.
  if (
    ref.length > 200 ||
    ref.startsWith("-") ||
    ref.includes("..") ||
    ref.includes("@{") ||
    Array.from(ref).some((character) => "~^:?*[]\\\\ \t\n\r".includes(character)) ||
    ref.startsWith("/") ||
    ref.endsWith("/") ||
    ref.endsWith(".") ||
    ref.split("/").some((part) => !part || part.startsWith(".") || part.endsWith(".lock"))
  ) {
    throw new Error("LIBRARY_GITHUB_REF is not a valid Git ref.");
  }
  return ref;
}

export function githubContentsUrl(path: string, ref = getLibraryRef()): string {
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/Tzolkin-13/pluribus-journal/contents/${safePath}?ref=${encodeURIComponent(ref)}`;
}

export function githubBlobUrl(ref = getLibraryRef()): string {
  return `https://github.com/Tzolkin-13/pluribus-journal/tree/${encodeURIComponent(ref)}`;
}

export function isSafeLibraryRecordPath(path: unknown): path is string {
  if (typeof path !== "string" || !path.startsWith("library/")) return false;
  const parts = path.split("/");
  return parts.every((part) => part.length > 0 && part !== "." && part !== "..");
}
