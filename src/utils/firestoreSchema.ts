import {
  AkunGTK,
  ItemPengumumanPortal,
  KategoriPengumumanPortal,
  PendaftarPPDB,
  ProfilPimpinan,
} from '../types/madrasah';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  idMaxLength: 128,
  namaMinLength: 2,
  namaMaxLength: 120,
  emailMaxLength: 150,
  userMinLength: 3,
  userMaxLength: 64,
  passwordHashMinLength: 20,
  passwordHashMaxLength: 256,
  passwordHashPattern: /^pbkdf2\$/,
  pengumumanJudulMin: 3,
  pengumumanJudulMax: 200,
  pengumumanNomorSuratMax: 100,
  pengumumanTanggalPattern: /^\d{4}-\d{2}-\d{2}$/,
  pengumumanRingkasanMin: 3,
  pengumumanRingkasanMax: 400,
  pengumumanDetailMin: 5,
  pengumumanDetailMax: 8000,
  pengumumanMaxPhotos: 6,
  fotoDataUrlMaxLength: 350000,
  ppdbNoRegMin: 6,
  ppdbNoRegMax: 32,
  ppdbBerkasMax: 10,
  alamatMaxLength: 300,
  shortTextMax: 120,
  mediumTextMax: 500,
  longTextMax: 4000,
} as const;

export const ALLOWED_PERAN = [
  'Kepala Madrasah',
  'Operator',
  'Guru',
  'Tata Usaha',
] as const;

export const ALLOWED_PENGUMUMAN_KATEGORI: readonly KategoriPengumumanPortal[] = [
  'Pengumuman',
  'Surat Edaran',
  'Prestasi',
  'Agenda',
] as const;

export const ALLOWED_JALUR_PPDB = [
  'Reguler',
  'Prestasi',
  'Tahfidz',
  'Afirmasi',
] as const;

export const ALLOWED_STATUS_PPDB = [
  'Menunggu',
  'Diterima',
  'Perbaikan',
  'Ditolak',
] as const;

