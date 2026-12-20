function removeNewlines(value: string): string {
  return value.replace(/\r\n|\r|\n/g, ' ');
}

/** Serialize a field value for QR code or display; TBA-team-and-robot is stored as an object. */
export function fieldValueToQrString(value: unknown): string {
  if (value != null && typeof value === 'object' && 'teamNumber' in value) {
    const { teamNumber } = value as { teamNumber: number };
    return String(teamNumber);
  }
  if (value === null || value === undefined) return '';
  return removeNewlines(String(value));
}

export function serializeRow(
  fields: readonly { value: unknown }[],
  delimiter: string,
) {
  return fields.map(field => fieldValueToQrString(field.value)).join(delimiter);
}

/** Quote a CSV cell when it contains a comma, a double quote or a line break. */
function escapeCsvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/**
 * Serialize the form as a CSV document: a header row of field codes followed
 * by one row of values. Cells use the same text as the QR code, but the
 * separator is always a comma, whatever delimiter the config uses for QR data.
 */
export function serializeCsv(
  fields: readonly { code: string; value: unknown }[],
) {
  const header = fields.map(field => escapeCsvCell(field.code)).join(',');
  const row = fields
    .map(field => escapeCsvCell(fieldValueToQrString(field.value)))
    .join(',');
  return `${header}\r\n${row}\r\n`;
}

/** File name for a downloaded CSV, e.g. `1306-M12.csv`. */
export function csvFilename(
  fields: readonly { code: string; value: unknown }[],
) {
  const valueOf = (code: string) =>
    fieldValueToQrString(fields.find(field => field.code === code)?.value);
  const team = valueOf('robot');
  const match = valueOf('matchNumber');
  const name = [team, match && `M${match}`]
    .filter(Boolean)
    .join('-')
    .replace(/[^A-Za-z0-9._-]+/g, '_');
  return `${name || 'qrscout'}.csv`;
}
