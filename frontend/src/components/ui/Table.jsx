export function Table({ children, className = "" }) {
  return (
    <div className={`w-full overflow-x-auto ${className}`}>
      <table className="w-full text-left border-collapse text-sm">
        {children}
      </table>
    </div>
  );
}

export function TableHead({ children }) {
  return (
    <thead className="bg-surface-muted/60 border-b border-subtle text-xs font-semibold uppercase tracking-wider text-muted">
      {children}
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-subtle">{children}</tbody>;
}

export function TableRow({ children, className = "" }) {
  return (
    <tr className={`hover:bg-surface-muted/40 transition-colors ${className}`}>
      {children}
    </tr>
  );
}

export function TableHeaderCell({ children, className = "" }) {
  return <th className={`px-4 py-3 font-semibold whitespace-nowrap ${className}`}>{children}</th>;
}

export function TableCell({ children, className = "" }) {
  return <td className={`px-4 py-3.5 text-main ${className}`}>{children}</td>;
}
