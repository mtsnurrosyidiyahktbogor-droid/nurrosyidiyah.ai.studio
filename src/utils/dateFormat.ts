export const BULAN_PENDEK_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export const BULAN_PANJANG_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const HARI_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 0,
  januari: 0,
  january: 0,
  feb: 1,
  februari: 1,
  february: 1,
  mar: 2,
  maret: 2,
  march: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  june: 5,
  jul: 6,
  juli: 6,
  july: 6,
  agu: 7,
  agustus: 7,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
  dec: 11,
  december: 11,
};

function isValidYmd(year: number, monthIndex: number, day: number): boolean {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return false;
  if (!Number.isInteger(monthIndex) || monthIndex < 0 || monthIndex > 11) return false;
  if (!Number.isInteger(day) || day < 1 || day > 31) return false;
  const d = new Date(year, monthIndex, day);
  return (
    d.getFullYear() === year &&
    d.getMonth() === monthIndex &&
    d.getDate() === day
  );
}

/**
 * Parse Date object, ISO string (`YYYY-MM-DD`), Indonesian numeric (`DD/MM/YYYY` or `DD-MM-YYYY`),
 * Indonesian named date (`03 Des 2026`, `15 Juli 2026`), or Excel serial date into a local Date.
 */
export function parseFlexibleDate(input: Date | number | string | null | undefined): Date | null {
  if (input === null || input === undefined) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : new Date(input.getFullYear(), input.getMonth(), input.getDate());
  }
  if (typeof input === 'number') {
    // Excel serial date (days since 1899-12-30)
    if (input > 1000 && input < 90000) {
      const utcMs = Date.UTC(1899, 11, 30) + Math.round(input) * 86400000;
      const d = new Date(utcMs);
      return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    }
    return null;
  }

  const raw = String(input).trim();
  if (!raw || raw === '-') return null;

  // Strip optional trailing time portion like " 08:25 WIB" or "T08:25:00Z" or " · 08:25 WIB"
  const datePart = raw
    .replace(/\s*[·•]\s*\d{1,2}[:.]\d{2}.*$/i, '')
    .replace(/\s+\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s*WIB|\s*WITA|\s*WIT)?$/i, '')
    .replace(/T.*$/, '')
    .trim();

  // 1. ISO YYYY-MM-DD
  const isoMatch = datePart.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    return isValidYmd(y, m, d) ? new Date(y, m, d) : null;
  }

  // 2. DD/MM/YYYY or D/M/YYYY or DD-MM-YYYY
  const dmyNumMatch = datePart.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyNumMatch) {
    const d = Number(dmyNumMatch[1]);
    const m = Number(dmyNumMatch[2]) - 1;
    const y = Number(dmyNumMatch[3]);
    return isValidYmd(y, m, d) ? new Date(y, m, d) : null;
  }

  // 3. DD MMM YYYY or D MMMM YYYY (optional weekday prefix "Kamis, ")
  const cleanedNamed = datePart.replace(/^[A-Za-z]+,\s*/, '');
  const namedMatch = cleanedNamed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (namedMatch) {
    const d = Number(namedMatch[1]);
    const monthKey = namedMatch[2].toLowerCase();
    const y = Number(namedMatch[3]);
    const m = MONTH_NAME_MAP[monthKey];
    if (m !== undefined && isValidYmd(y, m, d)) {
      return new Date(y, m, d);
    }
  }

  return null;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Format tanggal ringkas modern untuk tabel, kartu, badge, dan ekspor data:
 * contoh: "03 Des 2026"
 */
export function formatTanggalModern(
  input: Date | number | string | null | undefined,
  fallback = '-'
): string {
  if (input === null || input === undefined) return fallback;
  const trimmed = typeof input === 'string' ? input.trim() : '';
  if (typeof input === 'string' && (!trimmed || trimmed === '-')) return fallback;

  const parsed = parseFlexibleDate(input);
  if (!parsed) {
    return typeof input === 'string' ? trimmed : fallback;
  }
  const day = pad2(parsed.getDate());
  const mon = BULAN_PENDEK_ID[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${day} ${mon} ${year}`;
}

/**
 * Format tanggal resmi lengkap untuk kop surat, tanda tangan, SK, dan cetak dokumen:
 * contoh: "3 Desember 2026"
 */
export function formatTanggalPanjang(
  input: Date | number | string | null | undefined,
  fallback = '-'
): string {
  if (input === null || input === undefined) return fallback;
  const trimmed = typeof input === 'string' ? input.trim() : '';
  if (typeof input === 'string' && (!trimmed || trimmed === '-')) return fallback;

  const parsed = parseFlexibleDate(input);
  if (!parsed) {
    return typeof input === 'string' ? trimmed : fallback;
  }
  return `${parsed.getDate()} ${BULAN_PANJANG_ID[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

/**
 * Format lengkap dengan hari untuk header portal & kalender:
 * contoh: "Kamis, 3 Desember 2026"
 */
export function formatTanggalHariPanjang(
  input: Date | number | string | null | undefined = new Date()
): string {
  const parsed = parseFlexibleDate(input) ?? new Date();
  const hari = HARI_ID[parsed.getDay()];
  return `${hari}, ${parsed.getDate()} ${BULAN_PANJANG_ID[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

/**
 * Format stempel tanggal & waktu modern:
 * "02/12/2026 08:25 WIB" -> "02 Des 2026 · 08:25 WIB"
 * "08:15 WIB" -> "08:15 WIB"
 */
export function formatTanggalWaktuModern(input: string | null | undefined, fallback = '-'): string {
  const raw = (input ?? '').trim();
  if (!raw || raw === '-') return fallback;

  const timeMatch = raw.match(/(\d{1,2})[:.](\d{2})(?:\s*(WIB|WITA|WIT))?/i);
  const parsedDate = parseFlexibleDate(raw);
  if (parsedDate && timeMatch) {
    const hh = pad2(Number(timeMatch[1]));
    const mm = pad2(Number(timeMatch[2]));
    const tz = (timeMatch[3] || 'WIB').toUpperCase();
    return `${formatTanggalModern(parsedDate)} · ${hh}:${mm} ${tz}`;
  }
  if (parsedDate) {
    return formatTanggalModern(parsedDate);
  }
  if (timeMatch) {
    const hh = pad2(Number(timeMatch[1]));
    const mm = pad2(Number(timeMatch[2]));
    const tz = (timeMatch[3] || 'WIB').toUpperCase();
    return `${hh}:${mm} ${tz}`;
  }
  return raw;
}

/**
 * Konversi ke ISO YYYY-MM-DD (menggunakan waktu lokal) untuk <input type="date">.
 */
export function toIsoDateInput(input: Date | number | string | null | undefined): string {
  const parsed = parseFlexibleDate(input);
  if (!parsed) return '';
  return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(parsed.getDate())}`;
}

export function todayIsoDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function todayModernDate(now: Date = new Date()): string {
  return formatTanggalModern(now);
}

export function todayFormalDate(now: Date = new Date()): string {
  return formatTanggalPanjang(now);
}

export function nowModernTimeOnly(now: Date = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())} WIB`;
}

export function nowModernTimestamp(now: Date = new Date()): string {
  return `${formatTanggalModern(now)} · ${pad2(now.getHours())}:${pad2(now.getMinutes())} WIB`;
}
