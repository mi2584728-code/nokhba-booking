/* Turns rows of text into a CSV file the browser downloads.
   The byte order mark at the start is what makes Excel read the Arabic. */

function csvCell(value) {
  const text = String(value === undefined || value === null ? '' : value);

  if (/[",\n\r]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }

  return text;
}

function buildCsv(rows) {
  return '\ufeff' + rows.map(function (row) {
    return row.map(csvCell).join(',');
  }).join('\r\n');
}

function downloadCsv(filename, rows) {
  const blob = new Blob([buildCsv(rows)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
