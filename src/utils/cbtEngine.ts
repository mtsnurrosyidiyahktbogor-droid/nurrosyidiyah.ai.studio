import {
  JawabanPesertaItem,
  LevelKognitif,
  SoalCBT,
  TipeSoalCBT,
} from '../types/madrasah';

export interface HasilSkorSoal {
  soalId: string;
  rasioBenar: number; // 0 .. 1
  poinDiperoleh: number;
  poinMaks: number;
  benarPenuh: boolean;
  perluKoreksiManual: boolean;
}

export interface EvaluasiUjianCBT {
  skorAkhir: number;
  poinTotal: number;
  poinMaksimal: number;
  jumlahBenar: number;
  totalSoal: number;
  perluKoreksiUraian: boolean;
  detailPerSoal: HasilSkorSoal[];
}

export interface AuditKepatuhanKemenag {
  totalSoal: number;
  persenHOTS: number;
  jumlahVariasiTipe: number;
  memenuhiPOSAM: boolean;
  memenuhiHOTS: boolean;
  distribusiLevel: Record<LevelKognitif, number>;
  distribusiTipe: Record<TipeSoalCBT, number>;
  catatan: string[];
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function createEmptyAnswer(soal: SoalCBT): JawabanPesertaItem {
  switch (soal.tipeSoal) {
    case 'PG':
      return { tipe: 'PG', pilihan: null };
    case 'PG_KOMPLEKS':
      return { tipe: 'PG_KOMPLEKS', pilihan: [] };
    case 'BENAR_SALAH':
      return {
        tipe: 'BENAR_SALAH',
        pilihan: (soal.pernyataanBS ?? []).map(() => null),
      };
    case 'MENJODOHKAN':
      return {
        tipe: 'MENJODOHKAN',
        pasangan: (soal.pasanganMenjodohkan ?? []).map(() => ''),
      };
    case 'ISIAN_SINGKAT':
      return { tipe: 'ISIAN_SINGKAT', teks: '' };
    case 'URAIAN':
      return { tipe: 'URAIAN', teks: '' };
  }
}

export function isQuestionAnswered(answer: JawabanPesertaItem | undefined): boolean {
  if (!answer) return false;
  switch (answer.tipe) {
    case 'PG':
      return answer.pilihan !== null;
    case 'PG_KOMPLEKS':
      return answer.pilihan.length > 0;
    case 'BENAR_SALAH':
      return answer.pilihan.some((v) => v !== null);
    case 'MENJODOHKAN':
      return answer.pasangan.some((v) => v.trim().length > 0);
    case 'ISIAN_SINGKAT':
    case 'URAIAN':
      return answer.teks.trim().length > 0;
  }
}

export function scoreQuestionResponse(
  soal: SoalCBT,
  answer: JawabanPesertaItem | undefined
): HasilSkorSoal {
  const poinMaks = Math.max(1, soal.bobot);

  if (!answer) {
    return {
      soalId: soal.id,
      rasioBenar: 0,
      poinDiperoleh: 0,
      poinMaks,
      benarPenuh: false,
      perluKoreksiManual: soal.tipeSoal === 'URAIAN',
    };
  }

  let rasioBenar = 0;
  let perluKoreksiManual = false;

  if (soal.tipeSoal === 'PG' && answer.tipe === 'PG') {
    rasioBenar = answer.pilihan !== null && answer.pilihan === soal.jawabanPG ? 1 : 0;
  } else if (soal.tipeSoal === 'PG_KOMPLEKS' && answer.tipe === 'PG_KOMPLEKS') {
    const kunci = new Set(soal.jawabanPGKompleks ?? []);
    if (kunci.size > 0) {
      let benar = 0;
      let salah = 0;
      for (const p of answer.pilihan) {
        if (kunci.has(p)) benar += 1;
        else salah += 1;
      }
      rasioBenar = Math.max(0, (benar - salah * 0.5) / kunci.size);
    }
  } else if (soal.tipeSoal === 'BENAR_SALAH' && answer.tipe === 'BENAR_SALAH') {
    const stmt = soal.pernyataanBS ?? [];
    if (stmt.length > 0) {
      const benar = stmt.filter((s, idx) => answer.pilihan[idx] === s.benar).length;
      rasioBenar = benar / stmt.length;
    }
  } else if (soal.tipeSoal === 'MENJODOHKAN' && answer.tipe === 'MENJODOHKAN') {
    const pairs = soal.pasanganMenjodohkan ?? [];
    if (pairs.length > 0) {
      const benar = pairs.filter(
        (p, idx) => normalizeText(answer.pasangan[idx] ?? '') === normalizeText(p.respon)
      ).length;
      rasioBenar = benar / pairs.length;
    }
  } else if (soal.tipeSoal === 'ISIAN_SINGKAT' && answer.tipe === 'ISIAN_SINGKAT') {
    const expected = normalizeText(soal.jawabanSingkat ?? '');
    const actual = normalizeText(answer.teks);
    rasioBenar = expected.length > 0 && actual === expected ? 1 : 0;
  } else if (soal.tipeSoal === 'URAIAN' && answer.tipe === 'URAIAN') {
    perluKoreksiManual = true;
    const teks = normalizeText(answer.teks);
    if (teks.length > 0) {
      const keywords = normalizeText(soal.kunciUraian ?? '')
        .split(/[\s,.;:()/]+/)
        .filter((w) => w.length >= 4);
      if (keywords.length > 0) {
        const matched = keywords.filter((kw) => teks.includes(kw)).length;
        rasioBenar = Math.min(1, Math.max(0.25, matched / Math.min(keywords.length, 4)));
      } else {
        rasioBenar = teks.length >= 20 ? 0.8 : 0.4;
      }
    }
  }

  const poinDiperoleh = Number((poinMaks * rasioBenar).toFixed(2));
  return {
    soalId: soal.id,
    rasioBenar,
    poinDiperoleh,
    poinMaks,
    benarPenuh: rasioBenar >= 0.99,
    perluKoreksiManual,
  };
}

export function evaluateExamSubmission(
  soals: SoalCBT[],
  responses: Record<string, JawabanPesertaItem>
): EvaluasiUjianCBT {
  const detailPerSoal = soals.map((soal) =>
    scoreQuestionResponse(soal, responses[soal.id])
  );
  const poinMaksimal = detailPerSoal.reduce((sum, d) => sum + d.poinMaks, 0);
  const poinTotal = detailPerSoal.reduce((sum, d) => sum + d.poinDiperoleh, 0);
  const skorAkhir =
    poinMaksimal > 0 ? Math.round((poinTotal / poinMaksimal) * 100) : 0;
  const jumlahBenar = detailPerSoal.filter((d) => d.rasioBenar >= 0.75).length;
  const perluKoreksiUraian = detailPerSoal.some((d) => d.perluKoreksiManual);

  return {
    skorAkhir,
    poinTotal: Number(poinTotal.toFixed(1)),
    poinMaksimal,
    jumlahBenar,
    totalSoal: soals.length,
    perluKoreksiUraian,
    detailPerSoal,
  };
}

export function auditKemenagCompliance(soals: SoalCBT[]): AuditKepatuhanKemenag {
  const distribusiLevel: Record<LevelKognitif, number> = { L1: 0, L2: 0, L3: 0 };
  const distribusiTipe: Record<TipeSoalCBT, number> = {
    PG: 0,
    PG_KOMPLEKS: 0,
    BENAR_SALAH: 0,
    MENJODOHKAN: 0,
    ISIAN_SINGKAT: 0,
    URAIAN: 0,
  };

  for (const s of soals) {
    distribusiLevel[s.levelKognitif] = (distribusiLevel[s.levelKognitif] ?? 0) + 1;
    distribusiTipe[s.tipeSoal] = (distribusiTipe[s.tipeSoal] ?? 0) + 1;
  }

  const totalSoal = soals.length;
  const persenHOTS =
    totalSoal > 0 ? Math.round((distribusiLevel.L3 / totalSoal) * 100) : 0;
  const jumlahVariasiTipe = Object.values(distribusiTipe).filter((v) => v > 0).length;

  const memenuhiPOSAM = jumlahVariasiTipe >= 3;
  const memenuhiHOTS = persenHOTS >= 20;

  const catatan: string[] = [];
  if (memenuhiPOSAM) {
    catatan.push(
      `Sudah menggunakan ${jumlahVariasiTipe} variasi bentuk soal AKM sesuai POS AM Dirjen Pendis.`
    );
  } else {
    catatan.push(
      'Tambahkan variasi bentuk soal (PG Kompleks, Benar/Salah, Menjodohkan, Isian, atau Uraian) minimal 3 jenis.'
    );
  }

  if (memenuhiHOTS) {
    catatan.push(
      `Proporsi soal L3/HOTS (${persenHOTS}%) memenuhi standar Kepdirjen Pendis No. 781/2021 (≥ 20%).`
    );
  } else {
    catatan.push(
      `Proporsi soal L3/HOTS baru ${persenHOTS}%. Target juknis minimal 20% soal penalaran (C4–C6).`
    );
  }

  return {
    totalSoal,
    persenHOTS,
    jumlahVariasiTipe,
    memenuhiPOSAM,
    memenuhiHOTS,
    distribusiLevel,
    distribusiTipe,
    catatan,
  };
}
