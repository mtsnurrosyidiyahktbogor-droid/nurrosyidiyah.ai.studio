import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_SOAL_CBT } from '../data/cbtSeedData';
import {
  auditKemenagCompliance,
  evaluateExamSubmission,
  scoreQuestionResponse,
} from './cbtEngine';

test('scoreQuestionResponse accurately scores PG, PG Kompleks, Benar/Salah, Menjodohkan, and Isian Singkat', () => {
  const pg = SEED_SOAL_CBT.find((s) => s.tipeSoal === 'PG')!;
  const pgKompleks = SEED_SOAL_CBT.find((s) => s.tipeSoal === 'PG_KOMPLEKS')!;
  const bs = SEED_SOAL_CBT.find((s) => s.tipeSoal === 'BENAR_SALAH')!;
  const jodoh = SEED_SOAL_CBT.find((s) => s.tipeSoal === 'MENJODOHKAN')!;
  const isian = SEED_SOAL_CBT.find((s) => s.tipeSoal === 'ISIAN_SINGKAT')!;

  assert.equal(
    scoreQuestionResponse(pg, { tipe: 'PG', pilihan: pg.jawabanPG! }).rasioBenar,
    1
  );
  assert.equal(
    scoreQuestionResponse(pgKompleks, {
      tipe: 'PG_KOMPLEKS',
      pilihan: pgKompleks.jawabanPGKompleks!,
    }).rasioBenar,
    1
  );
  assert.equal(
    scoreQuestionResponse(bs, {
      tipe: 'BENAR_SALAH',
      pilihan: (bs.pernyataanBS ?? []).map((x) => x.benar),
    }).rasioBenar,
    1
  );
  assert.equal(
    scoreQuestionResponse(jodoh, {
      tipe: 'MENJODOHKAN',
      pasangan: (jodoh.pasanganMenjodohkan ?? []).map((p) => p.respon),
    }).rasioBenar,
    1
  );
  assert.equal(
    scoreQuestionResponse(isian, {
      tipe: 'ISIAN_SINGKAT',
      teks: `  ${isian.jawabanSingkat}  `,
    }).rasioBenar,
    1
  );
});

test('evaluateExamSubmission computes normalized 0-100 score and manual uraian flag', () => {
  const subset = SEED_SOAL_CBT.slice(0, 7); // AM PAI 7 questions including 1 Uraian
  const responses: Record<string, any> = {
    'SOAL-01': { tipe: 'PG', pilihan: 1 },
    'SOAL-02': { tipe: 'PG_KOMPLEKS', pilihan: [0, 2] },
    'SOAL-03': { tipe: 'PG', pilihan: 1 },
    'SOAL-04': { tipe: 'ISIAN_SINGKAT', teks: '81' },
    'SOAL-05': { tipe: 'BENAR_SALAH', pilihan: [true, true, false] },
    'SOAL-06': {
      tipe: 'MENJODOHKAN',
      pasangan: ['مَنْ (Siapa)', 'أَيْنَ (Di mana)', 'كَمْ (Berapa)'],
    },
    'SOAL-07': {
      tipe: 'URAIAN',
      teks: 'Zakat mal 2,5% x 120.000.000 = Rp3.000.000 untuk membersihkan harta dan membantu fakir miskin.',
    },
  };

  const result = evaluateExamSubmission(subset, responses);
  assert.equal(result.totalSoal, 7);
  assert.equal(result.perluKoreksiUraian, true);
  assert.ok(result.skorAkhir >= 90 && result.skorAkhir <= 100);
});

test('auditKemenagCompliance verifies POS AM and HOTS Kepdirjen Pendis thresholds on seed bank', () => {
  const audit = auditKemenagCompliance(SEED_SOAL_CBT);
  assert.equal(audit.memenuhiPOSAM, true);
  assert.equal(audit.memenuhiHOTS, true);
  assert.equal(audit.jumlahVariasiTipe, 6);
  assert.ok(audit.persenHOTS >= 20);
});
