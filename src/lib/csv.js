const wibPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function getWibParts(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) return null;

  const parts = wibPartsFormatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour,
    minute: map.minute,
    second: map.second,
  };
}

/**
 * Format timestamp ISO menjadi "YYYY-MM-DD HH:mm:ss" zona WIB (Asia/Jakarta).
 */
export function formatWibCsvDateTime(isoString) {
  const parts = getWibParts(isoString);
  if (!parts) return '';
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

/**
 * Ambil tanggal hari ini zona WIB dalam format "YYYY-MM-DD" untuk nama file.
 */
export function getWibDateStamp(now = new Date()) {
  const parts = getWibParts(now);
  if (!parts) return '0000-00-00';
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * Ubah nilai angka menjadi string bilangan bulat tanpa simbol mata uang/pemisah.
 */
function toIntegerText(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0';
  return String(Math.trunc(numeric));
}

/**
 * Amankan teks dari CSV formula injection (Excel) dan escape sesuai RFC 4180.
 */
export function escapeCsvCell(value, { isNumeric = false } = {}) {
  let text = value === null || value === undefined ? '' : String(value);

  if (!isNumeric && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export const TRANSACTION_CSV_HEADERS = [
  'Nomor Transaksi',
  'Waktu (WIB)',
  'Nama Produk',
  'Satuan',
  'Qty',
  'Harga Satuan',
  'Subtotal',
  'Total Transaksi',
  'Uang Diterima',
  'Kembalian',
];

/**
 * Bangun string CSV (dengan UTF-8 BOM & CRLF untuk Excel) dari array header
 * transaksi dan item snapshot. Urutan mengikuti urutan `transactions`.
 * Mengembalikan { csv, rowCount }.
 */
export function buildTransactionsCsv(transactions, items) {
  const itemsByTx = new Map();
  for (const item of items) {
    const list = itemsByTx.get(item.transaction_id) ?? [];
    list.push(item);
    itemsByTx.set(item.transaction_id, list);
  }

  const lines = [TRANSACTION_CSV_HEADERS.map((h) => escapeCsvCell(h)).join(',')];
  let rowCount = 0;

  for (const tx of transactions) {
    const txItems = itemsByTx.get(tx.id) ?? [];
    const waktuWib = formatWibCsvDateTime(tx.created_at);
    const totalHarga = toIntegerText(tx.total_harga);
    const uangDiterima = toIntegerText(tx.uang_diterima);
    const kembalian = toIntegerText(tx.kembalian);

    for (const item of txItems) {
      const qtyNum = Math.trunc(Number(item.qty ?? 0));
      const hargaSnapshotNum = Math.trunc(Number(item.harga_jual_snapshot ?? 0));
      // Utamakan kolom subtotal tersimpan; fallback hanya dari qty × harga_jual_snapshot
      const subtotalValue =
        item.subtotal !== null && item.subtotal !== undefined
          ? item.subtotal
          : qtyNum * hargaSnapshotNum;

      const row = [
        escapeCsvCell(tx.nomor_transaksi),
        escapeCsvCell(waktuWib),
        escapeCsvCell(item.nama_produk_snapshot),
        escapeCsvCell(item.satuan_snapshot),
        escapeCsvCell(toIntegerText(qtyNum), { isNumeric: true }),
        escapeCsvCell(toIntegerText(hargaSnapshotNum), { isNumeric: true }),
        escapeCsvCell(toIntegerText(subtotalValue), { isNumeric: true }),
        escapeCsvCell(totalHarga, { isNumeric: true }),
        escapeCsvCell(uangDiterima, { isNumeric: true }),
        escapeCsvCell(kembalian, { isNumeric: true }),
      ];

      lines.push(row.join(','));
      rowCount += 1;
    }
  }

  return {
    csv: `\uFEFF${lines.join('\r\n')}`,
    rowCount,
  };
}

/**
 * Picu unduhan file CSV di browser memakai Blob UTF-8.
 */
export function triggerCsvDownload(csvContent, filename) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
