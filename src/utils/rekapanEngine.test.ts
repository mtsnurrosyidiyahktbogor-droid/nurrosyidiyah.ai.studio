import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  DAFTAR_ROMBEL,
  SEED_CAPAIAN_MAPEL,
  SEED_DATA_GURU,
  SEED_JURNAL,
  SEED_PPDB,
  SEED_RIWAYAT_GURU_NONAKTIF,
  SEED_SISWA,
} from '../data/seedData';
import { SEED_HASIL_CBT } from '../data/cbtSeedData';
import {
  SEED_ATP_FASE_D,
  SEED_MODUL_AJAR,
  SEED_PROMES,
  SEED_PROTA,
  SEED_SUPERVISI_RECORDS,
} from '../data/perangkatAjarSeedData';
import {
  KOLOM_KELENGKAPAN_GURU,
  buildBlankTemplateWorkbook,
  buildNonaktifExportRows,
  buildPopulatedRekapWorkbook,
  buildRekapDataGuru,
  buildRekapJurnalGuru,
  buildRekapNilaiUjian,
  buildRekapPerangkatSupervisi,
  buildRekapPpdbTU,
  buildRekapRombelTU,
  composeTtl,
  deactivateGuruRecord,
  deleteHistoryEntry,
  extractTempatTanggalLahir,
  paginateRecords,
  parseGuruTuWorkbook,
  removeInactiveGuruWithHistory,
  resolveStatusSertifikasiGtk,
  restoreGuruFromHistory,
  updateHistoryEntry,
  workbookToUint8Array,
} from './rekapanEngine';

test('buildRekapDataGuru calculates completeness percentage and flags missing teacher fields', () => {
  const rows = buildRekapDataGuru(SEED_DATA_GURU);
  assert.equal(rows.length, SEED_DATA_GURU.length);

  const ahmadFauzi = rows.find((g) => g.nama.includes('Ahmad Fauzi'));
  assert.ok(ahmadFauzi);
  assert.equal(ahmadFauzi.kelengkapanPersen, 100);
  assert.equal(ahmadFauzi.kekuranganData.length, 0);

  const dewi = rows.find((g) => g.nama.includes('Dewi Sartika'));
  assert.ok(dewi);
  assert.equal(dewi.kelengkapanPersen, 80);
  assert.ok(dewi.kekuranganData.includes('NIK 16 digit'));
  assert.ok(dewi.kekuranganData.includes('Email / Alamat'));

  const tuOnly = buildRekapDataGuru(SEED_DATA_GURU, '', 'Tata Usaha');
  assert.ok(tuOnly.length >= 3);
  const kaurTu = tuOnly.find((g) => g.nama.includes('Rahmat Hidayat'));
  assert.ok(kaurTu);
  assert.equal(kaurTu.kelengkapanPersen, 100);

  const filtered = buildRekapDataGuru(SEED_DATA_GURU, 'Matematika');
  assert.equal(filtered.length, 1);
  assert.ok(filtered[0].nama.includes('Siti Aminah'));

  // Search by Tempat Lahir
  const byBirthPlace = buildRekapDataGuru(SEED_DATA_GURU, 'Garut');
  assert.equal(byBirthPlace.length, 1);
  assert.ok(byBirthPlace[0].nama.includes('Muhammad Ridwan'));
  assert.equal(byBirthPlace[0].tempatLahir, 'Garut');
  assert.equal(byBirthPlace[0].tanggalLahir, '02 Sep 1988');

  // Search by NRG & Jenis Kelamin
  const byNrg = buildRekapDataGuru(SEED_DATA_GURU, '091241008812');
  assert.equal(byNrg.length, 1);
  assert.ok(byNrg[0].nama.includes('Ahmad Nurrosyid'));
  assert.equal(byNrg[0].jk, 'L');
  assert.equal(byNrg[0].nrg, '091241008812');

  const perempuanOnly = buildRekapDataGuru(SEED_DATA_GURU, 'Perempuan');
  assert.ok(perempuanOnly.length >= 4);
  assert.ok(perempuanOnly.every((g) => g.jk === 'P'));

  // Search by PNS Kemenag & Inpassing Kemenag
  const pnsKemenagRows = buildRekapDataGuru(SEED_DATA_GURU, 'PNS Kemenag');
  assert.ok(pnsKemenagRows.length >= 1);
  assert.ok(pnsKemenagRows.every((g) => g.statusKepegawaian === 'PNS Kemenag'));

  const inpassingRows = buildRekapDataGuru(SEED_DATA_GURU, 'Inpassing Kemenag');
  assert.ok(inpassingRows.length >= 3);
  assert.ok(inpassingRows.every((g) => resolveStatusSertifikasiGtk(g) === 'Inpassing Kemenag'));

  // Missing Tempat Lahir audit flag
  const missingBirthPlace = buildRekapDataGuru([
    {
      ...ahmadFauzi,
      id: 'G-TEST-NO-TMPT',
      tempatLahir: '',
      tanggalLahir: '06 Jan 1984',
      ttl: '06 Jan 1984',
    },
  ])[0];
  assert.equal(missingBirthPlace.kelengkapanPersen, 90);
  assert.ok(missingBirthPlace.kekuranganData.includes('Tempat Lahir'));
});

