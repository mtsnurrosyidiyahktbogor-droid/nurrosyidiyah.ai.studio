import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeAkunGtkForFirestore,
  sanitizePengumumanPayload,
  sanitizePpdbPayload,
  sanitizeProfilPimpinan,
  stripUndefinedDeep,
} from './firestoreSchema';

test('stripUndefinedDeep removes undefined properties recursively without mutating valid values', () => {
  const input = {
    a: 'hello',
    b: undefined,
    nested: { x: 1, y: undefined },
    arr: [1, undefined, { z: undefined, ok: true }],
  };
  assert.deepEqual(stripUndefinedDeep(input), {
    a: 'hello',
    nested: { x: 1 },
    arr: [1, { ok: true }],
  });
});

test('sanitizePengumumanPayload validates required fields and limits photo count', () => {
  const res = sanitizePengumumanPayload({
    id: 'ANN-101',
    kategori: 'Surat Edaran',
    judul: 'Edaran Persiapan Penilaian Akhir Semester',
    nomorSurat: '045/MTs.NR/XII/2026',
    tanggal: '2026-12-06',
    ringkasan: 'Ringkasan resmi surat edaran.',
    detail: 'Isi lengkap surat edaran untuk seluruh wali murid.',
    penulis: 'Tata Usaha Madrasah',
    sorotan: true,
    fotoUrls: ['data:image/jpeg;base64,abc', '', 'https://example.com/1.jpg'],
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.fotoUrls?.length, 2);
    assert.equal(res.data.nomorSurat, '045/MTs.NR/XII/2026');
  }

  const badDate = sanitizePengumumanPayload({
    id: 'ANN-102',
    kategori: 'Pengumuman',
    judul: 'Pengumuman Salah Tanggal',
    tanggal: '06-12-2026',
    ringkasan: 'Ringkasan',
    detail: 'Detail isi pengumuman',
    penulis: 'Operator',
  });
  assert.equal(badDate.ok, false);
});

test('sanitizePpdbPayload validates IDs, jalur, status, and clamps strings', () => {
  const okRes = sanitizePpdbPayload({
    id: 'P-17000001',
    noReg: 'PPDB-2026-8421',
    tanggal: '06 Desember 2026',
    jalur: 'Reguler',
    nama: 'Ahmad Fauzan',
    nisn: '0145566778',
    nik: '3271010101140001',
    jk: 'L',
    ttl: 'Bogor, 10 Maret 2014',
    asal: 'SDN Kebon Pedes 1',
    ayah: 'Budi Santoso',
    ibu: 'Siti Aminah',
    hp: '081234567890',
    alamat: 'Jl. Kh. Sholeh Iskandar No. 12 Bogor',
    berkas: ['Fotokopi KK'],
    status: 'Menunggu',
    noSK: '',
    targetKelas: 'VII-A',
    migrated: false,
  });
  assert.equal(okRes.ok, true);

  const badNoReg = sanitizePpdbPayload({
    id: 'P-1',
    noReg: 'invalid/id',
    tanggal: '06 Desember 2026',
    jalur: 'Reguler',
    nama: 'Budi',
    nisn: '0145566778',
    nik: '',
    jk: 'L',
    ttl: 'Bogor',
    asal: 'SDN 1',
    ayah: 'A',
    ibu: 'B',
    hp: '08123456',
    alamat: 'Bogor Kota',
    berkas: [],
    status: 'Menunggu',
    noSK: '',
    targetKelas: 'VII-A',
    migrated: false,
  });
  assert.equal(badNoReg.ok, false);
});

test('sanitizeAkunGtkForFirestore strips plaintext pass and requires pbkdf2 hash', () => {
  const withHash = sanitizeAkunGtkForFirestore({
    id: 'GTK-1',
    nama: 'Ahmad Fauzi',
    peran: 'Guru',
    user: 'ahmad.fauzi',
    pass: 'should-not-leak',
    passwordHash: 'pbkdf2$100000$abcd$efghijklmnopqrstuvwxyz',
    isDefaultPassword: false,
    mustChangePassword: false,
  });
  assert.equal(withHash.ok, true);
  if (withHash.ok) {
    assert.equal('pass' in withHash.data, false);
  }

  const missingHash = sanitizeAkunGtkForFirestore({
    id: 'GTK-2',
    nama: 'Budi',
    peran: 'Guru',
    user: 'budi',
    pass: '123456',
  });
  assert.equal(missingHash.ok, false);
});

test('sanitizeProfilPimpinan keeps required leadership fields and omits empty photo', () => {
  const res = sanitizeProfilPimpinan({
    namaKamad: 'H. Ahmad Rosyidi, M.Pd.',
    nipKamad: '197801012005011002',
    noSKDefault: '001/PPDB/2026',
    tglSKDefault: '15 Juli 2026',
    fotoKamadUrl: '',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal('fotoKamadUrl' in res.data, false);
  }
});
