export function Pagination({
  page,
  total,
  size = 8,
  change,
}: {
  page: number;
  total: number;
  size?: number;
  change: (n: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="pagination">
      <span>
        {total
          ? `${(page - 1) * size + 1}–${Math.min(page * size, total)}`
          : "0"}{" "}
        / {total} kết quả
      </span>
      <div>
        <button
          className="button secondary"
          disabled={page <= 1}
          onClick={() => change(page - 1)}
        >
          Trước
        </button>
        <span aria-live="polite">
          Trang {page}/{pages}
        </span>
        <button
          className="button secondary"
          disabled={page >= pages}
          onClick={() => change(page + 1)}
        >
          Sau
        </button>
      </div>
    </div>
  );
}