test('buildRekapJurnalGuru aggregates teacher meetings, attendance and Panca Cinta pillar', () => {
  const rows = buildRekapJurnalGuru(SEED_JURNAL);
  assert.ok(rows.length >= 6);
  const ahmad = rows.find((r) => r.guru.includes('Ahmad Fauzi'));
  assert.ok(ahmad);
  assert.equal(ahmad.jumlahPertemuan, 1);
  assert.equal(ahmad.totalHadir, 28);
  assert.equal(ahmad.pilarDominan, '4. Cinta Diri & Sesama');
});

test('buildRekapPerangkatSupervisi summarizes Modul Ajar, ATP, Prota, Promes & supervision score', () => {
  const rows = buildRekapPerangkatSupervisi(
    SEED_MODUL_AJAR,
    SEED_ATP_FASE_D,
    SEED_PROTA,
    SEED_PROMES,
    SEED_SUPERVISI_RECORDS
  );
  assert.ok(rows.length > 0);
  const verifiedRow = rows.find((r) => r.terverifikasi > 0);
  assert.ok(verifiedRow);
  assert.ok(verifiedRow.rataSkorSupervisi !== null && verifiedRow.rataSkorSupervisi >= 80);
});

test('buildRekapNilaiUjian combines RDM mapel mastery with CBT exam scores', () => {
  const rows = buildRekapNilaiUjian(SEED_CAPAIAN_MAPEL, SEED_HASIL_CBT, 'Semua');
  assert.equal(rows.length, SEED_CAPAIAN_MAPEL.length);
  const withCBT = rows.filter((r) => r.jumlahPesertaCBT > 0);
  assert.ok(withCBT.length >= 1);
  for (const item of withCBT) {
    assert.equal(item.lulusKKM + item.remedial, item.jumlahPesertaCBT);
  }
});

test('buildRekapRombelTU accurately counts active students, capacity, and EMIS audit gaps', () => {
  const rows = buildRekapRombelTU(SEED_SISWA, DAFTAR_ROMBEL, 'Semua');
  assert.equal(rows.length, 15);
  const viiC = rows.find((r) => r.rombel === 'VII-C');
  assert.ok(viiC);
  assert.equal(viiC.totalAktif, 1);
  assert.equal(viiC.nikKosong, 1); // S-104 Rafka Pratama has empty NIK
  assert.equal(viiC.sisaKursi, 31);

  const ixA = rows.find((r) => r.rombel === 'IX-A');
  assert.ok(ixA);
  assert.equal(ixA.totalAktif, 1);
  assert.equal(ixA.mutasiLulus, 1); // S-118 Naufal Firdaus status 'Lulus'
});

test('buildRekapPpdbTU breaks down all 4 pathways and migrated count', () => {
  const rows = buildRekapPpdbTU(SEED_PPDB);
  assert.equal(rows.length, 4);
  const totalPendaftar = rows.reduce((sum, r) => sum + r.totalPendaftar, 0);
  const totalMigrasi = rows.reduce((sum, r) => sum + r.sudahMigrasi, 0);
  assert.equal(totalPendaftar, SEED_PPDB.length);
  assert.equal(totalMigrasi, SEED_PPDB.filter((p) => p.migrated).length);
});

