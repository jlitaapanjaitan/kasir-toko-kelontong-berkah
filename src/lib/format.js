const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/**
 * Format angka bulat rupiah menjadi contoh: Rp58.000
 */
export function formatRupiah(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 'Rp0';
  }
  const rounded = Math.trunc(numeric);
  return `Rp${rupiahFormatter.format(rounded)}`;
}

/**
 * Parse teks input menjadi bilangan bulat ketat (tanpa desimal/huruf/spasi di tengah).
 * Mengembalikan { ok: true, value: number } atau { ok: false, reason: 'empty' | 'invalid' }.
 */
export function parseStrictInteger(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return { ok: false, reason: 'empty' };
  }
  if (!/^-?\d+$/.test(trimmed)) {
    return { ok: false, reason: 'invalid' };
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed)) {
    return { ok: false, reason: 'invalid' };
  }
  return { ok: true, value: parsed };
}

const wibDateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Format timestamp ISO menjadi tanggal & jam WIB (Asia/Jakarta).
 */
export function formatWibDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return `${wibDateTimeFormatter.format(date)} WIB`;
}

const wibLongDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * Format tanggal YYYY-MM-DD (atau timestamp ISO) menjadi tanggal panjang WIB.
 * Contoh: "Senin, 28 Desember 2026"
 */
export function formatWibDate(value) {
  if (!value) return '-';
  const raw = String(value).trim();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T12:00:00+07:00`)
    : new Date(raw);
  if (Number.isNaN(date.getTime())) return '-';
  return wibLongDateFormatter.format(date);
}
