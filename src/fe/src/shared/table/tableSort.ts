import { useState } from "react";
export type TableSort = {
  column: number;
  direction: "ascending" | "descending";
} | null;
export function compareTableValues(a: unknown, b: unknown) {
  const normalize = (value: unknown) => {
    const text = String(value ?? "").trim();
    const date = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(.*)$/);
    return date
      ? `${date[3]}-${date[2].padStart(2, "0")}-${date[1].padStart(2, "0")}${date[4]}`
      : text;
  };
  const av = normalize(a),
    bv = normalize(b);
  if (!av || av === "—") return !bv || bv === "—" ? 0 : 1;
  if (!bv || bv === "—") return -1;
  if (
    /^[+-]?\d+(?:[.,]\d+)?%?$/.test(av) &&
    /^[+-]?\d+(?:[.,]\d+)?%?$/.test(bv)
  )
    return (
      Number(av.replace(",", ".").replace("%", "")) -
      Number(bv.replace(",", ".").replace("%", ""))
    );
  const ratio = (v: string) =>
    v.match(/^(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/);
  const ar = ratio(av),
    br = ratio(bv);
  if (ar && br && Number(ar[2]) > 0 && Number(br[2]) > 0)
    return (
      Number(ar[1].replace(",", ".")) / Number(ar[2].replace(",", ".")) -
      Number(br[1].replace(",", ".")) / Number(br[2].replace(",", "."))
    );
  return av.localeCompare(bv, "vi", { numeric: true, sensitivity: "base" });
}
export function sortTableRows<T>(
  rows: T[],
  sort: TableSort,
  values: (row: T) => unknown[],
) {
  if (!sort) return rows;
  return rows
    .map((row, index) => ({ row, index }))
    .sort(
      (a, b) =>
        compareTableValues(
          values(a.row)[sort.column],
          values(b.row)[sort.column],
        ) * (sort.direction === "ascending" ? 1 : -1) || a.index - b.index,
    )
    .map((item) => item.row);
}
export function useTableSort<T>(
  rows: T[],
  values: (row: T) => unknown[],
  changed?: () => void,
) {
  const [sort, setSort] = useState<TableSort>(null);
  return {
    reset: () => setSort(null),
    rows: sortTableRows(rows, sort, values),
    sortState: sort,
    onSort: (column: number) => {
      setSort((old) => ({
        column,
        direction:
          old?.column === column && old.direction === "ascending"
            ? "descending"
            : "ascending",
      }));
      changed?.();
    },
  };
}