test('Excel blank template workbook (.xlsx) includes main sheet, complete teacher data sheet, and instructions', () => {
  const wbGuruData = buildBlankTemplateWorkbook('guru-data', {
    rowCount: 10,
    periode: 'Semester Ganjil 2026/2027',
    nomorDokumen: 'REKAP-GTK/MTs.NR/XII/2026',
  });
  const bytesGuruData = workbookToUint8Array(wbGuruData);
  assert.ok(bytesGuruData.length > 1000);
  // XLSX files are ZIP archives starting with PK
  assert.equal(bytesGuruData[0], 0x50);
  assert.equal(bytesGuruData[1], 0x4b);

  const parsedGuruData = XLSX.read(bytesGuruData, { type: 'array' });
  assert.deepEqual(parsedGuruData.SheetNames, [
    'Kelengkapan Data Guru',
    'Rekap Kualifikasi Guru',
    'Petunjuk Pengisian',
  ]);
  const guruRows = XLSX.utils.sheet_to_json<Array<string | number>>(
    parsedGuruData.Sheets['Kelengkapan Data Guru'],
    { header: 1 }
  );
  assert.equal(guruRows[0][0], 'YAYASAN NURROSYID — MADRASAH TSANAWIYAH (MTsS) NURROSYIDIYAH KOTA BOGOR');
  assert.deepEqual(guruRows[6], KOLOM_KELENGKAPAN_GURU);
  assert.equal(guruRows[7][0], 1);
  assert.equal(guruRows[16][0], 10);

  // Other blank templates also include Kelengkapan Data Guru sheet
  const wbRombel = buildBlankTemplateWorkbook('tu-rombel', { rowCount: 12 });
  const parsedRombel = XLSX.read(workbookToUint8Array(wbRombel), { type: 'array' });
  assert.deepEqual(parsedRombel.SheetNames, [
    'Templet Kosong',
    'Kelengkapan Data Guru',
    'Petunjuk Pengisian',
  ]);
  const rombelRows = XLSX.utils.sheet_to_json<Array<string | number>>(
    parsedRombel.Sheets['Templet Kosong'],
    { header: 1 }
  );
  assert.ok(String(rombelRows[2][0]).includes('REKAPITULASI KEADAAN SISWA PER ROMBEL'));
  assert.equal(rombelRows[6][1], 'Rombel');
  assert.equal(rombelRows[18][0], 12);

  const wbPopulated = buildPopulatedRekapWorkbook(
    'tu-surat',
    [['1', '001/MTs.10.22', '01/12/2026', 'Surat Keterangan Aktif', 'ZAHRA', 'Olimpiade']],
    { periode: 'Desember 2026' }
  );
  const parsedPopulated = XLSX.read(workbookToUint8Array(wbPopulated), { type: 'array' });
  assert.deepEqual(parsedPopulated.SheetNames, ['Rekap Data Resmi', 'Petunjuk Pengisian']);
  const popRows = XLSX.utils.sheet_to_json<Array<string | number>>(
    parsedPopulated.Sheets['Rekap Data Resmi'],
    { header: 1 }
  );
  assert.equal(popRows[7][4], 'ZAHRA');
});

