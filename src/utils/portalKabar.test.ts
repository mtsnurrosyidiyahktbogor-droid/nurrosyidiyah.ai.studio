import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPengumumanItem,
  deriveRingkasan,
  filterPengumumanItems,
  getPengumumanPhotos,
  mergePengumumanSeed,
  sanitizePortalPhotoUrls,
} from './portalKabar';
import { ItemPengumumanPortal } from '../types/madrasah';

test('deriveRingkasan preserves custom summary and trims long detail cleanly', () => {
  assert.equal(deriveRingkasan('Ringkasan khusus', 'Isi panjang sekali'), 'Ringkasan khusus');

  const short = deriveRingkasan('', 'Pengumuman libur awal Ramadhan.\nHarap diperhatikan.');
  assert.equal(short, 'Pengumuman libur awal Ramadhan. Harap diperhatikan.');

  const longText =
    'Sehubungan dengan pelaksanaan Asesmen Sumatif Akhir Semester Ganjil Tahun Pelajaran 2026/2027 di lingkungan MTsS Nurrosyidiyah Kota Bogor, maka seluruh wali murid dan peserta didik diharapkan hadir tepat waktu.';
  const excerpt = deriveRingkasan('', longText, 80);
  assert.ok(excerpt.endsWith('…'));
  assert.ok(excerpt.length <= 80);
});

test('sanitizePortalPhotoUrls keeps safe URLs, deduplicates, and rejects unsafe schemes', () => {
  const result = sanitizePortalPhotoUrls([
    'javascript:alert(1)',
    '',
    '/assets/aistudio/fotomadrasah_51446634.jpg',
    'data:image/jpeg;base64,abc123',
    '/assets/aistudio/fotomadrasah_51446634.jpg',
    'https://mtsnurrosyidiyah.sch.id/foto.jpg',
  ]);

  assert.deepEqual(result, [
    '/assets/aistudio/fotomadrasah_51446634.jpg',
    'data:image/jpeg;base64,abc123',
    'https://mtsnurrosyidiyah.sch.id/foto.jpg',
  ]);
});

test('buildPengumumanItem validates required fields and builds Surat Edaran with photos', () => {
  const missingTitle = buildPengumumanItem({
    kategori: 'Surat Edaran',
    judul: '   ',
    tanggal: '2026-12-05',
    detail: 'Isi edaran',
    penulis: 'Tata Usaha',
  });
  assert.ok(missingTitle.error);

  const missingDetail = buildPengumumanItem({
    kategori: 'Pengumuman',
    judul: 'Judul Valid',
    tanggal: '2026-12-05',
    detail: '  ',
    penulis: 'Operator',
  });
  assert.ok(missingDetail.error);

  const created = buildPengumumanItem(
    {
      kategori: 'Surat Edaran',
      judul: 'Edaran Pembagian Rapor Semester Ganjil',
      nomorSurat: '019/MTs.10.22/SE/12/2026',
      tanggal: '2026-12-05',
      detail: 'Diberitahukan kepada Bapak/Ibu Orang Tua Siswa kelas VII-IX agar mengambil rapor.',
      penulis: 'Kepala Madrasah',
      sorotan: true,
      fotoUrls: ['/src/assets/images/galeri_asesmen_cbt_1796396523719.jpg', 'javascript:void(0)'],
    },
    'ANN-TEST-1'
  );

  assert.equal(created.error, undefined);
  assert.ok(created.item);
  assert.equal(created.item.id, 'ANN-TEST-1');
  assert.equal(created.item.kategori, 'Surat Edaran');
  assert.equal(created.item.nomorSurat, '019/MTs.10.22/SE/12/2026');
  assert.equal(created.item.sorotan, true);
  assert.deepEqual(created.item.fotoUrls, [
    '/src/assets/images/galeri_asesmen_cbt_1796396523719.jpg',
  ]);
});

test('filterPengumumanItems filters by category and search query including nomorSurat', () => {
  const sample: ItemPengumumanPortal[] = [
    {
      id: '1',
      kategori: 'Surat Edaran',
      judul: 'Edaran Ujian Semester',
      nomorSurat: '005/SE/MTs/2026',
      tanggal: '2026-12-05',
      ringkasan: 'Ringkas 1',
      detail: 'Detail ujian',
      penulis: 'TU',
    },
    {
      id: '2',
      kategori: 'Prestasi',
      judul: 'Juara KSM Kota Bogor',
      tanggal: '2026-12-01',
      ringkasan: 'Ringkas 2',
      detail: 'Detail prestasi',
      penulis: 'Kesiswaan',
    },
  ];

  assert.equal(filterPengumumanItems(sample, 'Semua').length, 2);
  assert.equal(filterPengumumanItems(sample, 'Surat Edaran').length, 1);
  assert.equal(filterPengumumanItems(sample, 'Semua', '005/SE').length, 1);
  assert.equal(filterPengumumanItems(sample, 'Prestasi', 'Ujian').length, 0);
});

test('mergePengumumanSeed preserves existing items and appends new seed categories safely', () => {
  const stored: ItemPengumumanPortal[] = [
    {
      id: 'ANN-1',
      kategori: 'Pengumuman',
      judul: 'Custom Edited Title',
      tanggal: '2026-12-01',
      ringkasan: 'Custom',
      detail: 'Detail',
      penulis: 'Operator',
    },
  ];
  const seed: ItemPengumumanPortal[] = [
    {
      id: 'ANN-1',
      kategori: 'Pengumuman',
      judul: 'Original Seed',
      tanggal: '2026-12-01',
      ringkasan: 'Seed',
      detail: 'Seed detail',
      penulis: 'Panitia',
    },
    {
      id: 'ANN-7',
      kategori: 'Surat Edaran',
      judul: 'Edaran Baru',
      tanggal: '2026-12-04',
      ringkasan: 'Ringkas',
      detail: 'Isi edaran',
      penulis: 'Kamad',
    },
  ];

  const merged = mergePengumumanSeed(stored, seed);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].judul, 'Custom Edited Title');
  assert.equal(merged[1].id, 'ANN-7');
  assert.deepEqual(
    getPengumumanPhotos({ fotoUrls: ['/a.jpg'], fotoUrl: '/b.jpg' }),
    ['/a.jpg', '/b.jpg']
  );
});
