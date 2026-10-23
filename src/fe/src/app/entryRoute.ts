// Old demonstration logout links must never mount the mock authentication adapter.
export function normalizeEntryUrl(input: string): string {
  const url = new URL(input, "https://edupath.example");
  if (
    url.searchParams.get("preview") === "1" &&
    url.searchParams.get("screen") === "login"
  ) {
    url.searchParams.delete("preview");
    url.searchParams.delete("screen");
  }
  return url.pathname + url.search + url.hash;
}