test('parseGuruTuWorkbook imports new Guru & TU rows and updates existing incomplete records from filled Excel template', () => {
  const wb = buildBlankTemplateWorkbook('guru-data', { rowCount: 5 });
  const sheet = wb.Sheets['Kelengkapan Data Guru'];
  // Fill row 8 (index 7 in sheet, first data row after header row 6) with update for Dewi Sartika
  XLSX.utils.sheet_add_aoa(
    sheet,
    [
      [
        1,
        'Dewi Sartika, S.Pd',
        '6155770671210064',
        '-',
        '3271062305920001',
        'P',
        'Bogor',
        '23 Mei 1992',
        'S1 Pendidikan Seni Rupa (UNJ)',
        'GTT',
        'Pembina Ekskul Seni & Guru Mapel',
        'Seni Budaya & Prakarya',
        14,
        'Belum',
        '-',
        '10/07/2021',
        '081388001199',
        'dewi.sartika@mtsnurrosyidiyah.sch.id',
        'Kel. Mekarwangi, Tanah Sareal',
        '100%',
      ],
      [
        2,
        'Ahmad Syauqi, S.E',
        '20279518100999',
        '-',
        '3271060101940008',
        'L',
        'Bandung',
        '1994-01-01',
        'S1 Akuntansi',
        'GTY',
        'Staf Tata Usaha Bendahara BOS',
        'Keuangan & BOS Madrasah',
        0,
        'Belum',
        '-',
        '01/07/2024',
        '081277009911',
        'syauqi.tu@mtsnurrosyidiyah.sch.id',
        'Kel. Tanah Sareal, Kota Bogor',
        '100%',
      ],
    ],
    { origin: 'A8' }
  );

  const bytes = workbookToUint8Array(wb);
  const result = parseGuruTuWorkbook(bytes, SEED_DATA_GURU);
  assert.equal(result.errors.length, 0);
  assert.equal(result.updatedCount, 1);
  assert.equal(result.addedCount, 1);

  const updatedDewi = result.mergedList.find((g) => g.nama.includes('Dewi Sartika'));
  assert.ok(updatedDewi);
  assert.equal(updatedDewi.nik, '3271062305920001');
  assert.equal(updatedDewi.jk, 'P');
  assert.equal(updatedDewi.email, 'dewi.sartika@mtsnurrosyidiyah.sch.id');
  assert.equal(updatedDewi.tempatLahir, 'Bogor');
  assert.equal(updatedDewi.tanggalLahir, '23 Mei 1992');
  assert.equal(updatedDewi.statusSimpatika, 'Aktif / Valid');

  const addedTu = result.mergedList.find((g) => g.nama === 'Ahmad Syauqi, S.E');
  assert.ok(addedTu);
  assert.equal(addedTu.kategoriGtk, 'Tata Usaha');
  assert.equal(addedTu.jk, 'L');
  assert.equal(addedTu.tempatLahir, 'Bandung');
  assert.equal(addedTu.tanggalLahir, '01 Jan 1994');
  assert.equal(addedTu.ttl, 'Bandung, 01 Jan 1994');
  assert.equal(addedTu.statusSimpatika, 'Aktif / Valid');

  // Legacy combined 'Tempat, Tanggal Lahir' Excel column fallback + NRG/L-P/PNS Kemenag/Inpassing check
  const legacyWb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    legacyWb,
    XLSX.utils.aoa_to_sheet([
      [
        'No',
        'Nama Lengkap',
        'NUPTK',
        'L/P',
        'Status Kepegawaian',
        'Status Sertifikasi',
        'NRG',
        'Tempat, Tanggal Lahir',
        'Jabatan',
      ],
      [
        1,
        'Yusuf Mansur, S.Pd',
        '99887766554433',
        'Laki-laki',
        'PNS Kemenag',
        'Inpassing Kemenag',
        '219988776655',
        'Cirebon, 14 April 1990',
        'Guru Mapel SKI',
      ],
    ]),
    'Sheet1'
  );
  const legacyRes = parseGuruTuWorkbook(workbookToUint8Array(legacyWb), SEED_DATA_GURU);
  assert.equal(legacyRes.errors.length, 0);
  const yusuf = legacyRes.mergedList.find((g) => g.nama === 'Yusuf Mansur, S.Pd');
  assert.ok(yusuf);
  assert.equal(yusuf.jk, 'L');
  assert.equal(yusuf.statusKepegawaian, 'PNS Kemenag');
  assert.equal(yusuf.sertifikasi, true);
  assert.equal(yusuf.inpassingKemenag, true);
  assert.equal(resolveStatusSertifikasiGtk(yusuf), 'Inpassing Kemenag');
  assert.equal(yusuf.nrg, '219988776655');
  assert.equal(yusuf.tempatLahir, 'Cirebon');
  assert.equal(yusuf.tanggalLahir, '14 Apr 1990');
  assert.equal(yusuf.ttl, 'Cirebon, 14 Apr 1990');

  // Invalid workbook check
  const invalidWb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(invalidWb, XLSX.utils.aoa_to_sheet([['Kolom A', 'Kolom B']]), 'Sheet1');
  const invalidRes = parseGuruTuWorkbook(workbookToUint8Array(invalidWb), SEED_DATA_GURU);
  assert.equal(invalidRes.errors.length, 1);

  // Helpers check
  assert.equal(composeTtl('Sukabumi', '1991-05-03'), 'Sukabumi, 03 Mei 1991');
  const extracted = extractTempatTanggalLahir({ ttl: 'Garut, 02 September 1988' });
  assert.deepEqual(extracted, {
    tempatLahir: 'Garut',
    tanggalLahir: '02 Sep 1988',
    ttl: 'Garut, 02 Sep 1988',
  });
});

