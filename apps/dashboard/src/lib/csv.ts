/** Rows as a CSV (UTF-8 with BOM, so Excel reads the Arabic). */
export const csvOf = (rows: (string | number | null)[][]) => '\uFEFF' + rows.map((r) => r.map((c) => `"${safe(String(c ?? '')).replace(/"/g, '""')}"`).join(',')).join('\r\n');

/** A cell a spreadsheet would run as a formula (`=`, `+`, `-`, `@`) shows as text, as the API's exports do; a plain number does not. */
const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) ? `'${v}` : v);

/** An instant as Riyadh time `yyyy-MM-dd HH:mm`, the format of the API's CSV exports. */
export const csvTime = (iso: string) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso));

/** Saves rows as a CSV file in the browser. */
export const downloadCsv = (name: string, rows: (string | number | null)[][]) => saveCsv(name, csvOf(rows));

/** Saves CSV text (an API export's `content`) as a file, with the BOM Excel needs to read Arabic. */
export function saveCsv(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text.startsWith('\uFEFF') ? text : `\uFEFF${text}`], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
