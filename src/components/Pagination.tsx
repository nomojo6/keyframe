import { Link } from "react-router-dom";

export default function Pagination({ label, page, total, pathTo }: {
  label: string; page: number; total: number; pathTo: (page: number) => string;
}) {
  if (total < 2 && page <= 1) return null;
  const pages = [...new Set([1, page - 1, page, page + 1, total])]
    .filter((value) => value >= 1 && value <= total)
    .sort((a, b) => a - b);
  return <nav className="page-controls" aria-label={label}>
    {page > 1 ? <Link className="btn ghost" to={pathTo(page - 1)} rel="prev">Previous</Link> : <span aria-disabled="true">Previous</span>}
    {pages.map((value, index) => <span className="page-number" key={value}>
      {index > 0 && value - pages[index - 1] > 1 && <span className="page-gap" aria-hidden="true">…</span>}
      {value === page ? <span aria-current="page" aria-label={`Page ${value}`}>{value}</span>
        : <Link to={pathTo(value)} aria-label={`Page ${value}`}>{value}</Link>}
    </span>)}
    {page < total ? <Link className="btn ghost" to={pathTo(page + 1)} rel="next">Next</Link> : <span aria-disabled="true">Next</span>}
  </nav>;
}
