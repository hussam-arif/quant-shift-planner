import { Icon } from "@/components/Icon";

// Previous and Next below a long table.
export function Pager({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="mt-5 flex items-center gap-4">
      <button
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        className="button"
      >
        <Icon name="back" className="size-4" />
        Previous
      </button>
      <span className="tabular-nums">
        {page + 1} of {pageCount}
      </span>
      <button
        disabled={page === pageCount - 1}
        onClick={() => onChange(page + 1)}
        className="button"
      >
        Next
        <Icon name="next" className="size-4" />
      </button>
    </div>
  );
}
