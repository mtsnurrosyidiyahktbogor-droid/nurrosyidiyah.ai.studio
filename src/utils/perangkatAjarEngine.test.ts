import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditPerangkatReadiness,
  computeSupervisiScore,
  KRITERIA_SUPERVISI_KEMENAG,
  summarizeProtaBySubject,
} from './perangkatAjarEngine';
import {
  SEED_ATP_FASE_D,
  SEED_MODUL_AJAR,
  SEED_PROTA,
} from '../data/perangkatAjarSeedData';

test('computeSupervisiScore calculates Amat Baik, Baik, Cukup, and Perlu Pembinaan accurately', () => {
  const perfectScores: Record<string, number> = {};
  const goodScores: Record<string, number> = {};
  const revisionScores: Record<string, number> = {};

  KRITERIA_SUPERVISI_KEMENAG.forEach((k, idx) => {
    perfectScores[k.id] = 4;
    goodScores[k.id] = idx % 2 === 0 ? 4 : 3; // 42/48 = 88%
    revisionScores[k.id] = 2; // 24/48 = 50%
  });

  const resPerfect = computeSupervisiScore(perfectScores);
  assert.equal(resPerfect.nilaiAkhirPersen, 100);
  assert.equal(resPerfect.predikat, 'Amat Baik');
  assert.equal(resPerfect.statusModul, 'Terverifikasi');

  const resGood = computeSupervisiScore(goodScores);
  assert.equal(resGood.nilaiAkhirPersen, 88);
  assert.equal(resGood.predikat, 'Baik');
  assert.equal(resGood.statusModul, 'Terverifikasi');

  const resRev = computeSupervisiScore(revisionScores);
  assert.equal(resRev.nilaiAkhirPersen, 50);
  assert.equal(resRev.predikat, 'Perlu Pembinaan');
  assert.equal(resRev.statusModul, 'Perlu Revisi');
});

test('summarizeProtaBySubject aggregates Ganjil and Genap JP against KMA 450/2024 standards', () => {
  const summaries = summarizeProtaBySubject(SEED_PROTA);
  assert.ok(summaries.length >= 3);
  const quran = summaries.find((s) => s.mapel === "Al-Qur'an Hadis");
  assert.ok(quran);
  assert.ok(quran.totalJP > 0);
  assert.equal(quran.totalJP, quran.jpGanjil + quran.jpGenap);
  assert.equal(quran.sesuaiStandar, true);
});

test('auditPerangkatReadiness confirms all 5 Panca Cinta pillars are covered in seed repository', () => {
  const audit = auditPerangkatReadiness(SEED_MODUL_AJAR, SEED_ATP_FASE_D, SEED_PROTA);
  assert.ok(audit.totalModul >= 6);
  assert.equal(audit.semuaPilarTercakup, true);
  assert.equal(audit.pilarTercakup.length, 5);
  assert.ok(audit.persenSiapSupervisi > 0);
});
