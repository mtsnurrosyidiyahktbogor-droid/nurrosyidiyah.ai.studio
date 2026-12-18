import {
  ItemPengumumanPortal,
  KategoriPengumumanPortal,
} from '../types/madrasah';

export const KATEGORI_PENGUMUMAN_LIST: KategoriPengumumanPortal[] = [
  'Pengumuman',
  'Surat Edaran',
  'Prestasi',
  'Agenda',
];

export const MAX_PORTAL_PHOTOS_PER_ITEM = 6;

export function isValidPortalPhotoUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/')
  );
}

export function sanitizePortalPhotoUrls(urls?: string[]): string[] {
  if (!Array.isArray(urls)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of urls) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!isValidPortalPhotoUrl(trimmed)) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    valid.push(trimmed);
    if (valid.length >= MAX_PORTAL_PHOTOS_PER_ITEM) break;
  }
  return valid;
}

export function getPengumumanPhotos(
  item: Pick<ItemPengumumanPortal, 'fotoUrls'> & { fotoUrl?: string }
): string[] {
  const merged = [
    ...(Array.isArray(item.fotoUrls) ? item.fotoUrls : []),
    ...(typeof item.fotoUrl === 'string' ? [item.fotoUrl] : []),
  ];
  return sanitizePortalPhotoUrls(merged);
}

export function deriveRingkasan(
  ringkasanInput: string | undefined,
  detailText: string,
  maxLength = 175
): string {
  const custom = (ringkasanInput ?? '').trim();
  if (custom) return custom;

  const normalized = detailText.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  if (normalized.length <= maxLength) return normalized;

  const sliced = normalized.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trim()}…`;
}

export interface BuildPengumumanInput {
  kategori: KategoriPengumumanPortal;
  judul: string;
  nomorSurat?: string;
  tanggal: string;
  ringkasan?: string;
  detail: string;
  penulis: string;
  sorotan?: boolean;
  fotoUrls?: string[];
}

export function buildPengumumanItem(
  input: BuildPengumumanInput,
  existingId?: string
): { item?: ItemPengumumanPortal; error?: string } {
  const judul = input.judul.trim();
  const detail = input.detail.trim();
  const penulis = input.penulis.trim() || 'Tata Usaha / Operator Madrasah';
  const nomorSurat = input.nomorSurat?.trim() || undefined;
  const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(input.tanggal.trim())
    ? input.tanggal.trim()
    : new Date().toISOString().slice(0, 10);

  if (!judul) {
    return { error: 'Judul kabar, pengumuman, atau perihal surat wajib diisi.' };
  }
  if (!detail) {
    return { error: 'Kolom isi tulisan / redaksi pengumuman atau surat edaran wajib diisi.' };
  }

  const ringkasan = deriveRingkasan(input.ringkasan, detail);
  const fotoUrls = sanitizePortalPhotoUrls(input.fotoUrls);

  return {
    item: {
      id: existingId ?? `ANN-${Date.now()}`,
      kategori: input.kategori,
      judul,
      ...(nomorSurat ? { nomorSurat } : {}),
      tanggal,
      ringkasan,
      detail,
      penulis,
      sorotan: Boolean(input.sorotan),
      ...(fotoUrls.length > 0 ? { fotoUrls } : {}),
    },
  };
}

export function filterPengumumanItems(
  items: ItemPengumumanPortal[],
  kategori: 'Semua' | KategoriPengumumanPortal,
  search = ''
): ItemPengumumanPortal[] {
  const q = search.trim().toLowerCase();
  return items.filter((item) => {
    const matchCategory = kategori === 'Semua' || item.kategori === kategori;
    if (!matchCategory) return false;
    if (!q) return true;
    return (
      item.judul.toLowerCase().includes(q) ||
      item.ringkasan.toLowerCase().includes(q) ||
      item.detail.toLowerCase().includes(q) ||
      item.penulis.toLowerCase().includes(q) ||
      (item.nomorSurat?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function mergePengumumanSeed(
  stored: ItemPengumumanPortal[],
  seed: ItemPengumumanPortal[]
): ItemPengumumanPortal[] {
  if (!Array.isArray(stored) || stored.length === 0) return seed;
  const existingIds = new Set(stored.map((item) => item.id));
  const missingSeeds = seed.filter((s) => !existingIds.has(s.id));
  return [...stored, ...missingSeeds];
}
