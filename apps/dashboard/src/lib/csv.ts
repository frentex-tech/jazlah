/** Rows as a CSV (UTF-8 with BOM, so Excel reads the Arabic). */
export const csvOf = (rows: (string | number | null)[][]) => '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');

/** Saves rows as a CSV file in the browser. */
export function downloadCsv(name: string, rows: (string | number | null)[][]) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csvOf(rows)], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
