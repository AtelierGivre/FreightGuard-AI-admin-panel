/** Minimal previous/next control driven by the API meta block. */
export default function Pagination({
  meta,
  page: pageProp,
  total,
  pageSize,
  onPage,
  disabled = false,
}) {
  const resolved =
    meta && typeof meta === 'object'
      ? meta
      : {
          page: pageProp || 1,
          pages: Math.max(1, Math.ceil((total || 0) / (pageSize || 50))),
          total: total || 0,
        };

  if ((resolved.pages || 1) <= 1) return null;

  const page = resolved.page || 1;
  const pages = resolved.pages || 1;

  return (
    <div className="pagination">
      <span className="text-sm text-muted">
        Page {page} of {pages} · {resolved.total ?? 0} records
      </span>
      <div className="flex gap-8">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onPage(page - 1)}
          disabled={disabled || page <= 1}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onPage(page + 1)}
          disabled={disabled || page >= pages}
        >
          Next
        </button>
      </div>
    </div>
  );
}
