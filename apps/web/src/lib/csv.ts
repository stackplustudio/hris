export function csvCell(value: unknown): string {
  let content = value === null || value === undefined ? '' : String(value);
  if (/^[\s\u0000-\u001f]*[=+@-]/u.test(content) && !/^[+-]?\d+(?:\.\d+)?$/.test(content.trim())) content = "'" + content;
  return '"' + content.replace(/"/g, '""') + '"';
}
