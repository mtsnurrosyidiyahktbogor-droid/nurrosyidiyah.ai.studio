export const SCHOOL_IDENTITY = {
  nama: 'MTsS Nurrosyidiyah Kota Bogor',
  yayasan: 'Yayasan Nurrosyid (YANURSYID)',
  nsm: '121232710022',
  npsn: '20279518',
  akreditasi: 'B',
  alamatLengkap:
    'Jl. Kebon Pedes Gg. Mesjid No. 16 RT. 002/004, Kel. Kebon Pedes, Kec. Tanah Sareal, Kota Bogor, Jawa Barat 16162',
  wilayah: 'Kel. Kebon Pedes, Kec. Tanah Sareal, Kota Bogor',
  aksesJalan: 'Akses melalui Jl. Kebon Pedes menuju Gg. Mesjid No. 16',
  telepon: '(0251) 8368654',
  whatsappPpdb: '0857-8286-5938',
  email: 'mtsnurrosyidiyahktbogor@gmail.com',
  jamLayanan: [
    { hari: 'Senin – Jumat', waktu: '07.00 – 15.00 WIB' },
    { hari: 'Sabtu (TU & PPDB)', waktu: '07.30 – 12.00 WIB' },
  ],
} as const;

export function buildGoogleMapsSearchUrl(query?: string): string {
  const target =
    query?.trim() || `${SCHOOL_IDENTITY.nama}, ${SCHOOL_IDENTITY.alamatLengkap}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`;
}

export function buildGoogleMapsDirectionsUrl(destination?: string): string {
  const target =
    destination?.trim() || `${SCHOOL_IDENTITY.nama}, ${SCHOOL_IDENTITY.alamatLengkap}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`;
}

export function normalizeIndonesianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return `62${digits}`;
}

export function buildTelUrl(phone: string = SCHOOL_IDENTITY.telepon): string {
  const normalized = normalizeIndonesianPhone(phone);
  return `tel:+${normalized}`;
}

export function buildWhatsAppUrl(
  phone: string = SCHOOL_IDENTITY.whatsappPpdb,
  message = "Assalamu'alaikum Panitia PPDB MTsS Nurrosyidiyah Kota Bogor, saya ingin menanyakan informasi pendaftaran peserta didik baru."
): string {
  const normalized = normalizeIndonesianPhone(phone);
  const trimmedMsg = message.trim();
  if (!trimmedMsg) {
    return `https://wa.me/${normalized}`;
  }
  return `https://wa.me/${normalized}?text=${encodeURIComponent(trimmedMsg)}`;
}

export function buildMailtoUrl(
  email: string = SCHOOL_IDENTITY.email,
  subject?: string
): string {
  const cleanEmail = email.trim() || SCHOOL_IDENTITY.email;
  const cleanSubject = subject?.trim();
  if (!cleanSubject) {
    return `mailto:${cleanEmail}`;
  }
  return `mailto:${cleanEmail}?subject=${encodeURIComponent(cleanSubject)}`;
}

const HONORIFIC_PREFIXES = new Set([
  'drs',
  'dr',
  'prof',
  'h',
  'hj',
  'kh',
  'ust',
  'ustadz',
  'ustadzah',
  'ir',
]);

export function extractNameInitials(fullName: string): string {
  const baseName = fullName.split(',')[0]?.trim() ?? '';
  if (!baseName) return 'KM';

  const words = baseName
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z]/g, ''))
    .filter(Boolean);

  const significant = words.filter(
    (w) => !HONORIFIC_PREFIXES.has(w.toLowerCase())
  );
  const chosen = significant.length > 0 ? significant : words;
  if (chosen.length === 0) return 'KM';
  if (chosen.length === 1) return chosen[0].slice(0, 2).toUpperCase();
  return `${chosen[0][0]}${chosen[1][0]}`.toUpperCase();
}

export function resolveKamadPhotoUrl(
  url?: string,
  fallback = '/src/assets/images/foto_kepala_madrasah_1796435807070.jpg'
): string {
  const trimmed = url?.trim() ?? '';
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return fallback;
}

