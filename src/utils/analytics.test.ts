import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_CAPAIAN_MAPEL,
  SEED_JURNAL,
  SEED_PPDB,
  SEED_SISWA,
  SEED_SURAT,
} from '../data/seedData';
import {
  computeDashboardMetrics,
  maskSensitiveValue,
  parseStudentCsv,
} from './analytics';

test('computeDashboardMetrics calculates active students, gender, and PPDB counts accurately', () => {
  const result = computeDashboardMetrics({
    siswa: SEED_SISWA,
    ppdb: SEED_PPDB,
    jurnal: SEED_JURNAL,
    surat: SEED_SURAT,
    mapel: SEED_CAPAIAN_MAPEL,
  });

  // SEED_SISWA has 18 records, 17 Aktif, 1 Lulus
  assert.equal(result.totalSiswaSemuaStatus, 18);
  assert.equal(result.totalSiswaAktif, 17);
  assert.equal(result.lakiAktif + result.perempuanAktif, 17);
  assert.equal(result.totalPPDB, 6);
  assert.equal(result.ppdbMenunggu, 2);
  assert.equal(result.ppdbDiterima, 3);
  assert.equal(result.ppdbPerbaikan, 1);
  assert.equal(result.totalJurnal, 6);
  assert.equal(result.totalSuratKeluar, 2);
});

test('computeDashboardMetrics filters dynamically by tingkat VII', () => {
  const result = computeDashboardMetrics({
    siswa: SEED_SISWA,
    ppdb: SEED_PPDB,
    jurnal: SEED_JURNAL,
    surat: SEED_SURAT,
    mapel: SEED_CAPAIAN_MAPEL,
    filter: {
      tingkat: 'VII',
      rombel: '',
      jalurPPDB: 'Semua',
      pencarian: '',
    },
  });

  assert.equal(result.totalSiswaAktif, 6);
  assert.equal(result.rombelBreakdown.length, 5);
  assert.ok(result.rombelBreakdown.every((r) => r.tingkat === 'VII'));
});

test('computeDashboardMetrics flags data quality issues for EMIS readiness', () => {
  const result = computeDashboardMetrics({
    siswa: SEED_SISWA,
    ppdb: SEED_PPDB,
    jurnal: SEED_JURNAL,
    surat: SEED_SURAT,
    mapel: SEED_CAPAIAN_MAPEL,
  });

  // Rafka Pratama has empty NIK, Siti Nurhaliza has 7-digit NISN, Khansa Sabrina is Diterima not migrated, 2 mapel not synced
  const types = result.masalahDataAudit.map((m) => m.tipe);
  assert.ok(types.includes('NIK Kosong'));
  assert.ok(types.includes('NISN Tidak Valid'));
  assert.ok(types.includes('PPDB Belum Migrasi'));
  assert.ok(types.includes('RDM Belum Sinkron'));
  assert.ok(result.skorKesiapanEMIS < 100 && result.skorKesiapanEMIS > 50);
});

test('maskSensitiveValue masks PII when enabled and leaves tail digits', () => {
  assert.equal(maskSensitiveValue('3271062208140002', true), '********0002');
  assert.equal(maskSensitiveValue('3271062208140002', false), '3271062208140002');
  assert.equal(maskSensitiveValue('', true), '-');
});

test('parseStudentCsv parses valid CSV rows and rejects missing required headers', () => {
  const goodCsv = 'NIS,NISN,Nama Lengkap,JK,Kelas\n262707099,0140001122,Budi Santoso,L,VII-A\n262707100,0140001123,"Siti, Aisyah",P,VII-B';
  const parsed = parseStudentCsv(goodCsv);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.valid.length, 2);
  assert.equal(parsed.valid[1].nama, 'Siti, Aisyah');
  assert.equal(parsed.valid[1].jk, 'P');

  const badCsv = 'Alamat,Kota\nJl. Kebon Pedes,Bogor';
  const invalid = parseStudentCsv(badCsv);
  assert.equal(invalid.valid.length, 0);
  assert.equal(invalid.errors.length, 1);
});