/**
 * Menghapus properti `undefined` secara rekursif agar payload kompatibel dengan Firestore.
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.idMaxLength &&
    BLUEPRINT_LIMITS.idPattern.test(id)
  );
}

export function clampString(val: string | undefined | null, maxLen: number): string {
  const s = String(val ?? '').trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

export function sanitizePengumumanPayload(
  item: ItemPengumumanPortal
): { ok: true; data: ItemPengumumanPortal } | { ok: false; error: string } {
  if (!isValidFirestoreId(item.id)) {
    return { ok: false, error: 'ID publikasi tidak valid.' };
  }
  if (!ALLOWED_PENGUMUMAN_KATEGORI.includes(item.kategori)) {
    return { ok: false, error: 'Kategori publikasi tidak dikenali.' };
  }
  const judul = clampString(item.judul, BLUEPRINT_LIMITS.pengumumanJudulMax);
  if (judul.length < BLUEPRINT_LIMITS.pengumumanJudulMin) {
    return { ok: false, error: 'Judul publikasi minimal 3 karakter.' };
  }
  const tanggal = clampString(item.tanggal, 20);
  if (!BLUEPRINT_LIMITS.pengumumanTanggalPattern.test(tanggal)) {
    return { ok: false, error: 'Format tanggal harus YYYY-MM-DD.' };
  }
  const detail = clampString(item.detail, BLUEPRINT_LIMITS.pengumumanDetailMax);
  if (detail.length < BLUEPRINT_LIMITS.pengumumanDetailMin) {
    return { ok: false, error: 'Isi tulisan minimal 5 karakter.' };
  }
  const ringkasanRaw = clampString(item.ringkasan, BLUEPRINT_LIMITS.pengumumanRingkasanMax);
  const ringkasan =
    ringkasanRaw.length >= BLUEPRINT_LIMITS.pengumumanRingkasanMin
      ? ringkasanRaw
      : clampString(detail, BLUEPRINT_LIMITS.pengumumanRingkasanMax);
  const penulis = clampString(item.penulis, BLUEPRINT_LIMITS.namaMaxLength);
  if (penulis.length < BLUEPRINT_LIMITS.namaMinLength) {
    return { ok: false, error: 'Nama penulis minimal 2 karakter.' };
  }

  const fotoUrls = (item.fotoUrls ?? [])
    .slice(0, BLUEPRINT_LIMITS.pengumumanMaxPhotos)
    .filter(
      (u) =>
        typeof u === 'string' &&
        u.length > 0 &&
        u.length <= BLUEPRINT_LIMITS.fotoDataUrlMaxLength
    );

  const nomorSurat = clampString(item.nomorSurat, BLUEPRINT_LIMITS.pengumumanNomorSuratMax);

  const sanitized: ItemPengumumanPortal = {
    id: item.id,
    kategori: item.kategori,
    judul,
    tanggal,
    ringkasan,
    detail,
    penulis,
    sorotan: Boolean(item.sorotan),
    fotoUrls,
    ...(nomorSurat ? { nomorSurat } : {}),
  };

  return { ok: true, data: sanitized };
}

export function sanitizePpdbPayload(
  p: PendaftarPPDB
): { ok: true; data: PendaftarPPDB } | { ok: false; error: string } {
  if (!isValidFirestoreId(p.id) || !isValidFirestoreId(p.noReg)) {
    return { ok: false, error: 'ID atau nomor registrasi PPDB tidak valid.' };
  }
  if (
    p.noReg.length < BLUEPRINT_LIMITS.ppdbNoRegMin ||
    p.noReg.length > BLUEPRINT_LIMITS.ppdbNoRegMax
  ) {
    return { ok: false, error: 'Panjang nomor registrasi PPDB di luar batas.' };
  }
  if (!ALLOWED_JALUR_PPDB.includes(p.jalur)) {
    return { ok: false, error: 'Jalur PPDB tidak valid.' };
  }
  if (!ALLOWED_STATUS_PPDB.includes(p.status)) {
    return { ok: false, error: 'Status PPDB tidak valid.' };
  }
  const nama = clampString(p.nama, BLUEPRINT_LIMITS.namaMaxLength);
  if (nama.length < BLUEPRINT_LIMITS.namaMinLength) {
    return { ok: false, error: 'Nama calon siswa minimal 2 karakter.' };
  }
  const nisn = clampString(p.nisn, 20);
  if (nisn.length < 4) {
    return { ok: false, error: 'NISN minimal 4 karakter.' };
  }
  const asal = clampString(p.asal, BLUEPRINT_LIMITS.shortTextMax);
  if (asal.length < 2) {
    return { ok: false, error: 'Asal sekolah minimal 2 karakter.' };
  }
  const hp = clampString(p.hp, 25);
  if (hp.length < 6) {
    return { ok: false, error: 'Nomor WhatsApp minimal 6 karakter.' };
  }
  const alamat = clampString(p.alamat || 'Kota Bogor', BLUEPRINT_LIMITS.alamatMaxLength);
  if (alamat.length < 3) {
    return { ok: false, error: 'Alamat minimal 3 karakter.' };
  }

  return {
    ok: true,
    data: {
      id: p.id,
      noReg: p.noReg,
      tanggal: clampString(p.tanggal, 40),
      jalur: p.jalur,
      nama,
      nisn,
      nik: clampString(p.nik, 24),
      jk: p.jk === 'P' ? 'P' : 'L',
      ttl: clampString(p.ttl || 'Bogor, -', 100),
      asal,
      ayah: clampString(p.ayah || '-', BLUEPRINT_LIMITS.namaMaxLength),
      ibu: clampString(p.ibu || '-', BLUEPRINT_LIMITS.namaMaxLength),
      hp,
      alamat,
      berkas: (p.berkas ?? [])
        .slice(0, BLUEPRINT_LIMITS.ppdbBerkasMax)
        .map((b) => clampString(b, 80))
        .filter(Boolean),
      status: p.status,
      noSK: clampString(p.noSK, 80),
      targetKelas: clampString(p.targetKelas || 'VII-A', 20),
      migrated: Boolean(p.migrated),
    },
  };
}

export function sanitizeAkunGtkForFirestore(
  akun: AkunGTK
): { ok: true; data: Omit<AkunGTK, 'pass'> } | { ok: false; error: string } {
  if (!isValidFirestoreId(akun.id)) {
    return { ok: false, error: 'ID akun GTK tidak valid.' };
  }
  if (!ALLOWED_PERAN.includes(akun.peran)) {
    return { ok: false, error: 'Peran akun GTK tidak valid.' };
  }
  const nama = clampString(akun.nama, BLUEPRINT_LIMITS.namaMaxLength);
  const user = clampString(akun.user, BLUEPRINT_LIMITS.userMaxLength);
  const passwordHash = clampString(akun.passwordHash, BLUEPRINT_LIMITS.passwordHashMaxLength);

  if (nama.length < BLUEPRINT_LIMITS.namaMinLength || user.length < BLUEPRINT_LIMITS.userMinLength) {
    return { ok: false, error: 'Nama atau username akun GTK terlalu pendek.' };
  }
  if (
    passwordHash.length < BLUEPRINT_LIMITS.passwordHashMinLength ||
    !BLUEPRINT_LIMITS.passwordHashPattern.test(passwordHash)
  ) {
    return { ok: false, error: 'Akun GTK wajib memiliki passwordHash PBKDF2 sebelum disimpan ke cloud.' };
  }

  return {
    ok: true,
    data: {
      id: akun.id,
      nama,
      peran: akun.peran,
      user,
      passwordHash,
      passwordUpdatedAt: clampString(akun.passwordUpdatedAt, 64),
      isDefaultPassword: Boolean(akun.isDefaultPassword),
      mustChangePassword: Boolean(akun.mustChangePassword),
    },
  };
}

export function sanitizeProfilPimpinan(
  profil: ProfilPimpinan
): { ok: true; data: ProfilPimpinan } | { ok: false; error: string } {
  const namaKamad = clampString(profil.namaKamad, BLUEPRINT_LIMITS.namaMaxLength);
  const nipKamad = clampString(profil.nipKamad, 40);
  const noSKDefault = clampString(profil.noSKDefault, 80);
  const tglSKDefault = clampString(profil.tglSKDefault, 40);
  if (namaKamad.length < 2 || !nipKamad || !noSKDefault || !tglSKDefault) {
    return { ok: false, error: 'Data profil Kepala Madrasah belum lengkap.' };
  }
  const fotoKamadUrl = profil.fotoKamadUrl
    ? clampString(profil.fotoKamadUrl, BLUEPRINT_LIMITS.fotoDataUrlMaxLength)
    : undefined;

  return {
    ok: true,
    data: {
      namaKamad,
      nipKamad,
      noSKDefault,
      tglSKDefault,
      ...(fotoKamadUrl ? { fotoKamadUrl } : {}),
    },
  };
}
