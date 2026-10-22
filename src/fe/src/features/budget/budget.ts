export function parseMicroUsd(value: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,6}))?$/.exec(value.trim());
  if (!match) return null;
  const amount =
    Number(match[1]) * 1_000_000 + Number((match[2] || "").padEnd(6, "0"));
  return Number.isSafeInteger(amount) && amount <= 1_000_000_000
    ? amount
    : null;
}