test('non-active teacher lifecycle: edit/deactivate, delete while recording history, edit/restore history, and permanently delete history', () => {
  const activeGuru = SEED_DATA_GURU.find((g) => g.id === 'G-08')!;
  const deactivated = deactivateGuruRecord(activeGuru, {
    tanggalNonaktif: '01/12/2026',
    alasanNonaktif: 'Mutasi ke Madrasah/Sekolah Lain',
    catatanTambahan: 'SK Mutasi No. 123',
    petugas: 'Staf Administrasi TU',
  });
  assert.equal(deactivated.updatedRecord.statusAktif, 'Tidak Aktif');
  assert.equal(deactivated.updatedRecord.jtmPerMinggu, 0);
  assert.equal(deactivated.historyEntry.statusRiwayat, 'Nonaktif Mengajar');

  const listWithDeactivated = SEED_DATA_GURU.map((g) =>
    g.id === 'G-08' ? deactivated.updatedRecord : g
  );
  const removed = removeInactiveGuruWithHistory(
    listWithDeactivated,
    SEED_RIWAYAT_GURU_NONAKTIF,
    'G-08',
    {
      petugas: 'Staf Administrasi TU',
    }
  );
  assert.ok(removed.removed);
  assert.equal(removed.nextGuruList.some((g) => g.id === 'G-08'), false);
  assert.equal(removed.nextHistoryList.length, SEED_RIWAYAT_GURU_NONAKTIF.length + 1);
  assert.equal(removed.nextHistoryList[0].statusRiwayat, 'Dihapus dari Daftar Aktif');
  assert.equal(removed.nextHistoryList[0].nama, activeGuru.nama);

  // Edit recorded history entry
  const editedHistory = updateHistoryEntry(removed.nextHistoryList, removed.nextHistoryList[0].id, {
    catatanTambahan: 'SK Mutasi Terverifikasi',
  });
  assert.equal(editedHistory[0].catatanTambahan, 'SK Mutasi Terverifikasi');

  // Export format for guru-nonaktif includes both roster inactive & deleted history
  const exportRows = buildNonaktifExportRows(removed.nextGuruList, editedHistory);
  assert.ok(exportRows.length >= 2);
  const wbNonaktif = buildPopulatedRekapWorkbook('guru-nonaktif', exportRows, {
    periode: 'Desember 2026',
  });
  const bytesNonaktif = workbookToUint8Array(wbNonaktif);
  assert.ok(bytesNonaktif.length > 1000);

  // Restore teacher back to active roster
  const restored = restoreGuruFromHistory(
    removed.nextGuruList,
    editedHistory,
    editedHistory[0].id,
    true
  );
  assert.ok(restored.restored);
  assert.equal(restored.restored.statusAktif, 'Aktif');
  assert.equal(restored.nextGuruList.some((g) => g.nama === activeGuru.nama), true);
  assert.equal(restored.nextHistoryList.length, SEED_RIWAYAT_GURU_NONAKTIF.length);

  // Permanently delete remaining history record
  const afterPurge = deleteHistoryEntry(
    restored.nextHistoryList,
    SEED_RIWAYAT_GURU_NONAKTIF[0].id
  );
  assert.equal(afterPurge.length, 0);
});

test('paginateRecords slices 10 items per page, clamps out-of-range pages, and supports showAll', () => {
  const rows = buildRekapDataGuru(SEED_DATA_GURU, '', 'Semua', 'Aktif');
  assert.ok(rows.length >= 16);

  const page1 = paginateRecords(rows, { page: 1, pageSize: 10, showAll: false });
  assert.equal(page1.items.length, 10);
  assert.equal(page1.currentPage, 1);
  assert.equal(page1.totalPages, Math.ceil(rows.length / 10));
  assert.equal(page1.startIndex, 0);
  assert.equal(page1.endIndex, 10);
  assert.equal(page1.showAll, false);

  const page2 = paginateRecords(rows, { page: 2, pageSize: 10, showAll: false });
  assert.equal(page2.items.length, rows.length - 10);
  assert.equal(page2.currentPage, 2);
  assert.equal(page2.startIndex, 10);
  assert.equal(page2.endIndex, rows.length);

  // Clamping out-of-range pages after filtering
  const clamped = paginateRecords(rows, { page: 99, pageSize: 10, showAll: false });
  assert.equal(clamped.currentPage, page1.totalPages);

  // Full list mode ("Tampilkan Semua")
  const all = paginateRecords(rows, { page: 2, pageSize: 10, showAll: true });
  assert.equal(all.items.length, rows.length);
  assert.equal(all.currentPage, 1);
  assert.equal(all.totalPages, 1);
  assert.equal(all.startIndex, 0);
  assert.equal(all.endIndex, rows.length);
  assert.equal(all.showAll, true);

  // Empty array handling
  const empty = paginateRecords([], { page: 1, pageSize: 10, showAll: false });
  assert.equal(empty.items.length, 0);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.endIndex, 0);
});

